#!/usr/bin/env python3
"""更新工作流"""
import json
import psycopg2
from datetime import datetime

conn = psycopg2.connect(
    host="localhost", database="rpa_copilot",
    user="postgres", password="postgres"
)
cur = conn.cursor()

workflow_id = "47725e96-a3bd-48a5-b1a5-95018612f447"

nodes = [
    {"id": "start", "type": "start", "position": {"x": 100, "y": 50}, "data": {"label": "开始"}},
    {"id": "open_chrome", "type": "action", "position": {"x": 100, "y": 150}, "data": {"label": "打开Chrome", "nodeType": "openApp", "params": {"app_path": "/Applications/Google Chrome.app"}}},
    {"id": "wait_chrome_start", "type": "action", "position": {"x": 100, "y": 250}, "data": {"label": "等待2秒", "nodeType": "wait", "params": {"seconds": 2}}},
    {"id": "click_address_bar", "type": "action", "position": {"x": 100, "y": 350}, "data": {"label": "点击地址栏", "nodeType": "click", "params": {"x": 640, "y": 70}}},
    {"id": "input_baidu_url", "type": "action", "position": {"x": 100, "y": 450}, "data": {"label": "输入百度URL", "nodeType": "typeText", "params": {"text": "www.baidu.com"}}},
    {"id": "press_enter", "type": "action", "position": {"x": 100, "y": 550}, "data": {"label": "按Enter", "nodeType": "hotkey", "params": {"keys": ["return"]}}},
    {"id": "wait_page_load", "type": "action", "position": {"x": 100, "y": 650}, "data": {"label": "等待3秒", "nodeType": "wait", "params": {"seconds": 3}}},
    {"id": "click_search_box", "type": "action", "position": {"x": 100, "y": 750}, "data": {"label": "点击搜索框", "nodeType": "click", "params": {"x": 640, "y": 150}}},
    {"id": "input_search_keyword", "type": "action", "position": {"x": 100, "y": 850}, "data": {"label": "输入google", "nodeType": "typeText", "params": {"text": "google"}}},
    {"id": "click_search_button", "type": "action", "position": {"x": 100, "y": 950}, "data": {"label": "点击搜索按钮", "nodeType": "click", "params": {"x": 640, "y": 220}}},
    {"id": "wait_search_result", "type": "action", "position": {"x": 100, "y": 1050}, "data": {"label": "等待3秒", "nodeType": "wait", "params": {"seconds": 3}}},
    {"id": "click_first_result", "type": "action", "position": {"x": 100, "y": 1150}, "data": {"label": "点击第一个结果", "nodeType": "click", "params": {"x": 640, "y": 350}}},
    {"id": "wait_final_load", "type": "action", "position": {"x": 100, "y": 1250}, "data": {"label": "等待2秒", "nodeType": "wait", "params": {"seconds": 2}}},
    {"id": "end", "type": "end", "position": {"x": 100, "y": 1350}, "data": {"label": "结束"}}
]

node_ids = [n["id"] for n in nodes]
edges = [{"id": f"edge_{i}", "source": node_ids[i], "target": node_ids[i+1], "animated": True} for i in range(len(node_ids) - 1)]

cur.execute("UPDATE workflows SET nodes_data = %s, edges_data = %s, updated_at = %s WHERE id = %s",
            (json.dumps(nodes), json.dumps(edges), datetime.utcnow(), workflow_id))
conn.commit()
print(f"✓ 工作流已更新: {len(nodes)} 个节点, {len(edges)} 个连接")
cur.close()
conn.close()
