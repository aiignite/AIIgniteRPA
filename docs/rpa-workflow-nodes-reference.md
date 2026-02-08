# RPA Copilot 流程节点参考文档

> 本文档用于提供给 AI 助手（ChatGPT、Claude 等），帮助其根据用户自然语言描述生成可导入的 JSON 流程。
> 请将本文档内容粘贴到对话中，然后描述你需要的自动化流程。

---

## 输出格式

生成的 JSON 需遵循以下结构，可直接导入 RPA Copilot 流程编辑器：

```json
{
  "name": "流程名称",
  "nodes": [
    {
      "id": "唯一ID",
      "type": "节点类型",
      "position": { "x": 数字, "y": 数字 },
      "data": {
        "label": "节点显示名称",
        "nodeType": "节点类型",
        "params": { /* 节点参数 */ }
      }
    }
  ],
  "edges": [
    {
      "id": "边ID",
      "source": "源节点ID",
      "target": "目标节点ID",
      "type": "smoothstep",
      "animated": true
    }
  ]
}
```

## 布局规则

- 节点纵向排列，每个节点 Y 间距约 120-150
- 起始坐标建议 `{ x: 300, y: 50 }`
- 所有流程必须以 `start` 节点开始，以 `end` 节点结束
- 边按执行顺序从前到后连接

---

## 节点类型参考

### 1. start - 开始节点
- **描述**: 流程入口，每个流程必须有且只有一个
- **参数**: 无
- **示例**:
```json
{ "id": "start-1", "type": "start", "position": { "x": 300, "y": 50 }, "data": { "label": "开始", "nodeType": "start" } }
```

### 2. end - 结束节点
- **描述**: 流程出口，标记流程结束
- **参数**: 无
- **示例**:
```json
{ "id": "end-1", "type": "end", "position": { "x": 300, "y": 800 }, "data": { "label": "结束", "nodeType": "end" } }
```

### 3. click - 鼠标单击
- **描述**: 在指定坐标执行鼠标单击
- **参数**:
  - `x` (number): X 坐标
  - `y` (number): Y 坐标
  - `timeout_seconds` (number, 默认30): 超时时间
  - `on_error` (string, 默认"stop"): 错误处理 ("stop" | "skip" | "retry")
  - `retry_count` (number, 默认3): 重试次数 (on_error="retry"时)
  - `retry_interval` (number, 默认2): 重试间隔秒数
- **示例**:
```json
{ "id": "click-1", "type": "click", "position": { "x": 300, "y": 200 }, "data": { "label": "点击登录按钮", "nodeType": "click", "params": { "x": 500, "y": 300, "timeout_seconds": 10 } } }
```

### 4. doubleClick - 鼠标双击
- **描述**: 在指定坐标执行鼠标双击
- **参数**: 同 click

### 5. rightClick - 鼠标右击
- **描述**: 在指定坐标执行鼠标右键点击
- **参数**: 同 click

### 6. mouseMove - 移动鼠标
- **描述**: 将鼠标移动到指定坐标
- **参数**:
  - `x` (number): 目标 X 坐标
  - `y` (number): 目标 Y 坐标
  - `duration` (number, 默认0.3): 移动耗时（秒）

### 7. scroll - 鼠标滚动
- **描述**: 执行鼠标滚轮操作
- **参数**:
  - `clicks` (number): 滚动量（正数向上，负数向下）

### 8. typeText - 输入文本
- **描述**: 通过键盘输入指定文本
- **参数**:
  - `text` (string): 要输入的文本内容
- **示例**:
```json
{ "id": "type-1", "type": "typeText", "position": { "x": 300, "y": 350 }, "data": { "label": "输入用户名", "nodeType": "typeText", "params": { "text": "admin", "timeout_seconds": 10 } } }
```

### 9. hotkey - 快捷键
- **描述**: 按下键盘快捷键组合
- **参数**:
  - `keys` (string[]): 按键组合，如 ["ctrl", "c"]
- **常用组合**: ["ctrl","a"]全选, ["ctrl","c"]复制, ["ctrl","v"]粘贴, ["enter"]回车, ["tab"]制表, ["escape"]取消
- **示例**:
```json
{ "id": "hotkey-1", "type": "hotkey", "position": { "x": 300, "y": 500 }, "data": { "label": "回车确认", "nodeType": "hotkey", "params": { "keys": ["enter"] } } }
```

### 10. imageClick - 图像点击
- **描述**: 通过图像识别定位屏幕元素并点击
- **参数**:
  - `element_name` (string): 元素名称（来自元素库）
  - `element_id` (string): 元素ID（来自元素库）
  - `template_path` (string): 模板图片路径（如不使用元素库）
  - `threshold` (number, 默认0.8): 匹配阈值 0-1
  - `offset_x` (number, 默认0): 点击偏移 X
  - `offset_y` (number, 默认0): 点击偏移 Y
  - `timeout_seconds` / `on_error` / `retry_count` / `retry_interval`: 同 click
- **示例**:
```json
{ "id": "imgClick-1", "type": "imageClick", "position": { "x": 300, "y": 200 }, "data": { "label": "点击搜索图标", "nodeType": "imageClick", "params": { "element_name": "搜索图标", "threshold": 0.85, "timeout_seconds": 15, "on_error": "retry", "retry_count": 3, "retry_interval": 2 } } }
```

### 11. imageDoubleClick - 图像双击
- **描述**: 通过图像识别定位并双击
- **参数**: 同 imageClick

### 12. imageWait - 等待图像
- **描述**: 等待指定图像出现在屏幕上
- **参数**:
  - 同 imageClick，额外:
  - `timeout` (number, 默认30): 等待超时秒数

### 13. imageInput - 图像定位输入
- **描述**: 通过图像识别定位输入框，然后输入文本
- **参数**:
  - 同 imageClick，额外:
  - `text` (string): 要输入的文本
  - `before_input` (string, 默认"click"): 输入前操作 ("click" | "doubleClick" | "tripleClick")

### 14. wait - 等待
- **描述**: 暂停执行指定时间
- **参数**:
  - `seconds` (number): 等待秒数
- **示例**:
```json
{ "id": "wait-1", "type": "wait", "position": { "x": 300, "y": 400 }, "data": { "label": "等待页面加载", "nodeType": "wait", "params": { "seconds": 3 } } }
```

### 15. condition - 条件判断
- **描述**: 根据条件表达式决定执行路径
- **参数**:
  - `condition` (string): 条件表达式，如 "count > 5"
- **注意**: 条件节点有两个输出: `true` 和 `false` 分支

### 16. loop - 循环
- **描述**: 重复执行指定次数
- **参数**:
  - `count` (number): 循环次数
  - `counterVariable` (string, 默认"_loop_counter"): 计数变量名

### 17. screenshot - 截图
- **描述**: 对屏幕进行截图保存
- **参数**:
  - `filename` (string): 保存文件名
  - `region` (string, 默认"fullscreen"): 截图区域 ("fullscreen" | "active_window" | "custom")
  - `custom_x`, `custom_y`, `custom_width`, `custom_height` (number): 自定义区域参数 (region="custom"时)

### 18. openApp - 打开应用
- **描述**: 启动桌面应用程序
- **参数**:
  - `app_path` (string): 应用路径，如 "/Applications/Safari.app"

### 19. relativeClick - 窗口相对点击
- **描述**: 以目标窗口为基准，在相对位置处执行点击。不依赖绝对屏幕坐标，窗口移动/缩放后仍可定位。
- **参数**:
  - `window_title` (string): 目标窗口标题关键词（模糊匹配）
  - `rel_x` (number, 0~1): 相对 X 坐标（0=左边缘，1=右边缘，0.5=中间）
  - `rel_y` (number, 0~1): 相对 Y 坐标（0=上边缘，1=下边缘，0.5=中间）
  - `offset_x` (number, 默认0): 像素偏移 X
  - `offset_y` (number, 默认0): 像素偏移 Y
- **示例**:
```json
{ "id": "relativeClick-1", "type": "relativeClick", "position": { "x": 300, "y": 200 }, "data": { "label": "点击窗口中间", "nodeType": "relativeClick", "params": { "window_title": "Chrome", "rel_x": 0.5, "rel_y": 0.5 } } }
```

### 20. relativeDoubleClick - 窗口相对双击
- **描述**: 以目标窗口为基准，在相对位置处执行双击
- **参数**: 同 relativeClick

### 21. relativeRightClick - 窗口相对右击
- **描述**: 以目标窗口为基准，在相对位置处执行右键点击
- **参数**: 同 relativeClick

### 22. relativeInput - 窗口相对输入
- **描述**: 以目标窗口为基准，点击相对位置后输入文本
- **参数**:
  - 同 relativeClick，额外:
  - `text` (string): 要输入的文本
- **示例**:
```json
{ "id": "relativeInput-1", "type": "relativeInput", "position": { "x": 300, "y": 300 }, "data": { "label": "搜索框输入", "nodeType": "relativeInput", "params": { "window_title": "Chrome", "rel_x": 0.5, "rel_y": 0.08, "text": "hello" } } }
```

---

## 通用超时与错误处理参数

以下参数适用于所有操作节点（click/typeText/imageClick 等）：

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| timeout_seconds | number | 30 | 超时时间（秒），0=不限 |
| on_error | string | "stop" | 错误处理策略 |
| retry_count | number | 3 | 重试次数 (on_error="retry") |
| retry_interval | number | 2 | 重试间隔秒数 |

**on_error 可选值**:
- `"stop"`: 停止执行整个流程
- `"skip"`: 跳过当前节点继续执行
- `"retry"`: 重试指定次数

---

## 示例流程

### 示例1: 自动登录网站

```json
{
  "name": "自动登录网站",
  "nodes": [
    { "id": "start-1", "type": "start", "position": { "x": 300, "y": 50 }, "data": { "label": "开始", "nodeType": "start" } },
    { "id": "openApp-1", "type": "openApp", "position": { "x": 300, "y": 180 }, "data": { "label": "打开浏览器", "nodeType": "openApp", "params": { "app_path": "/Applications/Google Chrome.app" } } },
    { "id": "wait-1", "type": "wait", "position": { "x": 300, "y": 310 }, "data": { "label": "等待浏览器启动", "nodeType": "wait", "params": { "seconds": 3 } } },
    { "id": "click-1", "type": "click", "position": { "x": 300, "y": 440 }, "data": { "label": "点击地址栏", "nodeType": "click", "params": { "x": 400, "y": 50 } } },
    { "id": "type-1", "type": "typeText", "position": { "x": 300, "y": 570 }, "data": { "label": "输入网址", "nodeType": "typeText", "params": { "text": "https://example.com/login" } } },
    { "id": "hotkey-1", "type": "hotkey", "position": { "x": 300, "y": 700 }, "data": { "label": "回车访问", "nodeType": "hotkey", "params": { "keys": ["enter"] } } },
    { "id": "wait-2", "type": "wait", "position": { "x": 300, "y": 830 }, "data": { "label": "等待页面加载", "nodeType": "wait", "params": { "seconds": 3 } } },
    { "id": "imgClick-1", "type": "imageClick", "position": { "x": 300, "y": 960 }, "data": { "label": "点击用户名输入框", "nodeType": "imageClick", "params": { "element_name": "用户名输入框", "threshold": 0.85, "timeout_seconds": 10 } } },
    { "id": "type-2", "type": "typeText", "position": { "x": 300, "y": 1090 }, "data": { "label": "输入用户名", "nodeType": "typeText", "params": { "text": "admin" } } },
    { "id": "hotkey-2", "type": "hotkey", "position": { "x": 300, "y": 1220 }, "data": { "label": "Tab切换", "nodeType": "hotkey", "params": { "keys": ["tab"] } } },
    { "id": "type-3", "type": "typeText", "position": { "x": 300, "y": 1350 }, "data": { "label": "输入密码", "nodeType": "typeText", "params": { "text": "password123" } } },
    { "id": "imgClick-2", "type": "imageClick", "position": { "x": 300, "y": 1480 }, "data": { "label": "点击登录按钮", "nodeType": "imageClick", "params": { "element_name": "登录按钮", "threshold": 0.8, "on_error": "retry", "retry_count": 3 } } },
    { "id": "wait-3", "type": "wait", "position": { "x": 300, "y": 1610 }, "data": { "label": "等待登录完成", "nodeType": "wait", "params": { "seconds": 5 } } },
    { "id": "screenshot-1", "type": "screenshot", "position": { "x": 300, "y": 1740 }, "data": { "label": "保存登录结果", "nodeType": "screenshot", "params": { "filename": "login_result.png", "region": "active_window" } } },
    { "id": "end-1", "type": "end", "position": { "x": 300, "y": 1870 }, "data": { "label": "结束", "nodeType": "end" } }
  ],
  "edges": [
    { "id": "e1", "source": "start-1", "target": "openApp-1", "type": "smoothstep", "animated": true },
    { "id": "e2", "source": "openApp-1", "target": "wait-1", "type": "smoothstep", "animated": true },
    { "id": "e3", "source": "wait-1", "target": "click-1", "type": "smoothstep", "animated": true },
    { "id": "e4", "source": "click-1", "target": "type-1", "type": "smoothstep", "animated": true },
    { "id": "e5", "source": "type-1", "target": "hotkey-1", "type": "smoothstep", "animated": true },
    { "id": "e6", "source": "hotkey-1", "target": "wait-2", "type": "smoothstep", "animated": true },
    { "id": "e7", "source": "wait-2", "target": "imgClick-1", "type": "smoothstep", "animated": true },
    { "id": "e8", "source": "imgClick-1", "target": "type-2", "type": "smoothstep", "animated": true },
    { "id": "e9", "source": "type-2", "target": "hotkey-2", "type": "smoothstep", "animated": true },
    { "id": "e10", "source": "hotkey-2", "target": "type-3", "type": "smoothstep", "animated": true },
    { "id": "e11", "source": "type-3", "target": "imgClick-2", "type": "smoothstep", "animated": true },
    { "id": "e12", "source": "imgClick-2", "target": "wait-3", "type": "smoothstep", "animated": true },
    { "id": "e13", "source": "wait-3", "target": "screenshot-1", "type": "smoothstep", "animated": true },
    { "id": "e14", "source": "screenshot-1", "target": "end-1", "type": "smoothstep", "animated": true }
  ]
}
```

### 示例2: Excel 数据录入

```json
{
  "name": "Excel数据录入",
  "nodes": [
    { "id": "start-1", "type": "start", "position": { "x": 300, "y": 50 }, "data": { "label": "开始", "nodeType": "start" } },
    { "id": "imgClick-1", "type": "imageClick", "position": { "x": 300, "y": 180 }, "data": { "label": "打开Excel文件", "nodeType": "imageClick", "params": { "element_name": "Excel图标", "threshold": 0.85, "timeout_seconds": 15, "on_error": "retry", "retry_count": 3 } } },
    { "id": "wait-1", "type": "wait", "position": { "x": 300, "y": 310 }, "data": { "label": "等待Excel加载", "nodeType": "wait", "params": { "seconds": 5 } } },
    { "id": "imgClick-2", "type": "imageClick", "position": { "x": 300, "y": 440 }, "data": { "label": "点击A1单元格", "nodeType": "imageClick", "params": { "element_name": "A1单元格", "threshold": 0.8, "timeout_seconds": 10 } } },
    { "id": "type-1", "type": "typeText", "position": { "x": 300, "y": 570 }, "data": { "label": "输入标题", "nodeType": "typeText", "params": { "text": "销售数据报表" } } },
    { "id": "hotkey-1", "type": "hotkey", "position": { "x": 300, "y": 700 }, "data": { "label": "Tab下一格", "nodeType": "hotkey", "params": { "keys": ["tab"] } } },
    { "id": "type-2", "type": "typeText", "position": { "x": 300, "y": 830 }, "data": { "label": "输入日期", "nodeType": "typeText", "params": { "text": "2024-01-01" } } },
    { "id": "hotkey-2", "type": "hotkey", "position": { "x": 300, "y": 960 }, "data": { "label": "保存文件", "nodeType": "hotkey", "params": { "keys": ["ctrl", "s"] } } },
    { "id": "wait-2", "type": "wait", "position": { "x": 300, "y": 1090 }, "data": { "label": "等待保存完成", "nodeType": "wait", "params": { "seconds": 2 } } },
    { "id": "screenshot-1", "type": "screenshot", "position": { "x": 300, "y": 1220 }, "data": { "label": "截图保存结果", "nodeType": "screenshot", "params": { "filename": "excel_result.png", "region": "active_window" } } },
    { "id": "end-1", "type": "end", "position": { "x": 300, "y": 1350 }, "data": { "label": "结束", "nodeType": "end" } }
  ],
  "edges": [
    { "id": "e1", "source": "start-1", "target": "imgClick-1", "type": "smoothstep", "animated": true },
    { "id": "e2", "source": "imgClick-1", "target": "wait-1", "type": "smoothstep", "animated": true },
    { "id": "e3", "source": "wait-1", "target": "imgClick-2", "type": "smoothstep", "animated": true },
    { "id": "e4", "source": "imgClick-2", "target": "type-1", "type": "smoothstep", "animated": true },
    { "id": "e5", "source": "type-1", "target": "hotkey-1", "type": "smoothstep", "animated": true },
    { "id": "e6", "source": "hotkey-1", "target": "type-2", "type": "smoothstep", "animated": true },
    { "id": "e7", "source": "type-2", "target": "hotkey-2", "type": "smoothstep", "animated": true },
    { "id": "e8", "source": "hotkey-2", "target": "wait-2", "type": "smoothstep", "animated": true },
    { "id": "e9", "source": "wait-2", "target": "screenshot-1", "type": "smoothstep", "animated": true },
    { "id": "e10", "source": "screenshot-1", "target": "end-1", "type": "smoothstep", "animated": true }
  ]
}
```

### 示例3: 桌面应用图像识别自动化

```json
{
  "name": "桌面应用图像识别自动化",
  "nodes": [
    { "id": "start-1", "type": "start", "position": { "x": 300, "y": 50 }, "data": { "label": "开始", "nodeType": "start" } },
    { "id": "imgClick-1", "type": "imageClick", "position": { "x": 300, "y": 180 }, "data": { "label": "识别并打开应用", "nodeType": "imageClick", "params": { "element_name": "应用图标", "threshold": 0.85, "timeout_seconds": 15, "on_error": "retry", "retry_count": 3, "retry_interval": 2 } } },
    { "id": "wait-1", "type": "wait", "position": { "x": 300, "y": 310 }, "data": { "label": "等待应用启动", "nodeType": "wait", "params": { "seconds": 5 } } },
    { "id": "imgWait-1", "type": "imageWait", "position": { "x": 300, "y": 440 }, "data": { "label": "等待主界面出现", "nodeType": "imageWait", "params": { "element_name": "应用主界面", "threshold": 0.8, "timeout": 30, "on_error": "retry", "retry_count": 2 } } },
    { "id": "imgDblClick-1", "type": "imageDoubleClick", "position": { "x": 300, "y": 570 }, "data": { "label": "双击目标按钮", "nodeType": "imageDoubleClick", "params": { "element_name": "目标按钮", "threshold": 0.85, "timeout_seconds": 10 } } },
    { "id": "imgInput-1", "type": "imageInput", "position": { "x": 300, "y": 700 }, "data": { "label": "定位输入框并输入", "nodeType": "imageInput", "params": { "element_name": "搜索框", "text": "查询关键词", "threshold": 0.8, "before_input": "tripleClick", "timeout_seconds": 10 } } },
    { "id": "hotkey-1", "type": "hotkey", "position": { "x": 300, "y": 830 }, "data": { "label": "回车确认", "nodeType": "hotkey", "params": { "keys": ["enter"] } } },
    { "id": "wait-2", "type": "wait", "position": { "x": 300, "y": 960 }, "data": { "label": "等待结果", "nodeType": "wait", "params": { "seconds": 3 } } },
    { "id": "screenshot-1", "type": "screenshot", "position": { "x": 300, "y": 1090 }, "data": { "label": "保存结果截图", "nodeType": "screenshot", "params": { "filename": "result.png", "region": "active_window" } } },
    { "id": "end-1", "type": "end", "position": { "x": 300, "y": 1220 }, "data": { "label": "结束", "nodeType": "end" } }
  ],
  "edges": [
    { "id": "e1", "source": "start-1", "target": "imgClick-1", "type": "smoothstep", "animated": true },
    { "id": "e2", "source": "imgClick-1", "target": "wait-1", "type": "smoothstep", "animated": true },
    { "id": "e3", "source": "wait-1", "target": "imgWait-1", "type": "smoothstep", "animated": true },
    { "id": "e4", "source": "imgWait-1", "target": "imgDblClick-1", "type": "smoothstep", "animated": true },
    { "id": "e5", "source": "imgDblClick-1", "target": "imgInput-1", "type": "smoothstep", "animated": true },
    { "id": "e6", "source": "imgInput-1", "target": "hotkey-1", "type": "smoothstep", "animated": true },
    { "id": "e7", "source": "hotkey-1", "target": "wait-2", "type": "smoothstep", "animated": true },
    { "id": "e8", "source": "wait-2", "target": "screenshot-1", "type": "smoothstep", "animated": true },
    { "id": "e9", "source": "screenshot-1", "target": "end-1", "type": "smoothstep", "animated": true }
  ]
}
```

---

## 使用提示

1. **给 AI 的指令格式**: "请根据以上节点参考，生成一个[描述你的自动化需求]的 JSON 流程"
2. **图像识别节点**: `element_name` 需要与 RPA Copilot 元素库中的元素名称对应。如尚未添加元素，可先用描述性名称，后续在元素库中补充
3. **节点 ID 命名**: 建议使用 `类型-序号` 格式，如 `click-1`, `wait-2`
4. **坐标布局**: Y 坐标每个节点递增 130 即可保持美观
5. **导入方式**: 将生成的 JSON 保存为 `.json` 文件，在 RPA Copilot 流程编辑器工具栏点击「导入」按钮导入
