"""创建并运行点击+输入完整测试工作流"""
import requests
import time
import json

BASE_URL = "http://localhost:8000/api"

# 登录获取 token
resp = requests.post(f"{BASE_URL}/auth/login", json={"username": "admin", "password": "admin123"})
token = resp.json()["access_token"]
headers = {"Authorization": f"Bearer {token}"}

# 创建工作流
workflow_data = {
    "name": "点击输入完整测试",
    "description": "测试点击和文本输入功能",
    "nodes_data": [
        {"id": "start-1", "type": "start", "position": {"x": 300, "y": 50}, "data": {"label": "开始", "nodeType": "start"}},
        {"id": "wait-1", "type": "wait", "position": {"x": 300, "y": 150}, "data": {"label": "等待0.5秒", "nodeType": "wait", "params": {"seconds": 0.5}}},
        {"id": "click-1", "type": "click", "position": {"x": 300, "y": 250}, "data": {"label": "点击屏幕中心", "nodeType": "click", "params": {"x": 500, "y": 400}}},
        {"id": "wait-2", "type": "wait", "position": {"x": 300, "y": 350}, "data": {"label": "等待0.5秒", "nodeType": "wait", "params": {"seconds": 0.5}}},
        {"id": "type-1", "type": "typeText", "position": {"x": 300, "y": 450}, "data": {"label": "输入hello", "nodeType": "typeText", "params": {"text": "hello rpa test"}}},
        {"id": "screenshot-1", "type": "screenshot", "position": {"x": 300, "y": 550}, "data": {"label": "截图", "nodeType": "screenshot", "params": {}}},
        {"id": "end-1", "type": "end", "position": {"x": 300, "y": 650}, "data": {"label": "结束", "nodeType": "end"}}
    ],
    "edges_data": [
        {"id": "e1", "source": "start-1", "target": "wait-1"},
        {"id": "e2", "source": "wait-1", "target": "click-1"},
        {"id": "e3", "source": "click-1", "target": "wait-2"},
        {"id": "e4", "source": "wait-2", "target": "type-1"},
        {"id": "e5", "source": "type-1", "target": "screenshot-1"},
        {"id": "e6", "source": "screenshot-1", "target": "end-1"}
    ]
}

resp = requests.post(f"{BASE_URL}/workflows/", json=workflow_data, headers=headers)
wf = resp.json()
wf_id = wf["id"]
print(f"✅ 工作流创建成功: {wf['name']} (id={wf_id})")

# 运行工作流
resp = requests.post(f"{BASE_URL}/instances/", json={
    "workflow_id": wf_id,
    "triggered_by": "manual",
    "variables": {}
}, headers=headers)
instance = resp.json()
instance_id = instance["id"]
print(f"🚀 实例已启动: {instance_id}, 状态: {instance['status']}")

# 等待执行完成
for i in range(20):
    time.sleep(0.5)
    resp = requests.get(f"{BASE_URL}/instances/{instance_id}", headers=headers)
    inst = resp.json()
    print(f"  [{i+1}] 状态: {inst['status']}, 进度: {inst['progress']}%, 当前节点: {inst.get('current_node_id', '-')}")
    if inst["status"] in ("completed", "failed", "cancelled"):
        break

# 获取执行日志
resp = requests.get(f"{BASE_URL}/logs/?instance_id={instance_id}", headers=headers)
logs = resp.json()
print(f"\n📋 执行日志 ({len(logs)} 条):")
for log in reversed(logs):
    level_icon = "✅" if log["level"] == "info" else "❌"
    print(f"  {level_icon} [{log['created_at'][-12:]}] {log['message']}")
    if log.get("details"):
        details = log["details"]
        if "error" in str(details).lower():
            print(f"     详情: {json.dumps(details, ensure_ascii=False)[:200]}")

print(f"\n最终状态: {inst['status']}")
if inst.get("error_message"):
    print(f"错误: {inst['error_message']}")
if inst.get("result"):
    print(f"结果: {json.dumps(inst['result'], ensure_ascii=False)[:200]}")
