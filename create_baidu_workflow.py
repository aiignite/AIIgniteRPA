#!/usr/bin/env python3
"""创建百度搜索工作流"""

import json
import uuid
from datetime import datetime
import psycopg2
from psycopg2.extras import execute_values

# 数据库连接配置
conn = psycopg2.connect(
    host="localhost",
    database="rpa_copilot",
    user="postgres",
    password="postgres"
)
cur = conn.cursor()

workflow_id = str(uuid.uuid4())
workflow_name = "百度搜索Google"
workflow_description = "打开Chrome浏览器，访问百度，搜索Google，点击第一个搜索结果"

# 定义节点
nodes = [
    # 开始节点
    {
        "id": "start",
        "type": "start",
        "position": {"x": 100, "y": 50},
        "data": {"label": "开始"}
    },
    # 打开Chrome浏览器
    {
        "id": "open_chrome",
        "type": "action",
        "position": {"x": 100, "y": 150},
        "data": {
            "label": "打开Chrome",
            "nodeType": "openApp",
            "params": {
                "app_path": "/Applications/Google Chrome.app"
            }
        }
    },
    # 等待浏览器启动
    {
        "id": "wait_chrome_start",
        "type": "action",
        "position": {"x": 100, "y": 250},
        "data": {
            "label": "等待2秒",
            "nodeType": "wait",
            "params": {
                "seconds": 2
            }
        }
    },
    # 点击地址栏
    {
        "id": "click_address_bar",
        "type": "action",
        "position": {"x": 100, "y": 350},
        "data": {
            "label": "点击地址栏",
            "nodeType": "click",
            "params": {
                "x": 640,
                "y": 70
            }
        }
    },
    # 输入百度URL
    {
        "id": "input_baidu_url",
        "type": "action",
        "position": {"x": 100, "y": 450},
        "data": {
            "label": "输入百度URL",
            "nodeType": "typeText",
            "params": {
                "text": "www.baidu.com"
            }
        }
    },
    # 按Enter键访问网站
    {
        "id": "press_enter",
        "type": "action",
        "position": {"x": 100, "y": 550},
        "data": {
            "label": "按Enter",
            "nodeType": "hotkey",
            "params": {
                "keys": ["return"]
            }
        }
    },
    # 等待页面加载
    {
        "id": "wait_page_load",
        "type": "action",
        "position": {"x": 100, "y": 650},
        "data": {
            "label": "等待3秒",
            "nodeType": "wait",
            "params": {
                "seconds": 3
            }
        }
    },
    # 点击搜索框
    {
        "id": "click_search_box",
        "type": "action",
        "position": {"x": 100, "y": 750},
        "data": {
            "label": "点击搜索框",
            "nodeType": "click",
            "params": {
                "x": 640,
                "y": 150
            }
        }
    },
    # 输入搜索关键词
    {
        "id": "input_search_keyword",
        "type": "action",
        "position": {"x": 100, "y": 850},
        "data": {
            "label": "输入google",
            "nodeType": "typeText",
            "params": {
                "text": "google"
            }
        }
    },
    # 点击搜索按钮
    {
        "id": "click_search_button",
        "type": "action",
        "position": {"x": 100, "y": 950},
        "data": {
            "label": "点击搜索按钮",
            "nodeType": "click",
            "params": {
                "x": 640,
                "y": 220
            }
        }
    },
    # 等待搜索结果加载
    {
        "id": "wait_search_result",
        "type": "action",
        "position": {"x": 100, "y": 1050},
        "data": {
            "label": "等待3秒",
            "nodeType": "wait",
            "params": {
                "seconds": 3
            }
        }
    },
    # 点击第一个搜索结果
    {
        "id": "click_first_result",
        "type": "action",
        "position": {"x": 100, "y": 1150},
        "data": {
            "label": "点击第一个结果",
            "nodeType": "click",
            "params": {
                "x": 640,
                "y": 350
            }
        }
    },
    # 等待页面加载
    {
        "id": "wait_final_load",
        "type": "action",
        "position": {"x": 100, "y": 1250},
        "data": {
            "label": "等待2秒",
            "nodeType": "wait",
            "params": {
                "seconds": 2
            }
        }
    },
    # 结束节点
    {
        "id": "end",
        "type": "end",
        "position": {"x": 100, "y": 1350},
        "data": {"label": "结束"}
    }
]

# 定义边（连接线）
edges = []
for i in range(len(nodes) - 1):
    edges.append({
        "id": f"edge_{i}",
        "source": nodes[i]["id"],
        "target": nodes[i + 1]["id"],
        "animated": True
    })

# 转换为JSON
nodes_json = json.dumps(nodes)
edges_json = json.dumps(edges)

print(f"创建工作流: {workflow_name}")
print(f"节点数: {len(nodes)}")
print(f"边数: {len(edges)}")

# 获取第一个用户的ID（如果没有特定的用户ID）
cur.execute("SELECT id FROM users LIMIT 1")
result = cur.fetchone()
user_id = result[0] if result else None

# 插入工作流
insert_sql = """
INSERT INTO workflows (id, name, description, status, nodes_data, edges_data, user_id, created_at, updated_at)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
"""

cur.execute(insert_sql, (
    workflow_id,
    workflow_name,
    workflow_description,
    "draft",
    nodes_json,
    edges_json,
    user_id,
    datetime.utcnow(),
    datetime.utcnow()
))

conn.commit()
print(f"✓ 工作流已创建，ID: {workflow_id}")
print(f"\n工作流信息:")
print(f"  名称: {workflow_name}")
print(f"  状态: draft")
print(f"  节点数: {len(nodes)}")
print(f"  连接数: {len(edges)}")

cur.close()
conn.close()
