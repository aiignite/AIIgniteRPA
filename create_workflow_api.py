#!/usr/bin/env python3
"""通过API创建百度搜索工作流"""

import json
import requests
import time

# 工作流配置
workflow_config = {
    "name": "百度搜索Google",
    "description": "打开Chrome浏览器，访问百度，搜索Google，点击第一个搜索结果",
    "is_public": False,
    "tags": ["浏览器", "搜索"],
    "nodes_data": [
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
    ],
    "edges_data": [
        {"id": f"edge_{i}", "source": f"node_{i}" if i > 0 else "start", 
         "target": f"node_{i+1}", "animated": True}
        for i in range(13)
    ],
    "viewport": {"x": 0, "y": 0, "zoom": 1}
}

# 修正edges_data的source和target
edges = []
node_ids = [
    "start", "open_chrome", "wait_chrome_start", "click_address_bar",
    "input_baidu_url", "press_enter", "wait_page_load", "click_search_box",
    "input_search_keyword", "click_search_button", "wait_search_result",
    "click_first_result", "wait_final_load", "end"
]

for i in range(len(node_ids) - 1):
    edges.append({
        "id": f"edge_{i}",
        "source": node_ids[i],
        "target": node_ids[i + 1],
        "animated": True
    })

workflow_config["edges_data"] = edges

# 创建工作流
api_url = "http://localhost:8000/api/workflows"

try:
    print("创建百度搜索工作流...")
    response = requests.post(api_url, json=workflow_config, timeout=10)
    
    if response.status_code == 201:
        result = response.json()
        print(f"✓ 工作流创建成功")
        print(f"  ID: {result['id']}")
        print(f"  名称: {result['name']}")
        print(f"  节点数: {len(result['nodes_data'])}")
        print(f"  连接数: {len(result['edges_data'])}")
    else:
        print(f"✗ 创建失败: {response.status_code}")
        print(f"  响应: {response.text}")
except Exception as e:
    print(f"✗ 错误: {e}")
