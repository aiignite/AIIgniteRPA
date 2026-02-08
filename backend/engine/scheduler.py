"""后台计划任务调度器 - 检查到期的 cron 表达式并创建工作流实例。"""
import threading
import time
import logging
from datetime import datetime, timedelta
from croniter import croniter
from sqlalchemy.orm import Session

from database import SessionLocal
from models.schedule import Schedule
from models.workflow import Workflow
from models.instance import WorkflowInstance, InstanceStatus
from models.agent import Agent, AgentStatus
from engine.executor import WorkflowExecutor

logger = logging.getLogger(__name__)

# 调度器检查间隔（秒）
CHECK_INTERVAL = 5


def _run_workflow(instance_id, workflow_nodes, workflow_edges):
    """在后台线程中执行工作流。"""
    db = SessionLocal()
    try:
        instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
        if not instance:
            return
        executor = WorkflowExecutor(db)
        executor.execute(instance, workflow_nodes, workflow_edges)
    finally:
        db.close()


def _dispatch_to_agent(agent, instance_id, workflow_nodes, workflow_edges):
    """将计划任务派发到远程 Agent 执行。"""
    from config import settings
    import httpx

    callback_url = settings.BACKEND_EXTERNAL_URL
    payload = {
        "instance_id": str(instance_id),
        "nodes": workflow_nodes,
        "edges": workflow_edges,
        "callback_url": callback_url,
    }
    try:
        resp = httpx.post(
            f"http://{agent.host}:{agent.port}/execute",
            json=payload,
            timeout=10,
            headers={"X-Agent-Token": settings.AGENT_TOKEN},
        )
        if resp.status_code not in (200, 202):
            raise Exception(f"Agent 返回 {resp.status_code}")
        logger.info(f"计划任务已派发到 Agent {agent.name}")
    except Exception as e:
        logger.error(f"派发到 Agent {agent.name} 失败: {e}")
        db = SessionLocal()
        try:
            inst = db.query(WorkflowInstance).filter(WorkflowInstance.id == instance_id).first()
            if inst:
                inst.status = InstanceStatus.FAILED.value
                inst.error_message = f"Agent 派发失败: {e}"
                inst.finished_at = datetime.utcnow()
                db.commit()
        finally:
            db.close()


def _check_schedules():
    """检查所有活跃的计划任务，触发到期的任务。"""
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        schedules = db.query(Schedule).filter(Schedule.is_active == True).all()

        for schedule in schedules:
            try:
                # 计算下次运行时间
                if schedule.next_run is None:
                    # 首次设置 next_run
                    cron = croniter(schedule.cron_expression, schedule.created_at)
                    schedule.next_run = cron.get_next(datetime)
                    db.commit()

                # 判断是否到期
                if schedule.next_run and now >= schedule.next_run:
                    logger.info(f"触发计划任务: {schedule.name} (ID: {schedule.id})")

                    # 获取工作流
                    workflow = db.query(Workflow).filter(Workflow.id == schedule.workflow_id).first()
                    if not workflow:
                        logger.warning(f"计划任务 {schedule.name} 关联的工作流不存在")
                        continue

                    # 创建实例
                    instance = WorkflowInstance(
                        workflow_id=schedule.workflow_id,
                        status=InstanceStatus.PENDING.value,
                        triggered_by="schedule",
                        schedule_id=schedule.id,
                        user_id=schedule.user_id,
                        agent_id=schedule.agent_id,
                    )
                    db.add(instance)
                    db.commit()
                    db.refresh(instance)

                    # 更新计划任务状态
                    schedule.last_run = now
                    schedule.run_count = str(int(schedule.run_count or "0") + 1)

                    # 计算下一次运行时间
                    cron = croniter(schedule.cron_expression, now)
                    schedule.next_run = cron.get_next(datetime)
                    db.commit()

                    # 根据是否指定 Agent 决定执行方式
                    agent = None
                    if schedule.agent_id:
                        agent = db.query(Agent).filter(
                            Agent.id == schedule.agent_id,
                            Agent.is_active == True,
                        ).first()

                    if agent:
                        thread = threading.Thread(
                            target=_dispatch_to_agent,
                            args=(agent, instance.id, workflow.nodes_data or [], workflow.edges_data or [])
                        )
                    else:
                        thread = threading.Thread(
                            target=_run_workflow,
                            args=(instance.id, workflow.nodes_data or [], workflow.edges_data or [])
                        )
                    thread.daemon = True
                    thread.start()

                    logger.info(f"计划任务 {schedule.name} 已触发实例 {instance.id}")

            except Exception as e:
                logger.error(f"处理计划任务 {schedule.name} 时出错: {e}")
                continue

    except Exception as e:
        logger.error(f"调度器检查出错: {e}")
    finally:
        db.close()


def _cleanup_stale_instances():
    """清理超时卡住的实例：超过 30 分钟仍为 running/pending 的实例标记为 failed。"""
    db = SessionLocal()
    try:
        cutoff = datetime.utcnow() - timedelta(minutes=30)
        stale = db.query(WorkflowInstance).filter(
            WorkflowInstance.status.in_([InstanceStatus.RUNNING.value, InstanceStatus.PENDING.value]),
            WorkflowInstance.created_at < cutoff,
        ).all()
        for inst in stale:
            inst.status = InstanceStatus.FAILED.value
            inst.error_message = "执行超时（超过 30 分钟无响应），已自动终止"
            inst.finished_at = datetime.utcnow()
            logger.warning(f"超时清理实例 {inst.id}，原状态 {inst.status}")
        if stale:
            db.commit()
            logger.info(f"共清理 {len(stale)} 个超时实例")
    except Exception as e:
        logger.error(f"清理超时实例出错: {e}")
    finally:
        db.close()


_cleanup_counter = 0


def _scheduler_loop():
    """调度器主循环。"""
    global _cleanup_counter
    logger.info("📅 计划任务调度器已启动")
    while True:
        try:
            _check_schedules()
            # 每 60 次循环（约 5 分钟）执行一次超时清理
            _cleanup_counter += 1
            if _cleanup_counter >= 60:
                _cleanup_stale_instances()
                _cleanup_counter = 0
        except Exception as e:
            logger.error(f"调度器循环异常: {e}")
        time.sleep(CHECK_INTERVAL)


_scheduler_thread = None


def start_scheduler():
    """启动后台调度器线程。"""
    global _scheduler_thread
    if _scheduler_thread is not None and _scheduler_thread.is_alive():
        return

    _scheduler_thread = threading.Thread(target=_scheduler_loop, daemon=True)
    _scheduler_thread.start()
    logger.info("✅ 调度器线程已启动")
