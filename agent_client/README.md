# RPA Agent 客户端

在局域网远程机器上执行 RPA 工作流的轻量级客户端。

## 系统要求

- **Python 3.10+**
- **Windows 10+** / **macOS 12+** / **Ubuntu 20.04+**
- 需要有桌面环境（RPA 操作需要屏幕）

## 快速开始

### Windows

1. 解压 `agent_client.zip`
2. **编辑环境变量**（可选）:
   ```
   set RPA_SERVER_URL=http://中控服务器IP:3515
   set RPA_AGENT_TOKEN=your-token
   set RPA_AGENT_NAME=my-pc
   ```
3. 双击 `start.bat` 运行

### macOS / Linux

1. 解压 `agent_client.zip`
2. 进入目录:
   ```bash
   cd agent_client
   chmod +x start.sh
   ```
3. 启动:
   ```bash
   RPA_SERVER_URL=http://中控服务器IP:3515 RPA_AGENT_TOKEN=your-token ./start.sh
   ```

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `RPA_AGENT_NAME` | 节点名称（应唯一） | 机器 hostname |
| `RPA_AGENT_PORT` | Agent 监听端口 | 3520 |
| `RPA_AGENT_PUBLIC_HOST` | 对外 IP 地址 | 自动检测 LAN IP |
| `RPA_SERVER_URL` | 中控服务器地址 | http://localhost:3515 |
| `RPA_AGENT_TOKEN` | 安全认证 Token | change-me |
| `RPA_HEARTBEAT_INTERVAL` | 心跳间隔（秒） | 30 |

也可以创建 `.env` 文件配置:

```env
RPA_SERVER_URL=http://192.168.1.100:3515
RPA_AGENT_TOKEN=my-secret-token
RPA_AGENT_NAME=office-pc-01
```

## 工作流程

1. Agent 启动后自动向中控服务器注册
2. 管理员在 Web 界面审批该 Agent
3. 创建工作流/定时任务时可选择此 Agent 执行
4. Agent 接收任务 → 执行 RPA 操作 → 回调结果给中控
