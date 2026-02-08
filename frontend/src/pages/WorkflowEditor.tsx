import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Connection,
  Edge,
  Node,
  Panel,
  MarkerType,
  NodeTypes,
  Handle,
  Position,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  BaseEdge,
  EdgeProps,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Paper,
  Divider,
  Chip,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Drawer,
  Snackbar,
  Alert,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Badge,
  Menu,
  ListItemIcon,
  ListItemText,
  InputAdornment,
  useTheme,
} from '@mui/material';
import {
  Save as SaveIcon,
  PlayArrow as PlayIcon,
  ArrowBack as BackIcon,
  TouchApp as ClickIcon,
  Keyboard as TypeIcon,
  Timer as WaitIcon,
  CameraAlt as ScreenshotIcon,
  Launch as OpenAppIcon,
  CallSplit as ConditionIcon,
  Loop as LoopIcon,
  Mouse as MouseIcon,
  ImageSearch as ImageIcon,
  Start as StartIcon,
  Stop as StopIcon,
  SwapVert as ScrollIcon,
  Settings as SettingsIcon,
  Delete as DeleteIcon,
  Undo as UndoIcon,
  Redo as RedoIcon,
  FitScreen as FitScreenIcon,
  ContentCopy as CopyIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  FileDownload as ExportIcon,
  FileUpload as ImportIcon,
  Search as SearchIcon,
  Description as TemplateIcon,
  Web as WebIcon,
  Login as LoginIcon,
  DataObject as DataIcon,
  DesktopWindows as DesktopIcon,
  HelpOutline as HelpIcon,
  Image as ImageExportIcon,
  Map as MapIcon,
  SmartToy as AIIcon,
  CropFree as RelativeIcon,
  AdsClick as RelClickIcon,
} from '@mui/icons-material';
import { toPng } from 'html-to-image';
import { workflowApi, instanceApi, agentApi, systemApi, Agent } from '../api';
import type { CanvasUpdate, InstalledApp } from '../api';
import ImageBrowser from '../components/ImageBrowser';
import WorkflowScreenshots from '../components/WorkflowScreenshots';
import AISidebar from '../components/AISidebar';
import { useAIStore } from '../store/aiStore';

// ============ Node ID 工具 ============

/** 为指定类型生成不重复的节点 ID，格式: type-N */
function generateUniqueNodeId(type: string, existingNodes: Node[]): string {
  const pattern = new RegExp(`^${type}-(\\d+)$`);
  let maxNum = 0;
  for (const n of existingNodes) {
    const match = n.id.match(pattern);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `${type}-${maxNum + 1}`;
}

// ============ Custom Edge with Label ============

function LabeledEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
  sourceHandleId,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // 条件分支和循环分支的标签
  let label = '';
  let labelColor = '#94a3b8';
  if (sourceHandleId === 'true') {
    label = '是';
    labelColor = '#10b981';
  } else if (sourceHandleId === 'false') {
    label = '否';
    labelColor = '#ef4444';
  } else if (sourceHandleId === 'loop') {
    label = '循环';
    labelColor = '#8b5cf6';
  } else if (sourceHandleId === 'done') {
    label = '完成';
    labelColor = '#10b981';
  }

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={{ ...style, strokeWidth: 2 }} interactionWidth={20} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              fontSize: 11,
              fontWeight: 600,
              color: 'white',
              backgroundColor: labelColor,
              padding: '2px 8px',
              borderRadius: 10,
              pointerEvents: 'all',
              boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const edgeTypes = {
  labeled: LabeledEdge,
};

// ============ Custom Node Components ============

interface CustomNodeData {
  label: string;
  params?: Record<string, any>;
  [key: string]: any;
}

function StartNode({ data }: { data: CustomNodeData }) {
  return (
    <Box
      sx={{
        bgcolor: '#10b981',
        color: 'white',
        px: 3,
        py: 1.5,
        borderRadius: 50,
        fontSize: 14,
        fontWeight: 600,
        textAlign: 'center',
        minWidth: 80,
        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
      }}
    >
      {data.label || '开始'}
      <Handle type="source" position={Position.Bottom} style={{ background: '#10b981' }} />
    </Box>
  );
}

function EndNode({ data }: { data: CustomNodeData }) {
  return (
    <Box
      sx={{
        bgcolor: '#ef4444',
        color: 'white',
        px: 3,
        py: 1.5,
        borderRadius: 50,
        fontSize: 14,
        fontWeight: 600,
        textAlign: 'center',
        minWidth: 80,
        boxShadow: '0 2px 8px rgba(239, 68, 68, 0.3)',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#ef4444' }} />
      {data.label || '结束'}
    </Box>
  );
}

function ActionNode({ id, data, selected }: { id: string; data: CustomNodeData; selected?: boolean }) {
  const iconMap: Record<string, any> = {
    click: <ClickIcon sx={{ fontSize: 18 }} />,
    doubleClick: <ClickIcon sx={{ fontSize: 18 }} />,
    rightClick: <ClickIcon sx={{ fontSize: 18 }} />,
    typeText: <TypeIcon sx={{ fontSize: 18 }} />,
    wait: <WaitIcon sx={{ fontSize: 18 }} />,
    screenshot: <ScreenshotIcon sx={{ fontSize: 18 }} />,
    openApp: <OpenAppIcon sx={{ fontSize: 18 }} />,
    mouseMove: <MouseIcon sx={{ fontSize: 18 }} />,
    scroll: <ScrollIcon sx={{ fontSize: 18 }} />,
    imageClick: <ImageIcon sx={{ fontSize: 18 }} />,
    imageDoubleClick: <ImageIcon sx={{ fontSize: 18 }} />,
    imageInput: <ImageIcon sx={{ fontSize: 18 }} />,
    imageWait: <ImageIcon sx={{ fontSize: 18 }} />,
    hotkey: <TypeIcon sx={{ fontSize: 18 }} />,
    relativeClick: <RelClickIcon sx={{ fontSize: 18 }} />,
    relativeDoubleClick: <RelClickIcon sx={{ fontSize: 18 }} />,
    relativeRightClick: <RelClickIcon sx={{ fontSize: 18 }} />,
    relativeInput: <RelClickIcon sx={{ fontSize: 18 }} />,
  };

  const colorMap: Record<string, string> = {
    click: '#6366f1',
    doubleClick: '#6366f1',
    rightClick: '#6366f1',
    typeText: '#8b5cf6',
    wait: '#f59e0b',
    screenshot: '#06b6d4',
    openApp: '#10b981',
    mouseMove: '#6366f1',
    scroll: '#6366f1',
    imageClick: '#ec4899',
    imageDoubleClick: '#ec4899',
    imageInput: '#ec4899',
    imageWait: '#ec4899',
    hotkey: '#8b5cf6',
    relativeClick: '#0ea5e9',
    relativeDoubleClick: '#0ea5e9',
    relativeRightClick: '#0ea5e9',
    relativeInput: '#0ea5e9',
  };

  const nodeType = data.nodeType || 'click';
  const icon = iconMap[nodeType] || <SettingsIcon sx={{ fontSize: 18 }} />;
  const color = colorMap[nodeType] || '#6366f1';

  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: 2,
        borderColor: selected ? 'text.primary' : color,
        borderRadius: 2,
        minWidth: 180,
        boxShadow: selected
          ? `0 0 0 2px ${color}40, 0 4px 12px rgba(0,0,0,0.15)`
          : '0 2px 8px rgba(0,0,0,0.08)',
        overflow: 'hidden',
        transition: 'all 0.15s ease',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: color }} />
      <Box sx={{ bgcolor: color, color: 'white', px: 1.5, py: 0.6, display: 'flex', alignItems: 'center', gap: 0.8 }}>
        {icon}
        <Typography variant="caption" fontWeight={600} sx={{ flex: 1 }}>
          {data.label || nodeType}
        </Typography>
        <Typography variant="caption" sx={{ opacity: 0.7, fontSize: 10, fontFamily: 'monospace' }}>
          {id}
        </Typography>
      </Box>
      <Box sx={{ px: 1.5, py: 1, fontSize: 12, color: 'text.secondary' }}>
        {data.params?.text && <div>文本: {data.params.text}</div>}
        {data.params?.x !== undefined && <div>坐标: ({data.params.x}, {data.params.y})</div>}
        {data.params?.seconds && <div>等待: {data.params.seconds}s</div>}
        {data.params?.app_path && <div>应用: {data.params.app_path}</div>}
        {data.params?.keys && <div>快捷键: {data.params.keys?.join('+')}</div>}
        {data.params?.element_name && <div>图像: {data.params.element_name}</div>}
        {data.params?.template_path && !data.params?.element_name && <div>模板: 已配置</div>}
        {data.params?.on_error === 'retry' && <div style={{ color: '#f59e0b' }}>⟳ 重试{data.params?.retry_count || 3}次</div>}
        {(data.params?.timeout_seconds ?? 0) > 0 && <div>超时: {data.params?.timeout_seconds}s</div>}
        {!data.params || Object.keys(data.params).length === 0 ? (
          <div style={{ opacity: 0.5 }}>双击配置参数</div>
        ) : null}
      </Box>
      <Handle type="source" position={Position.Bottom} style={{ background: color }} />
    </Box>
  );
}

function ConditionNode({ id, data }: { id: string; data: CustomNodeData }) {
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: 2,
        borderColor: '#f59e0b',
        borderRadius: 2,
        minWidth: 160,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#f59e0b' }} />
      <Box sx={{ bgcolor: '#f59e0b', color: 'white', px: 1.5, py: 0.6, display: 'flex', alignItems: 'center', gap: 0.8 }}>
        <ConditionIcon sx={{ fontSize: 18 }} />
        <Typography variant="caption" fontWeight={600} sx={{ flex: 1 }}>
          {data.label || '条件判断'}
        </Typography>
        <Typography variant="caption" sx={{ opacity: 0.7, fontSize: 10, fontFamily: 'monospace' }}>
          {id}
        </Typography>
      </Box>
      <Box sx={{ px: 1.5, py: 1, fontSize: 12, color: 'text.secondary' }}>
        {data.params?.condition || '双击配置条件'}
      </Box>
      <Handle
        type="source"
        position={Position.Bottom}
        id="true"
        style={{ left: '30%', background: '#10b981' }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="false"
        style={{ left: '70%', background: '#ef4444' }}
      />
    </Box>
  );
}

function LoopNode({ id, data }: { id: string; data: CustomNodeData }) {
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: 2,
        borderColor: '#8b5cf6',
        borderRadius: 2,
        minWidth: 160,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#8b5cf6' }} />
      <Box sx={{ bgcolor: '#8b5cf6', color: 'white', px: 1.5, py: 0.6, display: 'flex', alignItems: 'center', gap: 0.8 }}>
        <LoopIcon sx={{ fontSize: 18 }} />
        <Typography variant="caption" fontWeight={600} sx={{ flex: 1 }}>
          {data.label || '循环'}
        </Typography>
        <Typography variant="caption" sx={{ opacity: 0.7, fontSize: 10, fontFamily: 'monospace' }}>
          {id}
        </Typography>
      </Box>
      <Box sx={{ px: 1.5, py: 1, fontSize: 12, color: 'text.secondary' }}>
        次数: {data.params?.count || '未设置'}
      </Box>
      <Handle
        type="source"
        position={Position.Bottom}
        id="loop"
        style={{ left: '30%', background: '#8b5cf6' }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="done"
        style={{ left: '70%', background: '#10b981' }}
      />
    </Box>
  );
}

const nodeTypes: NodeTypes = {
  start: StartNode,
  end: EndNode,
  click: ActionNode,
  doubleClick: ActionNode,
  rightClick: ActionNode,
  typeText: ActionNode,
  wait: ActionNode,
  screenshot: ActionNode,
  openApp: ActionNode,
  mouseMove: ActionNode,
  scroll: ActionNode,
  imageClick: ActionNode,
  imageDoubleClick: ActionNode,
  imageInput: ActionNode,
  imageWait: ActionNode,
  hotkey: ActionNode,
  condition: ConditionNode,
  loop: LoopNode,
  relativeClick: ActionNode,
  relativeDoubleClick: ActionNode,
  relativeRightClick: ActionNode,
  relativeInput: ActionNode,
};

// ============ Node Palette ============

const paletteItems = [
  { type: 'click', label: '点击', icon: <ClickIcon />, color: '#6366f1', category: '鼠标操作' },
  { type: 'doubleClick', label: '双击', icon: <ClickIcon />, color: '#6366f1', category: '鼠标操作' },
  { type: 'rightClick', label: '右击', icon: <ClickIcon />, color: '#6366f1', category: '鼠标操作' },
  { type: 'mouseMove', label: '移动鼠标', icon: <MouseIcon />, color: '#6366f1', category: '鼠标操作' },
  { type: 'scroll', label: '滚动', icon: <ScrollIcon />, color: '#6366f1', category: '鼠标操作' },
  { type: 'typeText', label: '输入文本', icon: <TypeIcon />, color: '#8b5cf6', category: '键盘操作' },
  { type: 'hotkey', label: '快捷键', icon: <TypeIcon />, color: '#8b5cf6', category: '键盘操作' },
  { type: 'imageClick', label: '图像点击', icon: <ImageIcon />, color: '#ec4899', category: '图像识别' },
  { type: 'imageDoubleClick', label: '图像双击', icon: <ImageIcon />, color: '#ec4899', category: '图像识别' },
  { type: 'imageInput', label: '图像定位输入', icon: <ImageIcon />, color: '#ec4899', category: '图像识别' },
  { type: 'imageWait', label: '等待图像', icon: <ImageIcon />, color: '#ec4899', category: '图像识别' },
  { type: 'relativeClick', label: '窗口相对点击', icon: <RelClickIcon />, color: '#0ea5e9', category: '相对定位' },
  { type: 'relativeDoubleClick', label: '窗口相对双击', icon: <RelClickIcon />, color: '#0ea5e9', category: '相对定位' },
  { type: 'relativeRightClick', label: '窗口相对右击', icon: <RelClickIcon />, color: '#0ea5e9', category: '相对定位' },
  { type: 'relativeInput', label: '窗口相对输入', icon: <RelClickIcon />, color: '#0ea5e9', category: '相对定位' },
  { type: 'wait', label: '等待', icon: <WaitIcon />, color: '#f59e0b', category: '流程控制' },
  { type: 'condition', label: '条件判断', icon: <ConditionIcon />, color: '#f59e0b', category: '流程控制' },
  { type: 'loop', label: '循环', icon: <LoopIcon />, color: '#8b5cf6', category: '流程控制' },
  { type: 'screenshot', label: '截图', icon: <ScreenshotIcon />, color: '#06b6d4', category: '系统操作' },
  { type: 'openApp', label: '打开应用', icon: <OpenAppIcon />, color: '#10b981', category: '系统操作' },
];

// ============ Workflow Templates ============
const workflowTemplates = [
  {
    name: '网页数据采集',
    description: '打开浏览器 → 等待加载 → 输入URL → 循环采集数据 → 截图保存',
    icon: <WebIcon />,
    nodes: [
      { id: 'start-1', type: 'start', position: { x: 300, y: 50 }, data: { label: '开始' } },
      { id: 'openApp-1', type: 'openApp', position: { x: 300, y: 150 }, data: { label: '打开浏览器', nodeType: 'openApp', params: { app_path: '/Applications/Google Chrome.app' } } },
      { id: 'wait-1', type: 'wait', position: { x: 300, y: 270 }, data: { label: '等待加载', nodeType: 'wait', params: { seconds: 3 } } },
      { id: 'typeText-1', type: 'typeText', position: { x: 300, y: 380 }, data: { label: '输入网址', nodeType: 'typeText', params: { text: 'https://example.com' } } },
      { id: 'loop-1', type: 'loop', position: { x: 300, y: 500 }, data: { label: '采集数据', nodeType: 'loop', params: { count: 5 } } },
      { id: 'screenshot-1', type: 'screenshot', position: { x: 200, y: 620 }, data: { label: '保存截图', nodeType: 'screenshot', params: {} } },
      { id: 'scroll-1', type: 'scroll', position: { x: 200, y: 740 }, data: { label: '翻页滚动', nodeType: 'scroll', params: { clicks: 3 } } },
      { id: 'end-1', type: 'end', position: { x: 450, y: 620 }, data: { label: '结束' } },
    ],
    edges: [
      { id: 'e-s-o', source: 'start-1', target: 'openApp-1', type: 'smoothstep', animated: true },
      { id: 'e-o-w', source: 'openApp-1', target: 'wait-1', type: 'smoothstep', animated: true },
      { id: 'e-w-t', source: 'wait-1', target: 'typeText-1', type: 'smoothstep', animated: true },
      { id: 'e-t-l', source: 'typeText-1', target: 'loop-1', type: 'smoothstep', animated: true },
      { id: 'e-l-s', source: 'loop-1', sourceHandle: 'loop', target: 'screenshot-1', type: 'labeled', animated: true },
      { id: 'e-s-sc', source: 'screenshot-1', target: 'scroll-1', type: 'smoothstep', animated: true },
      { id: 'e-sc-l', source: 'scroll-1', target: 'loop-1', type: 'smoothstep', animated: true },
      { id: 'e-l-e', source: 'loop-1', sourceHandle: 'done', target: 'end-1', type: 'labeled', animated: true },
    ],
  },
  {
    name: '登录自动化',
    description: '打开应用 → 等待 → 输入账号 → 输入密码 → 点击登录 → 验证成功',
    icon: <LoginIcon />,
    nodes: [
      { id: 'start-1', type: 'start', position: { x: 300, y: 50 }, data: { label: '开始' } },
      { id: 'openApp-1', type: 'openApp', position: { x: 300, y: 150 }, data: { label: '打开应用', nodeType: 'openApp', params: { app_path: '' } } },
      { id: 'wait-1', type: 'wait', position: { x: 300, y: 270 }, data: { label: '等待加载', nodeType: 'wait', params: { seconds: 2 } } },
      { id: 'typeText-1', type: 'typeText', position: { x: 300, y: 380 }, data: { label: '输入账号', nodeType: 'typeText', params: { text: '' } } },
      { id: 'typeText-2', type: 'typeText', position: { x: 300, y: 490 }, data: { label: '输入密码', nodeType: 'typeText', params: { text: '' } } },
      { id: 'click-1', type: 'click', position: { x: 300, y: 600 }, data: { label: '点击登录', nodeType: 'click', params: {} } },
      { id: 'condition-1', type: 'condition', position: { x: 300, y: 720 }, data: { label: '登录成功?', nodeType: 'condition', params: { condition: 'login_success == true' } } },
      { id: 'end-1', type: 'end', position: { x: 200, y: 850 }, data: { label: '结束' } },
      { id: 'wait-2', type: 'wait', position: { x: 450, y: 850 }, data: { label: '重试等待', nodeType: 'wait', params: { seconds: 3 } } },
    ],
    edges: [
      { id: 'e-1', source: 'start-1', target: 'openApp-1', type: 'smoothstep', animated: true },
      { id: 'e-2', source: 'openApp-1', target: 'wait-1', type: 'smoothstep', animated: true },
      { id: 'e-3', source: 'wait-1', target: 'typeText-1', type: 'smoothstep', animated: true },
      { id: 'e-4', source: 'typeText-1', target: 'typeText-2', type: 'smoothstep', animated: true },
      { id: 'e-5', source: 'typeText-2', target: 'click-1', type: 'smoothstep', animated: true },
      { id: 'e-6', source: 'click-1', target: 'condition-1', type: 'smoothstep', animated: true },
      { id: 'e-7', source: 'condition-1', sourceHandle: 'true', target: 'end-1', type: 'labeled', animated: true },
      { id: 'e-8', source: 'condition-1', sourceHandle: 'false', target: 'wait-2', type: 'labeled', animated: true },
      { id: 'e-9', source: 'wait-2', target: 'click-1', type: 'smoothstep', animated: true },
    ],
  },
  {
    name: '批量数据处理',
    description: '循环遍历数据 → 点击元素 → 输入数据 → 截图记录 → 下一条',
    icon: <DataIcon />,
    nodes: [
      { id: 'start-1', type: 'start', position: { x: 300, y: 50 }, data: { label: '开始' } },
      { id: 'loop-1', type: 'loop', position: { x: 300, y: 170 }, data: { label: '遍历数据', nodeType: 'loop', params: { count: 20 } } },
      { id: 'click-1', type: 'click', position: { x: 200, y: 300 }, data: { label: '点击输入框', nodeType: 'click', params: {} } },
      { id: 'typeText-1', type: 'typeText', position: { x: 200, y: 420 }, data: { label: '填入数据', nodeType: 'typeText', params: { text: '' } } },
      { id: 'click-2', type: 'click', position: { x: 200, y: 540 }, data: { label: '点击确认', nodeType: 'click', params: {} } },
      { id: 'screenshot-1', type: 'screenshot', position: { x: 200, y: 660 }, data: { label: '截图记录', nodeType: 'screenshot', params: {} } },
      { id: 'end-1', type: 'end', position: { x: 450, y: 300 }, data: { label: '结束' } },
    ],
    edges: [
      { id: 'e-1', source: 'start-1', target: 'loop-1', type: 'smoothstep', animated: true },
      { id: 'e-2', source: 'loop-1', sourceHandle: 'loop', target: 'click-1', type: 'labeled', animated: true },
      { id: 'e-3', source: 'click-1', target: 'typeText-1', type: 'smoothstep', animated: true },
      { id: 'e-4', source: 'typeText-1', target: 'click-2', type: 'smoothstep', animated: true },
      { id: 'e-5', source: 'click-2', target: 'screenshot-1', type: 'smoothstep', animated: true },
      { id: 'e-6', source: 'screenshot-1', target: 'loop-1', type: 'smoothstep', animated: true },
      { id: 'e-7', source: 'loop-1', sourceHandle: 'done', target: 'end-1', type: 'labeled', animated: true },
    ],
  },
  {
    name: '桌面应用自动化',
    description: '图像识别定位应用 → 打开应用 → 识别按钮/输入框 → 单击/双击/输入 → 错误重试',
    icon: <DesktopIcon />,
    nodes: [
      { id: 'start-1', type: 'start', position: { x: 300, y: 50 }, data: { label: '开始' } },
      { id: 'imageClick-1', type: 'imageClick', position: { x: 300, y: 170 }, data: { label: '识别并打开应用', nodeType: 'imageClick', params: { element_name: '桌面应用图标', threshold: 0.85, timeout_seconds: 15, on_error: 'retry', retry_count: 3, retry_interval: 2 } } },
      { id: 'wait-1', type: 'wait', position: { x: 300, y: 310 }, data: { label: '等待应用启动', nodeType: 'wait', params: { seconds: 3 } } },
      { id: 'imageWait-1', type: 'imageWait', position: { x: 300, y: 430 }, data: { label: '等待应用界面', nodeType: 'imageWait', params: { element_name: '应用主界面', threshold: 0.8, timeout: 30, timeout_seconds: 30, on_error: 'retry', retry_count: 2, retry_interval: 5 } } },
      { id: 'imageDoubleClick-1', type: 'imageDoubleClick', position: { x: 300, y: 570 }, data: { label: '双击目标按钮', nodeType: 'imageDoubleClick', params: { element_name: '目标按钮', threshold: 0.8, timeout_seconds: 10, on_error: 'retry', retry_count: 3, retry_interval: 2 } } },
      { id: 'imageInput-1', type: 'imageInput', position: { x: 300, y: 710 }, data: { label: '定位输入框并输入', nodeType: 'imageInput', params: { element_name: '搜索输入框', text: '查询内容', before_input: 'tripleClick', threshold: 0.8, timeout_seconds: 10, on_error: 'retry', retry_count: 3, retry_interval: 2 } } },
      { id: 'hotkey-1', type: 'hotkey', position: { x: 300, y: 850 }, data: { label: '回车确认', nodeType: 'hotkey', params: { keys: ['enter'], timeout_seconds: 5, on_error: 'continue' } } },
      { id: 'wait-2', type: 'wait', position: { x: 300, y: 960 }, data: { label: '等待结果', nodeType: 'wait', params: { seconds: 2 } } },
      { id: 'screenshot-1', type: 'screenshot', position: { x: 300, y: 1070 }, data: { label: '保存结果截图', nodeType: 'screenshot', params: { timeout_seconds: 10, on_error: 'continue' } } },
      { id: 'end-1', type: 'end', position: { x: 300, y: 1190 }, data: { label: '结束' } },
    ],
    edges: [
      { id: 'e-1', source: 'start-1', target: 'imageClick-1', type: 'smoothstep', animated: true },
      { id: 'e-2', source: 'imageClick-1', target: 'wait-1', type: 'smoothstep', animated: true },
      { id: 'e-3', source: 'wait-1', target: 'imageWait-1', type: 'smoothstep', animated: true },
      { id: 'e-4', source: 'imageWait-1', target: 'imageDoubleClick-1', type: 'smoothstep', animated: true },
      { id: 'e-5', source: 'imageDoubleClick-1', target: 'imageInput-1', type: 'smoothstep', animated: true },
      { id: 'e-6', source: 'imageInput-1', target: 'hotkey-1', type: 'smoothstep', animated: true },
      { id: 'e-7', source: 'hotkey-1', target: 'wait-2', type: 'smoothstep', animated: true },
      { id: 'e-8', source: 'wait-2', target: 'screenshot-1', type: 'smoothstep', animated: true },
      { id: 'e-9', source: 'screenshot-1', target: 'end-1', type: 'smoothstep', animated: true },
    ],
  },
];

// ============ Property Panel ============

function PropertyPanel({
  node,
  onUpdate,
  onClose,
  onDelete,
  onDuplicate,
  onOpenImageBrowser,
  installedApps,
}: {
  node: Node | null;
  onUpdate: (id: string, data: any) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
  onDuplicate: (node: Node) => void;
  onOpenImageBrowser: () => void;
  installedApps: InstalledApp[];
}) {
  if (!node) return null;

  const data = node.data as CustomNodeData;
  const nodeType = node.type || '';

  const handleParamChange = (key: string, value: any) => {
    const newParams = { ...(data.params || {}), [key]: value };
    onUpdate(node.id, { ...data, params: newParams });
  };

  const handleLabelChange = (label: string) => {
    onUpdate(node.id, { ...data, label });
  };

  const renderParamFields = () => {
    switch (nodeType) {
      case 'click':
      case 'doubleClick':
      case 'rightClick':
        return (
          <>
            <TextField
              label="X 坐标"
              type="number"
              size="small"
              fullWidth
              value={data.params?.x ?? ''}
              onChange={(e) => handleParamChange('x', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="Y 坐标"
              type="number"
              size="small"
              fullWidth
              value={data.params?.y ?? ''}
              onChange={(e) => handleParamChange('y', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
            <Alert severity="info" sx={{ mb: 1.5, fontSize: 12, '& .MuiAlert-message': { py: 0 } }}>
              <strong>坐标注意</strong>：绝对坐标在显示器关闭/分辨率改变时可能偏移。
              建议使用「图像识别点击」节点替代，以确保定位一致性。
            </Alert>
          </>
        );
      case 'typeText':
        return (
          <TextField
            label="输入文本"
            size="small"
            fullWidth
            multiline
            rows={3}
            value={data.params?.text ?? ''}
            onChange={(e) => handleParamChange('text', e.target.value)}
            sx={{ mb: 1.5 }}
          />
        );
      case 'hotkey':
        return (
          <TextField
            label="快捷键 (逗号分隔，如 ctrl,c)"
            size="small"
            fullWidth
            value={(data.params?.keys || []).join(',')}
            onChange={(e) => handleParamChange('keys', e.target.value.split(',').map((s: string) => s.trim()))}
            sx={{ mb: 1.5 }}
          />
        );
      case 'wait':
        return (
          <TextField
            label="等待时间 (秒)"
            type="number"
            size="small"
            fullWidth
            value={data.params?.seconds ?? 1}
            onChange={(e) => handleParamChange('seconds', parseFloat(e.target.value) || 1)}
            sx={{ mb: 1.5 }}
          />
        );
      case 'openApp':
        return (
          <>
            {installedApps.length > 0 && (
              <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                <InputLabel>从列表选择应用</InputLabel>
                <Select
                  value={data.params?.app_path ?? ''}
                  label="从列表选择应用"
                  onChange={(e) => {
                    handleParamChange('app_path', e.target.value);
                    const app = installedApps.find((a) => a.path === e.target.value);
                    if (app) handleLabelChange(`打开 ${app.name}`);
                  }}
                >
                  {installedApps.map((app) => (
                    <MenuItem key={app.path} value={app.path}>
                      {app.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            <TextField
              label="应用路径（手动输入）"
              size="small"
              fullWidth
              value={data.params?.app_path ?? ''}
              onChange={(e) => handleParamChange('app_path', e.target.value)}
              placeholder="/Applications/Safari.app"
              sx={{ mb: 1.5 }}
            />
          </>
        );
      case 'mouseMove':
        return (
          <>
            <TextField
              label="X 坐标"
              type="number"
              size="small"
              fullWidth
              value={data.params?.x ?? ''}
              onChange={(e) => handleParamChange('x', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="Y 坐标"
              type="number"
              size="small"
              fullWidth
              value={data.params?.y ?? ''}
              onChange={(e) => handleParamChange('y', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="移动时长 (秒)"
              type="number"
              size="small"
              fullWidth
              value={data.params?.duration ?? 0.3}
              onChange={(e) => handleParamChange('duration', parseFloat(e.target.value) || 0.3)}
              sx={{ mb: 1.5 }}
            />
            <Alert severity="info" sx={{ mb: 1.5, fontSize: 12, '& .MuiAlert-message': { py: 0 } }}>
              <strong>坐标注意</strong>：绝对坐标在显示器关闭/分辨率改变时可能偏移。
              建议使用「图像识别」节点替代。
            </Alert>
          </>
        );
      case 'scroll':
        return (
          <TextField
            label="滚动量 (正数向上，负数向下)"
            type="number"
            size="small"
            fullWidth
            value={data.params?.clicks ?? 3}
            onChange={(e) => handleParamChange('clicks', parseInt(e.target.value) || 0)}
            sx={{ mb: 1.5 }}
          />
        );
      case 'imageClick':
      case 'imageDoubleClick':
      case 'imageWait':
        return (
          <>
            <TextField
              label="模板图片路径"
              size="small"
              fullWidth
              value={data.params?.template_path ?? ''}
              onChange={(e) => handleParamChange('template_path', e.target.value)}
              sx={{ mb: 1.5 }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="从元素库选择图片">
                      <IconButton size="small" onClick={() => onOpenImageBrowser()}>
                        <ImageIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              }}
            />
            {data.params?.element_name && (
              <Chip
                label={data.params.element_name}
                size="small"
                color="primary"
                variant="outlined"
                sx={{ mb: 1.5 }}
                onDelete={() => {
                  handleParamChange('element_name', '');
                  handleParamChange('element_id', '');
                  handleParamChange('image_data', '');
                }}
              />
            )}
            {/* 缩略图预览 */}
            {data.params?.image_data && (
              <Box
                sx={{
                  mb: 1.5, p: 1, bgcolor: 'action.hover', borderRadius: 1,
                  border: '1px solid', borderColor: 'divider', textAlign: 'center',
                }}
              >
                <Box
                  component="img"
                  src={`data:image/png;base64,${data.params.image_data}`}
                  alt={data.params?.element_name || '模板图片'}
                  sx={{
                    maxWidth: '100%', maxHeight: 120, objectFit: 'contain',
                    borderRadius: 0.5,
                  }}
                />
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  {data.params?.element_name || '已选择图片'}
                </Typography>
              </Box>
            )}
            <TextField
              label="匹配阈值 (0-1)"
              type="number"
              size="small"
              fullWidth
              value={data.params?.threshold ?? 0.8}
              onChange={(e) => handleParamChange('threshold', parseFloat(e.target.value) || 0.8)}
              inputProps={{ step: 0.05, min: 0, max: 1 }}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="点击偏移 X"
              type="number"
              size="small"
              fullWidth
              value={data.params?.offset_x ?? 0}
              onChange={(e) => handleParamChange('offset_x', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="点击偏移 Y"
              type="number"
              size="small"
              fullWidth
              value={data.params?.offset_y ?? 0}
              onChange={(e) => handleParamChange('offset_y', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
            {nodeType === 'imageWait' && (
              <TextField
                label="等待超时 (秒)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.timeout ?? 30}
                onChange={(e) => handleParamChange('timeout', parseInt(e.target.value) || 30)}
                sx={{ mb: 1.5 }}
              />
            )}
          </>
        );
      case 'imageInput':
        return (
          <>
            <TextField
              label="定位图片路径"
              size="small"
              fullWidth
              value={data.params?.template_path ?? ''}
              onChange={(e) => handleParamChange('template_path', e.target.value)}
              sx={{ mb: 1.5 }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="从元素库选择图片">
                      <IconButton size="small" onClick={() => onOpenImageBrowser()}>
                        <ImageIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              }}
            />
            {data.params?.element_name && (
              <Chip
                label={data.params.element_name}
                size="small"
                color="primary"
                variant="outlined"
                sx={{ mb: 1.5 }}
                onDelete={() => {
                  handleParamChange('element_name', '');
                  handleParamChange('element_id', '');
                  handleParamChange('image_data', '');
                }}
              />
            )}
            {/* 缩略图预览 */}
            {data.params?.image_data && (
              <Box
                sx={{
                  mb: 1.5, p: 1, bgcolor: 'action.hover', borderRadius: 1,
                  border: '1px solid', borderColor: 'divider', textAlign: 'center',
                }}
              >
                <Box
                  component="img"
                  src={`data:image/png;base64,${data.params.image_data}`}
                  alt={data.params?.element_name || '定位图片'}
                  sx={{
                    maxWidth: '100%', maxHeight: 120, objectFit: 'contain',
                    borderRadius: 0.5,
                  }}
                />
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  {data.params?.element_name || '已选择图片'}
                </Typography>
              </Box>
            )}
            <TextField
              label="匹配阈值 (0-1)"
              type="number"
              size="small"
              fullWidth
              value={data.params?.threshold ?? 0.8}
              onChange={(e) => handleParamChange('threshold', parseFloat(e.target.value) || 0.8)}
              inputProps={{ step: 0.05, min: 0, max: 1 }}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="输入文本"
              size="small"
              fullWidth
              multiline
              rows={2}
              value={data.params?.text ?? ''}
              onChange={(e) => handleParamChange('text', e.target.value)}
              sx={{ mb: 1.5 }}
            />
            <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
              <InputLabel>输入前操作</InputLabel>
              <Select
                value={data.params?.before_input ?? 'click'}
                label="输入前操作"
                onChange={(e) => handleParamChange('before_input', e.target.value)}
              >
                <MenuItem value="click">单击定位</MenuItem>
                <MenuItem value="doubleClick">双击选中</MenuItem>
                <MenuItem value="tripleClick">三击全选</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="点击偏移 X"
              type="number"
              size="small"
              fullWidth
              value={data.params?.offset_x ?? 0}
              onChange={(e) => handleParamChange('offset_x', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="点击偏移 Y"
              type="number"
              size="small"
              fullWidth
              value={data.params?.offset_y ?? 0}
              onChange={(e) => handleParamChange('offset_y', parseInt(e.target.value) || 0)}
              sx={{ mb: 1.5 }}
            />
          </>
        );
      case 'condition':
        return (
          <TextField
            label="条件表达式"
            size="small"
            fullWidth
            value={data.params?.condition ?? ''}
            onChange={(e) => handleParamChange('condition', e.target.value)}
            placeholder="例: count > 5"
            helperText="可使用运行时变量"
            sx={{ mb: 1.5 }}
          />
        );
      case 'loop':
        return (
          <>
            <TextField
              label="循环次数"
              type="number"
              size="small"
              fullWidth
              value={data.params?.count ?? 3}
              onChange={(e) => handleParamChange('count', parseInt(e.target.value) || 1)}
              sx={{ mb: 1.5 }}
            />
            <TextField
              label="计数变量名"
              size="small"
              fullWidth
              value={data.params?.counterVariable ?? '_loop_counter'}
              onChange={(e) => handleParamChange('counterVariable', e.target.value)}
              sx={{ mb: 1.5 }}
            />
          </>
        );
      case 'screenshot':
        return (
          <>
            <TextField
              label="保存文件名 (可选)"
              size="small"
              fullWidth
              value={data.params?.filename ?? ''}
              onChange={(e) => handleParamChange('filename', e.target.value)}
              placeholder="自动生成时间戳文件名"
              helperText="留空则自动使用时间戳命名"
              sx={{ mb: 1.5 }}
            />
            <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
              <InputLabel>截图区域</InputLabel>
              <Select
                value={data.params?.region ?? 'fullscreen'}
                label="截图区域"
                onChange={(e) => handleParamChange('region', e.target.value)}
              >
                <MenuItem value="fullscreen">全屏</MenuItem>
                <MenuItem value="active_window">当前活动窗口</MenuItem>
                <MenuItem value="custom">自定义区域</MenuItem>
              </Select>
            </FormControl>
            {data.params?.region === 'custom' && (
              <>
                <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                  <TextField label="X" type="number" size="small" value={data.params?.region_x ?? 0} onChange={(e) => handleParamChange('region_x', parseInt(e.target.value) || 0)} />
                  <TextField label="Y" type="number" size="small" value={data.params?.region_y ?? 0} onChange={(e) => handleParamChange('region_y', parseInt(e.target.value) || 0)} />
                </Box>
                <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                  <TextField label="宽" type="number" size="small" value={data.params?.region_w ?? 800} onChange={(e) => handleParamChange('region_w', parseInt(e.target.value) || 800)} />
                  <TextField label="高" type="number" size="small" value={data.params?.region_h ?? 600} onChange={(e) => handleParamChange('region_h', parseInt(e.target.value) || 600)} />
                </Box>
              </>
            )}
          </>
        );
      case 'relativeClick':
      case 'relativeDoubleClick':
      case 'relativeRightClick':
        return (
          <>
            <TextField
              label="目标窗口标题（模糊匹配）"
              size="small"
              fullWidth
              value={data.params?.window_title ?? ''}
              onChange={(e) => handleParamChange('window_title', e.target.value)}
              placeholder="例: Chrome、微信、计算器"
              helperText="填写目标应用的窗口标题关键词"
              sx={{ mb: 1.5 }}
            />
            <Alert severity="info" sx={{ mb: 1.5, fontSize: 12, '& .MuiAlert-message': { py: 0 } }}>
              <strong>相对坐标</strong>：以目标窗口左上角为原点 (0,0)，右下角为 (1,1)。
              例如窗口正中间 = (0.5, 0.5)。
            </Alert>
            <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
              <TextField
                label="相对 X (0~1)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.rel_x ?? 0.5}
                onChange={(e) => handleParamChange('rel_x', parseFloat(e.target.value) || 0)}
                inputProps={{ step: 0.01, min: 0, max: 1 }}
              />
              <TextField
                label="相对 Y (0~1)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.rel_y ?? 0.5}
                onChange={(e) => handleParamChange('rel_y', parseFloat(e.target.value) || 0)}
                inputProps={{ step: 0.01, min: 0, max: 1 }}
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
              <TextField
                label="偏移 X (像素)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.offset_x ?? 0}
                onChange={(e) => handleParamChange('offset_x', parseInt(e.target.value) || 0)}
              />
              <TextField
                label="偏移 Y (像素)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.offset_y ?? 0}
                onChange={(e) => handleParamChange('offset_y', parseInt(e.target.value) || 0)}
              />
            </Box>
          </>
        );
      case 'relativeInput':
        return (
          <>
            <TextField
              label="目标窗口标题（模糊匹配）"
              size="small"
              fullWidth
              value={data.params?.window_title ?? ''}
              onChange={(e) => handleParamChange('window_title', e.target.value)}
              placeholder="例: Chrome、微信、计算器"
              helperText="填写目标应用的窗口标题关键词"
              sx={{ mb: 1.5 }}
            />
            <Alert severity="info" sx={{ mb: 1.5, fontSize: 12, '& .MuiAlert-message': { py: 0 } }}>
              <strong>相对坐标</strong>：以目标窗口左上角为原点 (0,0)，右下角为 (1,1)。
              先点击指定位置，然后输入文本。
            </Alert>
            <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
              <TextField
                label="相对 X (0~1)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.rel_x ?? 0.5}
                onChange={(e) => handleParamChange('rel_x', parseFloat(e.target.value) || 0)}
                inputProps={{ step: 0.01, min: 0, max: 1 }}
              />
              <TextField
                label="相对 Y (0~1)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.rel_y ?? 0.5}
                onChange={(e) => handleParamChange('rel_y', parseFloat(e.target.value) || 0)}
                inputProps={{ step: 0.01, min: 0, max: 1 }}
              />
            </Box>
            <TextField
              label="输入文本"
              size="small"
              fullWidth
              multiline
              rows={2}
              value={data.params?.text ?? ''}
              onChange={(e) => handleParamChange('text', e.target.value)}
              sx={{ mb: 1.5 }}
            />
            <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
              <TextField
                label="偏移 X (像素)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.offset_x ?? 0}
                onChange={(e) => handleParamChange('offset_x', parseInt(e.target.value) || 0)}
              />
              <TextField
                label="偏移 Y (像素)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.offset_y ?? 0}
                onChange={(e) => handleParamChange('offset_y', parseInt(e.target.value) || 0)}
              />
            </Box>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <Paper
      sx={{
        p: 2.5,
        width: 300,
        maxHeight: 'calc(100vh - 160px)',
        overflow: 'auto',
      }}
      elevation={3}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" fontWeight={600}>
          节点属性
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Tooltip title="复制节点">
            <IconButton size="small" onClick={() => onDuplicate(node)}>
              <CopyIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="删除节点">
            <IconButton size="small" color="error" onClick={() => onDelete(node.id)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
      <Divider sx={{ mb: 2 }} />

      <TextField
        label="节点名称"
        size="small"
        fullWidth
        value={data.label || ''}
        onChange={(e) => handleLabelChange(e.target.value)}
        sx={{ mb: 1.5 }}
      />

      <TextField
        label="节点 ID"
        size="small"
        fullWidth
        value={node.id}
        InputProps={{ readOnly: true }}
        sx={{ mb: 2, '& .MuiInputBase-input': { fontFamily: 'monospace', color: 'text.secondary' } }}
      />

      <Chip label={nodeType} size="small" sx={{ mb: 2 }} />

      <Divider sx={{ mb: 2 }} />

      <Typography variant="body2" fontWeight={600} sx={{ mb: 1.5 }}>
        参数配置
      </Typography>

      {renderParamFields()}

      {nodeType !== 'condition' && nodeType !== 'loop' && (
        <>
          <Divider sx={{ my: 2 }} />
          <Typography variant="body2" fontWeight={600} sx={{ mb: 1.5 }}>
            超时与错误处理
          </Typography>

          <TextField
            label="超时时间 (秒, 0=不限)"
            type="number"
            size="small"
            fullWidth
            value={data.params?.timeout_seconds ?? 30}
            onChange={(e) => handleParamChange('timeout_seconds', parseInt(e.target.value) || 0)}
            inputProps={{ min: 0, step: 5 }}
            sx={{ mb: 1.5 }}
          />

          <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
            <InputLabel>出错处理</InputLabel>
            <Select
              value={data.params?.on_error ?? 'stop'}
              label="出错处理"
              onChange={(e) => handleParamChange('on_error', e.target.value)}
            >
              <MenuItem value="stop">停止执行</MenuItem>
              <MenuItem value="continue">跳过继续</MenuItem>
              <MenuItem value="retry">重试</MenuItem>
            </Select>
          </FormControl>

          {data.params?.on_error === 'retry' && (
            <>
              <TextField
                label="重试次数"
                type="number"
                size="small"
                fullWidth
                value={data.params?.retry_count ?? 3}
                onChange={(e) => handleParamChange('retry_count', parseInt(e.target.value) || 1)}
                inputProps={{ min: 1, max: 10 }}
                sx={{ mb: 1.5 }}
              />
              <TextField
                label="重试间隔 (秒)"
                type="number"
                size="small"
                fullWidth
                value={data.params?.retry_interval ?? 2}
                onChange={(e) => handleParamChange('retry_interval', parseFloat(e.target.value) || 1)}
                inputProps={{ min: 0.5, step: 0.5 }}
                sx={{ mb: 1.5 }}
              />
            </>
          )}
        </>
      )}
    </Paper>
  );
}

// ============ Main Editor ============

export default function WorkflowEditor() {
  return (
    <ReactFlowProvider>
      <WorkflowEditorInner />
    </ReactFlowProvider>
  );
}

function WorkflowEditorInner() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reactFlowInstance = useReactFlow();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const edgeColor = isDark ? '#555' : '#94a3b8';
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [workflowName, setWorkflowName] = useState('新流程');
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'info' });
  const [saving, setSaving] = useState(false);
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [nodeSearchQuery, setNodeSearchQuery] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [imageBrowserOpen, setImageBrowserOpen] = useState(false);
  const [screenshotsOpen, setScreenshotsOpen] = useState(false);
  const [paletteWidth, setPaletteWidth] = useState(200);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // ========= AI 助手 =========
  const { panelOpen: aiPanelOpen, togglePanel: toggleAIPanel } = useAIStore();

  // 获取画布数据供 AI 读取
  const getCanvasData = useCallback(() => {
    return {
      nodes: nodes.map((n) => ({ id: n.id, type: n.type, position: n.position, data: n.data })),
      edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle, type: e.type })),
    };
  }, [nodes, edges]);

  // AI 应用画布更新
  const handleAICanvasUpdate = useCallback((update: CanvasUpdate) => {
    if (!update?.data) return;
    const { action, data } = update;
    if (action === 'replace') {
      setNodes(data.nodes as Node[]);
      setEdges(data.edges as Edge[]);
      setSnackbar({ open: true, message: 'AI 已更新画布内容', severity: 'success' });
    } else if (action === 'merge' || action === 'add_nodes') {
      setNodes((prev) => [...prev, ...(data.nodes as Node[])]);
      setEdges((prev) => [...prev, ...(data.edges as Edge[])]);
      setSnackbar({ open: true, message: 'AI 已添加新节点到画布', severity: 'success' });
    }
  }, [setNodes, setEdges]);

  // ========= Undo / Redo =========
  const historyRef = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const historyIndexRef = useRef(-1);
  const isUndoRedoRef = useRef(false);

  const pushHistory = useCallback((n: Node[], e: Edge[]) => {
    if (isUndoRedoRef.current) return;
    const newHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
    newHistory.push({ nodes: JSON.parse(JSON.stringify(n)), edges: JSON.parse(JSON.stringify(e)) });
    if (newHistory.length > 50) newHistory.shift(); // 限制历史记录上限
    historyRef.current = newHistory;
    historyIndexRef.current = newHistory.length - 1;
  }, []);

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    isUndoRedoRef.current = true;
    historyIndexRef.current -= 1;
    const state = historyRef.current[historyIndexRef.current];
    setNodes(state.nodes);
    setEdges(state.edges);
    setSnackbar({ open: true, message: '已撤销', severity: 'info' });
    setTimeout(() => { isUndoRedoRef.current = false; }, 100);
  }, [setNodes, setEdges]);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    isUndoRedoRef.current = true;
    historyIndexRef.current += 1;
    const state = historyRef.current[historyIndexRef.current];
    setNodes(state.nodes);
    setEdges(state.edges);
    setSnackbar({ open: true, message: '已重做', severity: 'info' });
    setTimeout(() => { isUndoRedoRef.current = false; }, 100);
  }, [setNodes, setEdges]);

  // Track changes for history + auto-save dirty
  const prevNodesRef = useRef<string>('');
  const prevEdgesRef = useRef<string>('');
  useEffect(() => {
    const nodesStr = JSON.stringify(nodes);
    const edgesStr = JSON.stringify(edges);
    if (nodesStr !== prevNodesRef.current || edgesStr !== prevEdgesRef.current) {
      if (prevNodesRef.current !== '') {
        pushHistory(nodes, edges);
        setIsDirty(true);
      }
      prevNodesRef.current = nodesStr;
      prevEdgesRef.current = edgesStr;
    }
  }, [nodes, edges, pushHistory]);

  // ========= Auto-Save (30秒间隔) =========
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (!id || !isDirty) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        await workflowApi.update(id, {
          name: workflowName,
          nodes_data: nodes,
          edges_data: edges,
          status: 'draft',
        });
        setLastSavedAt(new Date().toLocaleTimeString());
        setIsDirty(false);
      } catch {
        // 静默失败，不打断用户
      }
    }, 30000);
    return () => { if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current); };
  }, [nodes, edges, workflowName, id, isDirty]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S / Cmd+S → Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      // Ctrl+Z / Cmd+Z → Undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      // Ctrl+Shift+Z / Cmd+Shift+Z → Redo
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') {
        e.preventDefault();
        redo();
      }
      // Ctrl+Y / Cmd+Y → Redo (alternate)
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }
      // Delete / Backspace → Delete selected node or edge
      if ((e.key === 'Delete' || e.key === 'Backspace')) {
        // Don't delete if editing a text field
        const tag = (e.target as HTMLElement).tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (selectedNode && selectedNode.type !== 'start' && selectedNode.type !== 'end') {
          handleDeleteNode(selectedNode.id);
        }
        if (selectedEdgeId) {
          setEdges((eds) => eds.filter((e) => e.id !== selectedEdgeId));
          setSelectedEdgeId(null);
        }
      }
      // ? → 快捷键帮助
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setShortcutHelpOpen(true);
      }
      // M → 切换小地图
      if (e.key === 'm' && !e.ctrlKey && !e.metaKey) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        setShowMiniMap((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNode, selectedEdgeId, undo, redo]);

  useEffect(() => {
    if (id) {
      loadWorkflow(id);
    } else {
      // New workflow - set default nodes
      setNodes([
        {
          id: 'start-1',
          type: 'start',
          position: { x: 300, y: 50 },
          data: { label: '开始' },
        },
        {
          id: 'end-1',
          type: 'end',
          position: { x: 300, y: 400 },
          data: { label: '结束' },
        },
      ]);
    }
  }, [id]);

  const loadWorkflow = async (wfId: string) => {
    try {
      const res = await workflowApi.get(wfId);
      setWorkflowName(res.data.name);
      setNodes(res.data.nodes_data || []);
      setEdges(res.data.edges_data || []);
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: '加载流程失败', severity: 'error' });
    }
  };

  // 加载已安装应用列表（用于 openApp 节点选择器）
  useEffect(() => {
    systemApi.listApplications()
      .then((res) => setInstalledApps(res.data.applications || []))
      .catch(() => { /* 静默失败 */ });
  }, []);

  const onConnect = useCallback(
    (params: Connection) => {
      const hasLabel = params.sourceHandle === 'true' || params.sourceHandle === 'false'
        || params.sourceHandle === 'loop' || params.sourceHandle === 'done';
      const newEdge: Edge = {
        ...params,
        id: `e-${params.source}-${params.target}-${Date.now()}`,
        type: hasLabel ? 'labeled' : 'smoothstep',
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed },
        style: { strokeWidth: 2, stroke: edgeColor },
      } as Edge;
      setEdges((eds) => addEdge(newEdge, eds));
    },
    [setEdges]
  );

  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedNode(node);
    setSelectedEdgeId(null);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setContextMenu(null);
    setSelectedEdgeId(null);
  }, []);

  const onNodeContextMenu = useCallback((event: React.MouseEvent, node: Node) => {
    event.preventDefault();
    if (node.type === 'start' || node.type === 'end') return;
    setContextMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
    setSelectedNode(node);
  }, []);

  // 选中连线，支持 Delete/Backspace 删除
  const onEdgeClick = useCallback((_: React.MouseEvent, edge: Edge) => {
    setSelectedEdgeId(edge.id);
    setSelectedNode(null);
  }, []);

  const handleNodeDataUpdate = (nodeId: string, newData: any) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === nodeId ? { ...n, data: newData } : n))
    );
    setSelectedNode((prev) => (prev && prev.id === nodeId ? { ...prev, data: newData } : prev));
  };

  const handleDeleteNode = (nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setSelectedNode(null);
    setSnackbar({ open: true, message: '已删除节点', severity: 'success' });
  };

  const handleDuplicateNode = (node: Node) => {
    const newNode: Node = {
      ...node,
      id: `${node.type}-${Date.now()}`,
      position: {
        x: node.position.x + 40,
        y: node.position.y + 40,
      },
      data: { ...node.data },
      selected: false,
    };
    setNodes((nds) => [...nds, newNode]);
    setSnackbar({ open: true, message: '已复制节点', severity: 'success' });
  };

  const addNode = (type: string, label: string) => {
    setNodes((nds) => {
      const newId = generateUniqueNodeId(type, nds);
      const newNode: Node = {
        id: newId,
        type,
        position: {
          x: 250 + Math.random() * 100,
          y: 150 + Math.random() * 200,
        },
        data: {
          label,
          nodeType: type,
          params: {},
        },
      };
      return [...nds, newNode];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data = {
        name: workflowName,
        nodes_data: nodes,
        edges_data: edges,
        status: 'draft',
      };

      if (id) {
        await workflowApi.update(id, data);
      } else {
        const res = await workflowApi.create(data);
        navigate(`/workflows/${res.data.id}/edit`, { replace: true });
      }
      setSnackbar({ open: true, message: '保存成功', severity: 'success' });
      setLastSavedAt(new Date().toLocaleTimeString());
      setIsDirty(false);
    } catch (err) {
      setSnackbar({ open: true, message: '保存失败', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleRun = async () => {
    if (!id) {
      setSnackbar({ open: true, message: '请先保存流程', severity: 'error' });
      return;
    }

    // 流程验证
    const warnings: string[] = [];
    const startNodes = nodes.filter((n) => n.type === 'start');
    const endNodes = nodes.filter((n) => n.type === 'end');
    if (startNodes.length === 0) warnings.push('缺少开始节点');
    if (endNodes.length === 0) warnings.push('缺少结束节点');

    // 检查孤立节点（没有任何边连接的非开始/结束节点）
    const connectedNodeIds = new Set<string>();
    edges.forEach((e) => {
      connectedNodeIds.add(e.source);
      connectedNodeIds.add(e.target);
    });
    const orphanNodes = nodes.filter(
      (n) => n.type !== 'start' && n.type !== 'end' && !connectedNodeIds.has(n.id)
    );
    if (orphanNodes.length > 0) {
      warnings.push(`${orphanNodes.length} 个节点未连接: ${orphanNodes.map((n) => n.data.label || n.id).join(', ')}`);
    }

    // 检查必填参数
    nodes.forEach((n) => {
      if (n.type === 'typeText' && !n.data.params?.text) {
        warnings.push(`"${n.data.label}" 缺少输入文本`);
      }
      if (n.type === 'condition' && !n.data.params?.condition) {
        warnings.push(`"${n.data.label}" 缺少条件表达式`);
      }
      if (n.type === 'openApp' && !n.data.params?.app_path) {
        warnings.push(`"${n.data.label}" 缺少应用路径`);
      }
    });

    if (warnings.length > 0) {
      setValidationWarnings(warnings);
      setRunDialogOpen(true);
    } else {
      setValidationWarnings([]);
      setRunDialogOpen(true);
    }

    if (agents.length === 0) {
      try {
        const res = await agentApi.list();
        setAgents(res.data || []);
      } catch {
        setAgents([]);
      }
    }
  };

  const confirmRun = async () => {
    setRunning(true);
    setRunDialogOpen(false);
    try {
      await instanceApi.create({
        workflow_id: id!,
        triggered_by: 'manual',
        agent_id: selectedAgentId || undefined,
      });
      setSnackbar({ open: true, message: '流程已启动运行', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: '启动失败', severity: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handleExport = async () => {
    if (!id) {
      setSnackbar({ open: true, message: '请先保存流程', severity: 'error' });
      return;
    }
    try {
      const res = await workflowApi.exportWorkflow(id);
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${workflowName || 'workflow'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setSnackbar({ open: true, message: '流程导出成功', severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: '导出失败', severity: 'error' });
    }
  };

  /** 导入 JSON 流程 */
  const handleImportJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      if (!input.files || input.files.length === 0) return;
      const file = input.files[0];
      try {
        const text = await file.text();
        const data = JSON.parse(text);

        // 支持两种格式:
        // 格式1: { nodes: [...], edges: [...], name?: ... } (直接节点/边)
        // 格式2: { workflow_data: { nodes: [...], edges: [...] }, name: ... } (导出格式)
        let importedNodes: Node[] = [];
        let importedEdges: Edge[] = [];
        let importedName: string | undefined;

        if (data.workflow_data) {
          // 导出格式
          importedNodes = data.workflow_data.nodes || [];
          importedEdges = data.workflow_data.edges || [];
          importedName = data.name;
        } else if (data.nodes) {
          // 直接格式
          importedNodes = data.nodes;
          importedEdges = data.edges || [];
          importedName = data.name;
        } else {
          throw new Error('无法识别的 JSON 格式，需要包含 nodes 数组');
        }

        // 确保节点有正确结构
        const validNodes = importedNodes.map((n: any) => ({
          id: n.id || `node-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          type: n.type || 'click',
          position: n.position || { x: 250, y: 250 },
          data: {
            label: n.data?.label || n.label || n.type || '未命名',
            nodeType: n.data?.nodeType || n.type,
            params: n.data?.params || n.params || {},
          },
        }));

        const validEdges = importedEdges.map((e: any) => ({
          id: e.id || `edge-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          source: e.source,
          target: e.target,
          type: e.type || 'smoothstep',
          animated: e.animated ?? true,
          markerEnd: { type: MarkerType.ArrowClosed },
          style: { strokeWidth: 2, stroke: edgeColor },
        }));

        setNodes(validNodes as Node[]);
        setEdges(validEdges as Edge[]);
        if (importedName) setWorkflowName(importedName);
        setIsDirty(true);
        setSnackbar({ open: true, message: `已导入 ${validNodes.length} 个节点、${validEdges.length} 个连接`, severity: 'success' });
      } catch (err: any) {
        setSnackbar({ open: true, message: `导入失败: ${err.message || '解析错误'}`, severity: 'error' });
      }
    };
    input.click();
  };

  const handleExportImage = async () => {
    const viewport = document.querySelector('.react-flow__viewport') as HTMLElement;
    if (!viewport) {
      setSnackbar({ open: true, message: '无法获取画布', severity: 'error' });
      return;
    }
    try {
      const dataUrl = await toPng(viewport, {
        backgroundColor: isDark ? '#1e1e1e' : '#ffffff',
        quality: 1.0,
        pixelRatio: 2,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${workflowName || 'workflow'}.png`;
      a.click();
      setSnackbar({ open: true, message: '已导出为图片', severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: '导出图片失败', severity: 'error' });
    }
  };

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow-type');
      const label = event.dataTransfer.getData('application/reactflow-label');
      if (!type) return;

      // 使用 screenToFlowPosition 将屏幕坐标转换为画布坐标，确保拖放位置准确
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      setNodes((nds) => {
        const newId = generateUniqueNodeId(type, nds);
        const newNode: Node = {
          id: newId,
          type,
          position,
          data: { label, nodeType: type, params: {} },
        };
        return [...nds, newNode];
      });
    },
    [setNodes, reactFlowInstance]
  );

  // Group palette items by category, with search filter
  const filteredPaletteItems = nodeSearchQuery
    ? paletteItems.filter((item) =>
        item.label.toLowerCase().includes(nodeSearchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(nodeSearchQuery.toLowerCase())
      )
    : paletteItems;
  const categories = filteredPaletteItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof paletteItems>);

  const applyTemplate = (template: typeof workflowTemplates[0]) => {
    setNodes(template.nodes.map((n) => ({ ...n, data: { ...n.data } })) as Node[]);
    setEdges(template.edges.map((e) => ({
      ...e,
      markerEnd: { type: MarkerType.ArrowClosed },
      style: { strokeWidth: 2, stroke: edgeColor },
    })) as Edge[]);
    setWorkflowName(template.name);
    setTemplateDialogOpen(false);
    setSnackbar({ open: true, message: `已应用模板: ${template.name}`, severity: 'success' });
  };

  return (
    <Box sx={{ height: 'calc(100vh - 24px)', display: 'flex', flexDirection: 'column', mx: -3, mt: -3, mb: -3 }}>
      {/* Toolbar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 2,
          py: 1,
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <IconButton onClick={() => navigate('/workflows')} size="small">
          <BackIcon />
        </IconButton>
        <TextField
          value={workflowName}
          onChange={(e) => setWorkflowName(e.target.value)}
          variant="standard"
          sx={{ minWidth: 200 }}
          InputProps={{ sx: { fontWeight: 600, fontSize: '1.1rem' } }}
        />
        <Box sx={{ flex: 1 }} />
        <Chip
          label={`${nodes.length} 节点 · ${edges.length} 连接`}
          size="small"
          variant="outlined"
        />
        {isDirty && (
          <Chip label="未保存" size="small" color="warning" variant="outlined" />
        )}
        {lastSavedAt && (
          <Typography variant="caption" color="text.secondary">
            上次保存: {lastSavedAt}
          </Typography>
        )}
        <Tooltip title="撤销 (Ctrl+Z)">
          <span>
            <IconButton onClick={undo} size="small" disabled={historyIndexRef.current <= 0}>
              <UndoIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="重做 (Ctrl+Shift+Z)">
          <span>
            <IconButton onClick={redo} size="small" disabled={historyIndexRef.current >= historyRef.current.length - 1}>
              <RedoIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Button
          variant="outlined"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
          size="small"
        >
          {saving ? '保存中...' : '保存'}
        </Button>
        <Tooltip title="导出流程 JSON">
          <IconButton onClick={handleExport} size="small">
            <ExportIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="导入 JSON 流程">
          <IconButton onClick={handleImportJSON} size="small">
            <ImportIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="导出为图片">
          <IconButton onClick={handleExportImage} size="small">
            <ImageExportIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title={showMiniMap ? '隐藏小地图 (M)' : '显示小地图 (M)'}>
          <IconButton onClick={() => setShowMiniMap((v) => !v)} size="small" color={showMiniMap ? 'primary' : 'default'}>
            <MapIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="从模板创建">
          <IconButton onClick={() => setTemplateDialogOpen(true)} size="small">
            <TemplateIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="截图管理">
          <IconButton onClick={() => setScreenshotsOpen(true)} size="small">
            <ScreenshotIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title="快捷键帮助 (?)">
          <IconButton onClick={() => setShortcutHelpOpen(true)} size="small">
            <HelpIcon />
          </IconButton>
        </Tooltip>
        <Tooltip title={aiPanelOpen ? '关闭 AI 助手' : '打开 AI 助手'}>
          <IconButton
            onClick={toggleAIPanel}
            size="small"
            color={aiPanelOpen ? 'primary' : 'default'}
            sx={{
              bgcolor: aiPanelOpen ? 'primary.main' : 'transparent',
              color: aiPanelOpen ? 'white' : 'inherit',
              '&:hover': { bgcolor: aiPanelOpen ? 'primary.dark' : 'action.hover' },
            }}
          >
            <AIIcon />
          </IconButton>
        </Tooltip>
        <Button
          variant="contained"
          startIcon={<PlayIcon />}
          onClick={handleRun}
          color="success"
          size="small"
          disabled={running}
        >
          {running ? '运行中...' : '运行'}
        </Button>
      </Box>

      {/* Editor Body */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        {/* Left Palette */}
        <Box
          sx={{
            width: paletteWidth,
            minWidth: 140,
            maxWidth: 360,
            bgcolor: 'background.paper',
            borderRight: '1px solid',
            borderColor: 'divider',
            overflow: 'auto',
            p: 1,
            flexShrink: 0,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="caption" fontWeight={600} color="text.secondary">
              拖拽添加节点
            </Typography>
          </Box>

          <TextField
            placeholder="搜索..."
            size="small"
            fullWidth
            value={nodeSearchQuery}
            onChange={(e) => setNodeSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ fontSize: 14, color: 'text.secondary', mr: 0.5 }} />,
              sx: { fontSize: 12, py: 0, height: 28 },
            }}
            sx={{ mb: 1 }}
          />

          {Object.entries(categories).map(([cat, items]) => (
            <Box key={cat} sx={{ mb: 1 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ fontSize: 11 }}>
                {cat}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.3 }}>
                {items.map((item) => (
                  <Tooltip key={item.type} title={item.label} placement="top">
                    <Box
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/reactflow-type', item.type);
                        e.dataTransfer.setData('application/reactflow-label', item.label);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                        py: 0.4,
                        px: 0.8,
                        borderRadius: 1,
                        cursor: 'grab',
                        bgcolor: 'action.hover',
                        border: '1px solid',
                        borderColor: 'divider',
                        fontSize: 11,
                        lineHeight: 1.2,
                        minWidth: 0,
                        flex: '0 0 calc(50% - 4px)',
                        '&:hover': {
                          bgcolor: 'action.selected',
                          borderColor: item.color,
                        },
                        transition: 'all 0.15s',
                      }}
                    >
                      <Box sx={{ color: item.color, display: 'flex', fontSize: 14 }}>
                        {item.icon}
                      </Box>
                      <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </Box>
                    </Box>
                  </Tooltip>
                ))}
              </Box>
            </Box>
          ))}
        </Box>

        {/* Resizable Divider */}
        <Box
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startWidth = paletteWidth;
            const onMouseMove = (ev: MouseEvent) => {
              const newWidth = Math.max(140, Math.min(360, startWidth + ev.clientX - startX));
              setPaletteWidth(newWidth);
            };
            const onMouseUp = () => {
              document.removeEventListener('mousemove', onMouseMove);
              document.removeEventListener('mouseup', onMouseUp);
            };
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
          }}
          sx={{
            width: 4,
            cursor: 'col-resize',
            bgcolor: 'transparent',
            '&:hover': { bgcolor: 'primary.main', opacity: 0.3 },
            transition: 'background-color 0.2s',
            flexShrink: 0,
          }}
        />

        {/* React Flow Canvas */}
        <Box sx={{ flex: 1, position: 'relative', overflow: 'hidden' }} ref={reactFlowWrapper} className={isDark ? 'dark' : ''}>
          <ReactFlow
            nodes={nodes}
            edges={edges.map((e) => ({
              ...e,
              selected: e.id === selectedEdgeId,
              style: {
                ...e.style,
                strokeWidth: e.id === selectedEdgeId ? 3 : 2,
                stroke: e.id === selectedEdgeId ? theme.palette.primary.main : (e.style?.stroke || edgeColor),
              },
            }))}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onEdgeClick={onEdgeClick}
            onPaneClick={onPaneClick}
            onNodeContextMenu={onNodeContextMenu}
            onDrop={onDrop}
            onDragOver={onDragOver}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            defaultEdgeOptions={useMemo(() => ({
              type: 'smoothstep',
              animated: true,
              markerEnd: { type: MarkerType.ArrowClosed },
              style: { strokeWidth: 2, stroke: edgeColor },
            }), [edgeColor])}
            fitView
            deleteKeyCode={['Backspace', 'Delete']}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={20} size={1} color={isDark ? '#333' : '#e2e8f0'} />
            <Controls />
            {showMiniMap && (
              <MiniMap
                nodeStrokeColor="#6366f1"
                nodeColor={isDark ? '#2d2d3d' : '#eef2ff'}
                style={{ borderRadius: 8 }}
              />
            )}
          </ReactFlow>
        </Box>

        {/* Right - Property Panel */}
        {selectedNode && selectedNode.type !== 'start' && selectedNode.type !== 'end' && (
          <Box sx={{ borderLeft: '1px solid', borderColor: 'divider' }}>
            <PropertyPanel
              node={selectedNode}
              onUpdate={handleNodeDataUpdate}
              onClose={() => setSelectedNode(null)}
              onDelete={handleDeleteNode}
              onDuplicate={handleDuplicateNode}
              onOpenImageBrowser={() => setImageBrowserOpen(true)}
              installedApps={installedApps}
            />
          </Box>
        )}

        {/* Right - AI Sidebar */}
        <AISidebar
          getCanvasData={getCanvasData}
          onApplyCanvasUpdate={handleAICanvasUpdate}
        />
      </Box>

      {/* Node Context Menu */}
      <Menu
        open={!!contextMenu}
        onClose={() => setContextMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={contextMenu ? { top: contextMenu.y, left: contextMenu.x } : undefined}
      >
        <MenuItem onClick={() => {
          if (selectedNode) handleDuplicateNode(selectedNode);
          setContextMenu(null);
        }}>
          <ListItemIcon><CopyIcon fontSize="small" /></ListItemIcon>
          <ListItemText>复制节点</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => {
          if (contextMenu) handleDeleteNode(contextMenu.nodeId);
          setContextMenu(null);
        }} sx={{ color: 'error.main' }}>
          <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
          <ListItemText>删除节点</ListItemText>
        </MenuItem>
      </Menu>

      {/* Run Confirmation Dialog */}
      <Dialog open={runDialogOpen} onClose={() => setRunDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>确认运行流程</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            即将运行流程 <strong>"{workflowName}"</strong>，包含 {nodes.length} 个节点、{edges.length} 个连接。
          </Typography>
          {validationWarnings.length > 0 && (
            <Box sx={{ mt: 2, p: 1.5, bgcolor: 'warning.main', borderRadius: 1.5, opacity: 0.9 }}>
              <Typography variant="body2" fontWeight={600} sx={{ color: 'white', mb: 0.5 }}>
                ⚠ 验证警告
              </Typography>
              {validationWarnings.map((w, i) => (
                <Typography key={i} variant="caption" display="block" sx={{ color: 'white' }}>
                  • {w}
                </Typography>
              ))}
            </Box>
          )}
          <FormControl fullWidth size="small" sx={{ mt: 2 }}>
            <InputLabel id="editor-run-agent-label">执行节点</InputLabel>
            <Select
              labelId="editor-run-agent-label"
              label="执行节点"
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
            >
              <MenuItem value="">自动选择（当前节点）</MenuItem>
              {agents.map((agent) => (
                <MenuItem key={agent.id} value={agent.id}>
                  {agent.name} ({agent.host}:{agent.port})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            确定要开始执行吗？
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRunDialogOpen(false)}>取消</Button>
          <Button variant="contained" color="success" onClick={confirmRun} startIcon={<PlayIcon />}>
            确认运行
          </Button>
        </DialogActions>
      </Dialog>

      {/* Template Dialog */}
      <Dialog open={templateDialogOpen} onClose={() => setTemplateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>选择流程模板</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            选择一个预设模板快速创建流程，模板会替换当前画布上的所有节点。
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {workflowTemplates.map((tpl, idx) => (
              <Paper
                key={idx}
                onClick={() => applyTemplate(tpl)}
                sx={{
                  p: 2,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'all 0.15s',
                  '&:hover': { borderColor: 'primary.main', bgcolor: isDark ? 'action.hover' : '#f5f3ff' },
                }}
              >
                <Box sx={{ color: 'primary.main' }}>{tpl.icon}</Box>
                <Box>
                  <Typography fontWeight={600} fontSize={14}>{tpl.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{tpl.description}</Typography>
                  <Typography variant="caption" display="block" color="text.secondary">
                    {tpl.nodes.length} 节点 · {tpl.edges.length} 连接
                  </Typography>
                </Box>
              </Paper>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setTemplateDialogOpen(false)}>取消</Button>
        </DialogActions>
      </Dialog>

      {/* Shortcut Help Dialog */}
      <Dialog open={shortcutHelpOpen} onClose={() => setShortcutHelpOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>键盘快捷键</DialogTitle>
        <DialogContent>
          {[
            { keys: 'Ctrl + S', desc: '保存流程' },
            { keys: 'Ctrl + Z', desc: '撤销' },
            { keys: 'Ctrl + Shift + Z', desc: '重做' },
            { keys: 'Ctrl + Y', desc: '重做 (替代)' },
            { keys: 'Delete / Backspace', desc: '删除选中节点' },
            { keys: 'M', desc: '切换小地图显示' },
            { keys: '?', desc: '显示此帮助' },
          ].map((item) => (
            <Box
              key={item.keys}
              sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid', borderColor: 'divider' }}
            >
              <Typography variant="body2" color="text.secondary">{item.desc}</Typography>
              <Chip label={item.keys} size="small" variant="outlined" sx={{ fontFamily: 'monospace', fontSize: 12 }} />
            </Box>
          ))}
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            提示：从左侧面板拖拽节点到画布上可添加新节点，右键节点可复制或删除。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShortcutHelpOpen(false)}>关闭</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* 图片元素浏览选择器 */}
      <ImageBrowser
        open={imageBrowserOpen}
        onSelect={(element) => {
          if (selectedNode) {
            const data = selectedNode.data as Record<string, unknown>;
            const params = (data.params ?? {}) as Record<string, unknown>;
            const newData = {
              ...data,
              params: {
                ...params,
                element_id: element.id,
                element_name: element.name,
                image_data: element.thumbnail || '',
              },
            };
            handleNodeDataUpdate(selectedNode.id, newData);
          }
          setImageBrowserOpen(false);
        }}
        onClose={() => setImageBrowserOpen(false)}
      />

      {/* 截图管理 */}
      <WorkflowScreenshots
        open={screenshotsOpen}
        onClose={() => setScreenshotsOpen(false)}
        workflowId={id}
        workflowName={workflowName}
      />
    </Box>
  );
}
