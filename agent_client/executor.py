"""RPA Agent 客户端 — 工作流执行引擎（无数据库依赖版）。

接收中控服务器派发的工作流，在本机通过 pyautogui 执行，
执行过程中通过 HTTP 回调向中控报告进度。
"""
import time
import traceback
import logging
from datetime import datetime
from typing import Dict, Any, Optional, List
import httpx

logger = logging.getLogger(__name__)


class AgentExecutor:
    """在 Agent 端执行工作流。"""

    def __init__(self, callback_url: str, instance_id: str, agent_token: str = ""):
        self.callback_url = callback_url
        self.instance_id = instance_id
        self.agent_token = agent_token
        self.running = False
        self.variables: Dict[str, Any] = {}
        self._pending_logs: List[Dict] = []

    def execute(self, nodes: list, edges: list) -> None:
        """同步执行工作流。"""
        self.running = True
        self.variables = {}

        self._report_status("running", progress=0, log_message="工作流开始执行")

        try:
            edge_map = self._build_edge_map(edges)
            node_map = {n["id"]: n for n in nodes}
            start_node = self._find_start_node(nodes)
            if not start_node:
                raise Exception("未找到起始节点")

            current_node_id = start_node["id"]
            executed_count = 0

            while current_node_id and self.running:
                node = node_map.get(current_node_id)
                if not node:
                    break

                executed_count += 1
                progress = min(int((executed_count / max(len(nodes), 1)) * 100), 100)
                node_type = node.get("type", "")
                node_data = node.get("data", {})
                node_label = node_data.get("label", node_type)

                self._add_log("info", f"执行节点: {node_label}", current_node_id, node_label, node_type)
                self._report_status("running", progress=progress, current_node_id=current_node_id)

                if node_type == "end":
                    break

                # 执行动作
                if node_type not in ("start", "end"):
                    result = self._execute_node(node)
                    if not result.get("success", False):
                        error_msg = result.get("error", "节点执行失败")
                        self._add_log("error", f"节点失败: {error_msg}", current_node_id, node_label, node_type, result)
                        if not node_data.get("continueOnError", False):
                            raise Exception(error_msg)

                # 确定下一个节点
                current_node_id = self._get_next_node(current_node_id, edge_map, node_map)

            # 执行完成
            self._add_log("info", "工作流执行完成", "system")
            self._report_status(
                "completed",
                progress=100,
                result={"variables": {k: str(v) for k, v in self.variables.items()}},
            )

        except Exception as e:
            self._add_log("error", f"工作流执行失败: {e}", "system", details={"traceback": traceback.format_exc()})
            self._report_status("failed", error_message=str(e))
        finally:
            self.running = False

    def stop(self) -> None:
        """停止执行。"""
        self.running = False

    # ---- 节点执行 ----

    def _execute_node(self, node: Dict) -> Dict:
        """执行单个节点。"""
        try:
            from .actions import action_registry
        except ImportError:
            from actions import action_registry  # type: ignore

        node_type = node.get("type", "")
        data = node.get("data", {})
        params = dict(data.get("params", {}))

        # 替换变量引用
        for key, value in params.items():
            if isinstance(value, str) and value.startswith("${") and value.endswith("}"):
                var_name = value[2:-1]
                params[key] = self.variables.get(var_name, value)

        start_time = time.time()

        try:
            action_map = {
                "click": "click",
                "doubleClick": "double_click",
                "rightClick": "right_click",
                "typeText": "type_text",
                "hotkey": "hotkey",
                "wait": "wait",
                "screenshot": "screenshot",
                "openApp": "open_app",
                "openUrl": "open_url",
                "mouseMove": "mouse_move",
                "scroll": "scroll",
                "imageClick": "image_click",
                "imageWait": "image_wait",
                "condition": "condition",
                "loop": "loop",
                "relativeClick": "relative_click",
                "relativeDoubleClick": "relative_double_click",
                "relativeRightClick": "relative_right_click",
                "relativeInput": "relative_input",
            }

            action_type = action_map.get(node_type, node_type)

            if action_type == "condition":
                return self._handle_condition(data)
            elif action_type == "loop":
                return self._handle_loop(data)

            result = action_registry.execute(action_type, params)
            result["duration_ms"] = int((time.time() - start_time) * 1000)

            output_var = data.get("outputVariable")
            if output_var and result.get("success"):
                self.variables[output_var] = result

            return result

        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "duration_ms": int((time.time() - start_time) * 1000),
            }

    def _handle_condition(self, data: Dict) -> Dict:
        condition = data.get("params", {}).get("condition", "")
        try:
            result = eval(condition, {"__builtins__": {}}, self.variables)
            self.variables["_condition_result"] = bool(result)
            return {"success": True, "condition_result": bool(result)}
        except Exception as e:
            return {"success": False, "error": f"条件求值失败: {e}"}

    def _handle_loop(self, data: Dict) -> Dict:
        params = data.get("params", {})
        count = int(params.get("count", 1))
        counter_var = params.get("counterVariable", "_loop_counter")
        current = self.variables.get(counter_var, 0)
        self.variables[counter_var] = current + 1
        return {"success": True, "iteration": current + 1, "total": count, "continue": current + 1 < count}

    # ---- 图遍历 ----

    def _build_edge_map(self, edges: list) -> Dict:
        edge_map: Dict[str, list] = {}
        for edge in edges:
            source = edge.get("source", "")
            if source not in edge_map:
                edge_map[source] = []
            edge_map[source].append({
                "target": edge.get("target", ""),
                "label": edge.get("label", ""),
                "sourceHandle": edge.get("sourceHandle", ""),
            })
        return edge_map

    def _find_start_node(self, nodes: list) -> Optional[Dict]:
        for node in nodes:
            if node.get("type") == "start":
                return node
        return nodes[0] if nodes else None

    def _get_next_node(self, current_id: str, edge_map: Dict, node_map: Dict) -> Optional[str]:
        edges = edge_map.get(current_id, [])
        if not edges:
            return None

        node = node_map.get(current_id, {})
        node_type = node.get("type", "")

        if node_type == "condition":
            cond_result = self.variables.get("_condition_result", True)
            for edge in edges:
                handle = edge.get("sourceHandle", "")
                if cond_result and handle == "true":
                    return edge["target"]
                elif not cond_result and handle == "false":
                    return edge["target"]
            return edges[0]["target"] if edges else None

        if node_type == "loop":
            params = node.get("data", {}).get("params", {})
            count = int(params.get("count", 1))
            counter_var = params.get("counterVariable", "_loop_counter")
            current_iter = self.variables.get(counter_var, 0)
            for edge in edges:
                handle = edge.get("sourceHandle", "")
                if current_iter < count and handle == "loop":
                    return edge["target"]
                elif current_iter >= count and handle == "done":
                    return edge["target"]
            return edges[0]["target"] if edges else None

        return edges[0]["target"] if edges else None

    # ---- 回调与日志 ----

    def _add_log(
        self,
        level: str,
        message: str,
        node_id: str = None,
        node_name: str = None,
        action_type: str = None,
        details: Dict = None,
    ) -> None:
        self._pending_logs.append({
            "level": level,
            "message": message,
            "node_id": node_id,
            "node_name": node_name,
            "action_type": action_type,
            "details": details or {},
        })

    def _report_status(
        self,
        status: str,
        progress: int = 0,
        current_node_id: str = None,
        error_message: str = None,
        result: Dict = None,
        log_message: str = None,
    ) -> None:
        """向中控服务器回报执行状态。"""
        if log_message:
            self._add_log("info", log_message, "system")

        payload = {
            "status": status,
            "progress": progress,
            "current_node_id": current_node_id,
            "error_message": error_message,
            "result": result,
            "log_entries": self._pending_logs[:],
        }
        self._pending_logs.clear()

        url = f"{self.callback_url}/api/instances/{self.instance_id}/agent-callback"
        headers = {}
        if self.agent_token:
            headers["X-Agent-Token"] = self.agent_token

        try:
            resp = httpx.post(url, json=payload, headers=headers, timeout=10)
            if resp.status_code != 200:
                logger.warning(f"回调失败 [{resp.status_code}]: {resp.text[:200]}")
        except Exception as e:
            logger.error(f"回调中控失败: {e}")
