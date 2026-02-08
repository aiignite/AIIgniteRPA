import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, IconButton, Paper, Divider, Chip, TextField,
  Select, MenuItem, FormControl, InputLabel, Tooltip, Dialog, DialogTitle,
  DialogContent, DialogActions, Snackbar, Alert, List, ListItemButton,
  ListItemIcon, ListItemText, ListItemSecondaryAction, Slider, Card,
  CardContent, InputAdornment, useTheme, alpha, CircularProgress, Menu,
} from '@mui/material';
import {
  VideoFile as VideoIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  SkipNext as NextFrameIcon,
  SkipPrevious as PrevFrameIcon,
  FastForward as FastForwardIcon,
  FastRewind as FastRewindIcon,
  AddCircle as AddNodeIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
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
  SwapVert as ScrollIcon,
  HelpOutline as HelpIcon,
  DragIndicator as DragIcon,
  Edit as EditIcon,
  Fullscreen as FullscreenIcon,
  VolumeOff as MuteIcon,
  VolumeUp as VolumeIcon,
  Speed as SpeedIcon,
  Crop as CropIcon,
  AccountTree as WorkflowIcon,
  AdsClick as RelClickIcon,
  ClearAll as ClearIcon,
  PhotoCamera as CaptureIcon,
  FiberManualRecord as RecordIcon,
  Stop as StopIcon,
} from '@mui/icons-material';
import { workflowApi, recorderApi } from '../api';

// ============ 类型定义 ============

/** 标注的节点项 */
interface AnnotatedNode {
  id: string;
  timestamp: number;       // 视频时间戳(秒)
  nodeType: string;        // 节点类型
  label: string;           // 节点标签
  params: Record<string, unknown>; // 节点参数
  frameThumbnail: string;  // base64 缩略图
}

interface SnackState {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'info' | 'warning';
}

/** 后端推送的原始事件 */
interface RecordedEvent {
  type: string;
  timestamp: number;
  abs_x?: number;
  abs_y?: number;
  rel_x?: number;
  rel_y?: number;
  button?: string;
  window_title?: string;
  window_x?: number;
  window_y?: number;
  window_w?: number;
  window_h?: number;
  dx?: number;
  dy?: number;
  key?: string;
  is_modifier?: boolean;
}

// ============ 节点类型面板数据 (复用 WorkflowEditor 的 palette) ============

const paletteItems = [
  { type: 'click', label: '点击', icon: <ClickIcon sx={{ fontSize: 18 }} />, color: '#6366f1', category: '鼠标操作' },
  { type: 'doubleClick', label: '双击', icon: <ClickIcon sx={{ fontSize: 18 }} />, color: '#6366f1', category: '鼠标操作' },
  { type: 'rightClick', label: '右击', icon: <ClickIcon sx={{ fontSize: 18 }} />, color: '#6366f1', category: '鼠标操作' },
  { type: 'mouseMove', label: '移动鼠标', icon: <MouseIcon sx={{ fontSize: 18 }} />, color: '#6366f1', category: '鼠标操作' },
  { type: 'scroll', label: '滚动', icon: <ScrollIcon sx={{ fontSize: 18 }} />, color: '#6366f1', category: '鼠标操作' },
  { type: 'typeText', label: '输入文本', icon: <TypeIcon sx={{ fontSize: 18 }} />, color: '#8b5cf6', category: '键盘操作' },
  { type: 'hotkey', label: '快捷键', icon: <TypeIcon sx={{ fontSize: 18 }} />, color: '#8b5cf6', category: '键盘操作' },
  { type: 'imageClick', label: '图像点击', icon: <ImageIcon sx={{ fontSize: 18 }} />, color: '#ec4899', category: '图像识别' },
  { type: 'imageDoubleClick', label: '图像双击', icon: <ImageIcon sx={{ fontSize: 18 }} />, color: '#ec4899', category: '图像识别' },
  { type: 'imageInput', label: '图像定位输入', icon: <ImageIcon sx={{ fontSize: 18 }} />, color: '#ec4899', category: '图像识别' },
  { type: 'imageWait', label: '等待图像', icon: <ImageIcon sx={{ fontSize: 18 }} />, color: '#ec4899', category: '图像识别' },
  { type: 'relativeClick', label: '窗口相对点击', icon: <RelClickIcon sx={{ fontSize: 18 }} />, color: '#0ea5e9', category: '相对定位' },
  { type: 'relativeDoubleClick', label: '窗口相对双击', icon: <RelClickIcon sx={{ fontSize: 18 }} />, color: '#0ea5e9', category: '相对定位' },
  { type: 'relativeRightClick', label: '窗口相对右击', icon: <RelClickIcon sx={{ fontSize: 18 }} />, color: '#0ea5e9', category: '相对定位' },
  { type: 'relativeInput', label: '窗口相对输入', icon: <RelClickIcon sx={{ fontSize: 18 }} />, color: '#0ea5e9', category: '相对定位' },
  { type: 'wait', label: '等待', icon: <WaitIcon sx={{ fontSize: 18 }} />, color: '#f59e0b', category: '流程控制' },
  { type: 'condition', label: '条件判断', icon: <ConditionIcon sx={{ fontSize: 18 }} />, color: '#f59e0b', category: '流程控制' },
  { type: 'loop', label: '循环', icon: <LoopIcon sx={{ fontSize: 18 }} />, color: '#8b5cf6', category: '流程控制' },
  { type: 'screenshot', label: '截图', icon: <ScreenshotIcon sx={{ fontSize: 18 }} />, color: '#06b6d4', category: '系统操作' },
  { type: 'openApp', label: '打开应用', icon: <OpenAppIcon sx={{ fontSize: 18 }} />, color: '#10b981', category: '系统操作' },
];

// 按类别分组
const paletteByCategory = paletteItems.reduce<Record<string, typeof paletteItems>>((acc, item) => {
  if (!acc[item.category]) acc[item.category] = [];
  acc[item.category].push(item);
  return acc;
}, {});

// ============ 工具函数 ============

/** 格式化时间 mm:ss.f */
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}

/** 从 video 元素截取当前帧为 base64 */
function captureFrame(video: HTMLVideoElement, maxW = 320): string {
  const canvas = document.createElement('canvas');
  const ratio = video.videoWidth / video.videoHeight;
  canvas.width = maxW;
  canvas.height = Math.round(maxW / ratio);
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

/** 生成唯一 ID */
let _nodeIdCounter = 0;
function genNodeId(): string {
  return `vn-${Date.now()}-${++_nodeIdCounter}`;
}

// ============ 事件流 → RPA 节点自动转换 ============

const _MODIFIER_KEYS = new Set([
  'ctrl', 'ctrl_l', 'ctrl_r', 'alt', 'alt_l', 'alt_r',
  'shift', 'shift_l', 'shift_r', 'cmd', 'cmd_l', 'cmd_r', 'meta', 'meta_l', 'meta_r',
]);
const _normMod = (k: string) => {
  if (k.startsWith('ctrl')) return 'ctrl';
  if (k.startsWith('alt')) return 'alt';
  if (k.startsWith('shift')) return 'shift';
  if (k.startsWith('cmd') || k.startsWith('meta')) return 'cmd';
  return k;
};

/** 将录制的原始事件流转换为 RPA 标注节点（含自动延时插入，使用相对坐标）
 * @param trimTailSeconds 裁掉录制尾部 N 秒事件（过滤点击停止按钮）
 */
function convertEventsToNodes(events: RecordedEvent[], delayThreshold = 0.5, trimTailSeconds = 0.6): AnnotatedNode[] {
  // 裁掉尾部事件（用户点击"停止录制"按钮的点击会被 pynput 捕获）
  let trimmed = events;
  if (events.length > 0 && trimTailSeconds > 0) {
    const lastTs = events[events.length - 1].timestamp;
    const cutoff = lastTs - trimTailSeconds;
    trimmed = events.filter(e => e.timestamp <= cutoff);
  }
  const nodes: AnnotatedNode[] = [];
  const keyBuf: { key: string; ts: number }[] = [];
  const mods = new Set<string>();
  let lastT = 0;

  const flushKeys = () => {
    if (!keyBuf.length) return;
    const text = keyBuf.map(k => k.key).join('');
    nodes.push({
      id: genNodeId(), timestamp: keyBuf[0].ts, nodeType: 'typeText',
      label: `输入: ${text.substring(0, 20)}${text.length > 20 ? '...' : ''}`,
      params: { text }, frameThumbnail: '',
    });
    keyBuf.length = 0;
  };

  const maybeDelay = (t: number) => {
    if (lastT > 0 && (t - lastT) > delayThreshold) {
      const s = parseFloat((t - lastT).toFixed(1));
      nodes.push({ id: genNodeId(), timestamp: lastT, nodeType: 'wait',
        label: `等待 ${s}s`, params: { seconds: s }, frameThumbnail: '' });
    }
  };

  for (const ev of trimmed) {
    if (ev.type === 'key_press') {
      if (ev.is_modifier) {
        mods.add(ev.key!);
      } else if (mods.size > 0) {
        flushKeys(); maybeDelay(ev.timestamp);
        const keys = [...[...mods].map(_normMod), ev.key!];
        nodes.push({ id: genNodeId(), timestamp: ev.timestamp, nodeType: 'hotkey',
          label: `快捷键: ${keys.join('+')}`, params: { keys }, frameThumbnail: '' });
        lastT = ev.timestamp;
      } else {
        const k = ev.key!;
        if (k === 'space') { if (!keyBuf.length) maybeDelay(ev.timestamp); keyBuf.push({ key: ' ', ts: ev.timestamp }); lastT = ev.timestamp; }
        else if (k === 'enter' || k === 'return') {
          flushKeys(); maybeDelay(ev.timestamp);
          nodes.push({ id: genNodeId(), timestamp: ev.timestamp, nodeType: 'hotkey',
            label: '按下 Enter', params: { keys: ['enter'] }, frameThumbnail: '' });
          lastT = ev.timestamp;
        } else if (k === 'backspace' || k === 'tab' || k === 'escape') {
          flushKeys(); maybeDelay(ev.timestamp);
          nodes.push({ id: genNodeId(), timestamp: ev.timestamp, nodeType: 'hotkey',
            label: `按下 ${k}`, params: { keys: [k] }, frameThumbnail: '' });
          lastT = ev.timestamp;
        } else if (k.length === 1) {
          if (!keyBuf.length) maybeDelay(ev.timestamp);
          keyBuf.push({ key: k, ts: ev.timestamp }); lastT = ev.timestamp;
        }
      }
    } else if (ev.type === 'key_release') {
      if (ev.is_modifier) mods.delete(ev.key!);
    } else if (ev.type === 'click' || ev.type === 'rightClick') {
      flushKeys(); maybeDelay(ev.timestamp);
      // 双击检测
      const prev = nodes[nodes.length - 1];
      if (ev.type === 'click' && prev && prev.nodeType === 'relativeClick' &&
          prev.params.window_title === ev.window_title &&
          Math.abs((prev.params.rel_x as number) - (ev.rel_x || 0)) < 0.02 &&
          Math.abs((prev.params.rel_y as number) - (ev.rel_y || 0)) < 0.02 &&
          (ev.timestamp - prev.timestamp) < 0.4) {
        prev.nodeType = 'relativeDoubleClick';
        prev.label = `双击 ${ev.window_title || ''}`;
        lastT = ev.timestamp; continue;
      }
      const isRight = ev.type === 'rightClick';
      nodes.push({ id: genNodeId(), timestamp: ev.timestamp,
        nodeType: isRight ? 'relativeRightClick' : 'relativeClick',
        label: `${isRight ? '右击' : '点击'} ${ev.window_title || ''}`,
        params: {
          window_title: ev.window_title || '',
          window_name: (ev as any).window_name || ev.window_title || '',
          rel_x: ev.rel_x || 0,
          rel_y: ev.rel_y || 0,
          abs_x: ev.abs_x ?? 0,
          abs_y: ev.abs_y ?? 0,
        },
        frameThumbnail: '' });
      lastT = ev.timestamp;
    } else if (ev.type === 'scroll') {
      flushKeys(); maybeDelay(ev.timestamp);
      nodes.push({ id: genNodeId(), timestamp: ev.timestamp, nodeType: 'scroll',
        label: `滚动 ${(ev.dy || 0) > 0 ? '向上' : '向下'}`,
        params: { clicks: ev.dy || 0 }, frameThumbnail: '' });
      lastT = ev.timestamp;
    }
  }
  flushKeys();
  return nodes;
}

// ============ 播放速度选项 ============
const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.5, 2];

// ============ 右侧节点面板面宽度 ============
const RIGHT_PANEL_WIDTH = 360;

// ============ 主组件 ============

export default function VideoAnalyzer() {
  const navigate = useNavigate();
  const theme = useTheme();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ---------- 视频状态 ----------
  const [videoSrc, setVideoSrc] = useState<string>('');
  const [videoName, setVideoName] = useState<string>('');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [muted, setMuted] = useState(true);
  const [speedMenuAnchor, setSpeedMenuAnchor] = useState<HTMLElement | null>(null);

  // ---------- 节点标注状态 ----------
  const [annotatedNodes, setAnnotatedNodes] = useState<AnnotatedNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [addNodeDialogOpen, setAddNodeDialogOpen] = useState(false);
  const [pendingFrame, setPendingFrame] = useState<string>(''); // 暂停时的帧截图

  // ---------- 工作流生成状态 ----------
  const [generateDialogOpen, setGenerateDialogOpen] = useState(false);
  const [workflowName, setWorkflowName] = useState('');
  const [workflowDesc, setWorkflowDesc] = useState('');
  const [generating, setGenerating] = useState(false);

  // ---------- 帮助对话框 ----------
  const [helpOpen, setHelpOpen] = useState(false);

  // ---------- 录制模式 ----------
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [capturedEvents, setCapturedEvents] = useState<RecordedEvent[]>([]);
  const [recordingProcessing, setRecordingProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const capturedEventsRef = useRef<RecordedEvent[]>([]);

  // ---------- 通知 ----------
  const [snack, setSnack] = useState<SnackState>({ open: false, message: '', severity: 'success' });
  const showSnack = useCallback((message: string, severity: SnackState['severity'] = 'success') => {
    setSnack({ open: true, message, severity });
  }, []);

  // ---------- 拖拽排序 ----------
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = useCallback((idx: number) => {
    setDragIndex(idx);
  }, []);
  const handleDragOver = useCallback((e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setDragOverIndex(idx);
  }, []);
  const handleDrop = useCallback((idx: number) => {
    if (dragIndex === null || dragIndex === idx) { setDragIndex(null); setDragOverIndex(null); return; }
    setAnnotatedNodes(prev => {
      const list = [...prev];
      const [item] = list.splice(dragIndex, 1);
      list.splice(idx, 0, item);
      return list;
    });
    setDragIndex(null);
    setDragOverIndex(null);
  }, [dragIndex]);
  const handleDragEnd = useCallback(() => {
    setDragIndex(null);
    setDragOverIndex(null);
  }, []);

  // ---------- 录制结果摘要 ----------
  const [recordingSummaryOpen, setRecordingSummaryOpen] = useState(false);
  const [recordingSummary, setRecordingSummary] = useState<{
    duration: number; totalEvents: number; nodeCount: number; nodeTypes: Record<string, number>;
  } | null>(null);

  // ---------- 选中的节点 ----------
  const selectedNode = useMemo(
    () => annotatedNodes.find(n => n.id === selectedNodeId) || null,
    [annotatedNodes, selectedNodeId]
  );

  // ============ 视频控制 ============

  /** 打开视频文件 */
  const handleOpenVideo = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setVideoName(file.name);
    setAnnotatedNodes([]);
    setSelectedNodeId(null);
    setPlaying(false);
    setCurrentTime(0);
    if (e.target) e.target.value = '';
  }, []);

  /** 视频元数据加载 */
  const handleLoadedMetadata = useCallback(() => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  /** 播放/暂停 */
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;
    if (video.paused) {
      video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }, [videoSrc]);

  /** 时间更新 */
  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  }, []);

  /** 视频结束 */
  const handleEnded = useCallback(() => {
    setPlaying(false);
  }, []);

  /** 跳帧: 前进/后退 n 帧 (约30fps → 1/30s) */
  const stepFrame = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    setPlaying(false);
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta / 30));
  }, []);

  /** 快进/快退 5 秒 */
  const skipTime = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
  }, []);

  /** 进度条拖拽 */
  const handleSeek = useCallback((_: Event, value: number | number[]) => {
    const t = value as number;
    if (videoRef.current) {
      videoRef.current.currentTime = t;
      setCurrentTime(t);
    }
  }, []);

  /** 变速 */
  const handleSpeedChange = useCallback((speed: number) => {
    setPlaybackRate(speed);
    if (videoRef.current) videoRef.current.playbackRate = speed;
    setSpeedMenuAnchor(null);
  }, []);

  /** 静音 */
  const toggleMute = useCallback(() => {
    setMuted(prev => {
      if (videoRef.current) videoRef.current.muted = !prev;
      return !prev;
    });
  }, []);

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 如果焦点在输入框中则不处理
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (e.shiftKey) skipTime(5);
          else stepFrame(1);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (e.shiftKey) skipTime(-5);
          else stepFrame(-1);
          break;
        case 'KeyA':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            handleAddNodeAtCurrentFrame();
          }
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, skipTime, stepFrame]);

  // ============ 帧捕获与节点标注 ============

  /** 暂停并准备添加节点 */
  const handleAddNodeAtCurrentFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) {
      showSnack('请先打开视频文件', 'warning');
      return;
    }
    video.pause();
    setPlaying(false);
    const thumb = captureFrame(video);
    setPendingFrame(thumb);
    setAddNodeDialogOpen(true);
  }, [videoSrc, showSnack]);

  /** 确认添加节点 */
  const handleConfirmAddNode = useCallback((nodeType: string, label: string, params: Record<string, unknown>) => {
    const node: AnnotatedNode = {
      id: genNodeId(),
      timestamp: currentTime,
      nodeType,
      label,
      params,
      frameThumbnail: pendingFrame,
    };
    setAnnotatedNodes(prev => {
      const newList = [...prev, node].sort((a, b) => a.timestamp - b.timestamp);
      return newList;
    });
    setAddNodeDialogOpen(false);
    setPendingFrame('');
    showSnack(`已添加节点「${label}」于 ${formatTime(currentTime)}`);
  }, [currentTime, pendingFrame, showSnack]);

  /** 更新节点参数 */
  const handleUpdateNode = useCallback((id: string, updates: Partial<AnnotatedNode>) => {
    setAnnotatedNodes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  }, []);

  /** 删除节点 */
  const handleDeleteNode = useCallback((id: string) => {
    setAnnotatedNodes(prev => prev.filter(n => n.id !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
    showSnack('已删除节点');
  }, [selectedNodeId, showSnack]);

  /** 清除所有节点 */
  const handleClearAll = useCallback(() => {
    if (annotatedNodes.length === 0) return;
    setAnnotatedNodes([]);
    setSelectedNodeId(null);
    showSnack('已清除所有节点', 'info');
  }, [annotatedNodes.length, showSnack]);

  /** 点击节点，跳转到对应帧 */
  const handleNodeClick = useCallback((node: AnnotatedNode) => {
    setSelectedNodeId(node.id);
    if (videoRef.current) {
      videoRef.current.currentTime = node.timestamp;
      videoRef.current.pause();
      setPlaying(false);
      setCurrentTime(node.timestamp);
    }
  }, []);

  // ============ 工作流生成 ============

  const handleOpenGenerateDialog = useCallback(() => {
    if (annotatedNodes.length === 0) {
      showSnack('请先标注至少一个节点', 'warning');
      return;
    }
    setWorkflowName(videoName.replace(/\.[^.]+$/, '') || '录屏导入的工作流');
    setWorkflowDesc(`从录屏「${videoName}」解析生成，共 ${annotatedNodes.length} 个操作节点`);
    setGenerateDialogOpen(true);
  }, [annotatedNodes, videoName, showSnack]);

  const handleGenerateWorkflow = useCallback(async () => {
    if (!workflowName.trim()) return;

    setGenerating(true);
    try {
      // 构造节点列表
      const nodes: Array<Record<string, unknown>> = [];
      const edges: Array<Record<string, unknown>> = [];
      const yStart = 50;
      const yStep = 140;

      // start 节点
      nodes.push({
        id: 'start-1',
        type: 'start',
        position: { x: 300, y: yStart },
        data: { label: '开始', nodeType: 'start' },
      });

      // 标注的节点
      annotatedNodes.forEach((an, idx) => {
        const nodeId = `${an.nodeType}-${idx + 1}`;
        nodes.push({
          id: nodeId,
          type: an.nodeType,
          position: { x: 300, y: yStart + yStep * (idx + 1) },
          data: {
            label: an.label,
            nodeType: an.nodeType,
            params: an.params,
          },
        });
      });

      // end 节点
      const endY = yStart + yStep * (annotatedNodes.length + 1);
      nodes.push({
        id: 'end-1',
        type: 'end',
        position: { x: 300, y: endY },
        data: { label: '结束', nodeType: 'end' },
      });

      // edges: start → node1 → node2 → ... → end
      const allIds = nodes.map(n => n.id as string);
      for (let i = 0; i < allIds.length - 1; i++) {
        edges.push({
          id: `e-${i + 1}`,
          source: allIds[i],
          target: allIds[i + 1],
          type: 'smoothstep',
          animated: true,
        });
      }

      // 调用 API 创建工作流
      const res = await workflowApi.create({
        name: workflowName.trim(),
        description: workflowDesc.trim(),
        nodes_data: nodes,
        edges_data: edges,
      });

      setGenerateDialogOpen(false);
      showSnack('工作流创建成功！即将跳转到编辑器...');

      // 跳转到工作流编辑器
      setTimeout(() => {
        navigate(`/workflows/${res.data.id}/edit`);
      }, 800);
    } catch (err) {
      console.error('生成工作流失败:', err);
      showSnack('生成工作流失败，请重试', 'error');
    } finally {
      setGenerating(false);
    }
  }, [workflowName, workflowDesc, annotatedNodes, navigate, showSnack]);

  // ============ 进度条上的标记点 ============

  const markers = useMemo(() => {
    if (duration <= 0) return [];
    return annotatedNodes.map(n => ({
      id: n.id,
      position: (n.timestamp / duration) * 100,
      label: n.label,
      color: paletteItems.find(p => p.type === n.nodeType)?.color || '#6366f1',
    }));
  }, [annotatedNodes, duration]);

  // ============ 录制模式 ============

  /** 停止录制并自动生成节点 */
  const handleStopRecording = useCallback(async () => {
    setIsRecording(false);
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    // 停止 WebSocket
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'stop' }));
      setTimeout(() => { wsRef.current?.close(); wsRef.current = null; }, 500);
    }
    // 停止 MediaRecorder
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      streamRef.current?.getTracks().forEach(t => t.stop());
      return;
    }
    setRecordingProcessing(true);
    await new Promise<void>(resolve => { recorder.onstop = () => resolve(); recorder.stop(); });
    streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null;

    const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'video/webm' });
    const url = URL.createObjectURL(blob);
    const events = capturedEventsRef.current;
    const nodes = convertEventsToNodes(events);

    // 捕获帧缩略图
    if (nodes.length > 0) {
      try {
        const tv = document.createElement('video');
        tv.src = url; tv.muted = true; tv.preload = 'auto';
        await new Promise<void>((r, j) => {
          tv.onloadedmetadata = () => r();
          tv.onerror = () => j(new Error('load'));
          setTimeout(() => j(new Error('timeout')), 10000);
        });
        for (const nd of nodes) {
          if (nd.nodeType === 'wait') continue;
          tv.currentTime = Math.min(nd.timestamp, tv.duration - 0.1);
          await new Promise<void>(r => {
            const h = () => { tv.removeEventListener('seeked', h); r(); };
            tv.addEventListener('seeked', h);
          });
          nd.frameThumbnail = captureFrame(tv);
        }
      } catch (e) { console.warn('帧缩略图捕获失败:', e); }
    }
    setVideoSrc(url);
    setVideoName(`录制_${new Date().toLocaleTimeString().replace(/:/g, '-')}.webm`);
    setAnnotatedNodes(nodes);
    setRecordingProcessing(false);

    // 显示录制结果摘要
    const nodeTypes: Record<string, number> = {};
    nodes.forEach(n => { nodeTypes[n.nodeType] = (nodeTypes[n.nodeType] || 0) + 1; });
    setRecordingSummary({
      duration: events.length > 0 ? events[events.length - 1].timestamp : 0,
      totalEvents: events.length,
      nodeCount: nodes.length,
      nodeTypes,
    });
    setRecordingSummaryOpen(true);
  }, [showSnack]);

  /** 开始录制 */
  const handleStartRecording = useCallback(async () => {
    try {
      const res = await recorderApi.status();
      if (!res.data.available) { showSnack(`录制不可用: ${res.data.error || '请安装 pynput'}`, 'error'); return; }
      // macOS 权限检查提示
      if (res.data.platform === 'Darwin' && res.data.permissions_ok === false) {
        showSnack('macOS 需要开启「辅助功能」和「输入监控」权限，请在系统设置 → 隐私与安全性中授权终端/IDE', 'warning');
      }

      // 使用 surfaceSwitching 让浏览器自动切换到共享的窗口
      // selfBrowserSurface: 'exclude' 排除当前标签页
      const displayMediaOptions: DisplayMediaStreamOptions & Record<string, unknown> = {
        video: { cursor: 'always' } as MediaTrackConstraints,
        audio: false,
        // Chrome 107+ 特性：选择共享目标后自动切换焦点到该窗口
        surfaceSwitching: 'include',
        // Chrome 112+ 特性：排除当前浏览器标签页
        selfBrowserSurface: 'exclude',
      };

      const stream = await navigator.mediaDevices.getDisplayMedia(displayMediaOptions);
      streamRef.current = stream;

      const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']
        .find(t => MediaRecorder.isTypeSupported(t)) || '';
      if (!mimeType) { showSnack('浏览器不支持录屏格式', 'error'); stream.getTracks().forEach(t => t.stop()); return; }

      const rec = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = rec;
      recordedChunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
      stream.getVideoTracks()[0].addEventListener('ended', () => handleStopRecording());
      rec.start(1000);

      // 先建立 WebSocket 连接
      const ws = new WebSocket(recorderApi.getWsUrl());
      wsRef.current = ws;
      capturedEventsRef.current = []; setCapturedEvents([]);

      let wsReady = false;
      let eventReceived = false;

      ws.onopen = () => {
        wsReady = true;
        ws.send(JSON.stringify({ action: 'start' }));
        // WebSocket 就绪后，尝试将浏览器移到后台让用户操作目标窗口
        // 延迟 500ms 确保录制已完全启动
        setTimeout(() => {
          try { window.blur(); } catch { /* 部分浏览器不支持 */ }
        }, 500);
      };
      ws.onmessage = (e) => {
        try {
          const d = JSON.parse(e.data);
          if (d.type === 'stop_signal') {
            handleStopRecording();
            return;
          }
          if (d.type === 'error') {
            // 后端发送的错误信息（如权限问题）
            console.error('[录制] 后端错误:', d.message, d.hint);
            showSnack(`⚠️ ${d.message}${d.hint ? ` — ${d.hint}` : ''}`, 'error');
            return;
          }
          if (d.type === 'status') {
            if (d.status === 'recording') {
              console.log('[录制] 后端事件监听已启动');
            }
            return;
          }
          // 首次收到事件时确认捕获正常
          if (!eventReceived) {
            eventReceived = true;
            console.log('[录制] 首个事件已捕获:', d.type);
          }
          capturedEventsRef.current.push(d);
          setCapturedEvents(prev => [...prev, d]);
        } catch {/* ignore */}
      };
      ws.onerror = (evt) => {
        console.error('[录制] WebSocket 错误:', evt);
        showSnack('事件监听连接失败，鼠标/键盘事件将无法捕获', 'error');
      };
      ws.onclose = (evt) => {
        if (!evt.wasClean) {
          console.warn('[录制] WebSocket 异常关闭:', evt.code, evt.reason);
        }
      };

      // 5 秒后检查是否收到事件（权限问题检测）
      setTimeout(() => {
        if (wsReady && !eventReceived && capturedEventsRef.current.length === 0) {
          showSnack(
            '⚠️ 尚未检测到鼠标/键盘事件。如在 macOS 上，请确认已授予终端「辅助功能」和「输入监控」权限',
            'warning'
          );
        }
      }, 5000);

      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => setRecordingTime(p => p + 1), 1000);
      setVideoSrc(''); setVideoName(''); setAnnotatedNodes([]); setSelectedNodeId(null);
      setIsRecording(true);
      showSnack('🔴 录制已开始 — 按 Escape 停止 | 请切换到目标应用窗口进行操作', 'info');
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'NotAllowedError') showSnack('已取消屏幕录制', 'warning');
      else showSnack(`启动录制失败: ${error.message || '未知错误'}`, 'error');
      streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null;
    }
  }, [showSnack, handleStopRecording]);

  // 组件卸载时清理录制资源
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (wsRef.current) wsRef.current.close();
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (mediaRecorderRef.current?.state !== 'inactive') mediaRecorderRef.current?.stop();
    };
  }, []);

  // ============ 渲染 ============

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)' }}>
      {/* ===== 隐藏的文件选择器 ===== */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/x-msvideo,.mp4,.webm,.mov,.avi"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {/* ===== 顶部工具栏 ===== */}
      <Paper elevation={0} sx={{
        display: 'flex', alignItems: 'center', px: 2, py: 1,
        borderBottom: '1px solid', borderColor: 'divider', gap: 1,
        borderRadius: 0,
      }}>
        <Tooltip title="返回">
          <IconButton onClick={() => navigate(-1)} size="small">
            <BackIcon />
          </IconButton>
        </Tooltip>

        <VideoIcon color="primary" sx={{ mr: 0.5 }} />
        <Typography variant="h6" fontWeight={700} sx={{ mr: 2 }}>
          录屏解析
        </Typography>

        {videoName && (
          <Chip
            label={videoName}
            size="small"
            variant="outlined"
            sx={{ mr: 1 }}
            onDelete={() => {
              setVideoSrc('');
              setVideoName('');
              setAnnotatedNodes([]);
              setSelectedNodeId(null);
            }}
          />
        )}

        <Box sx={{ flex: 1 }} />

        <Button
          variant="outlined"
          startIcon={<VideoIcon />}
          onClick={handleOpenVideo}
          size="small"
          disabled={isRecording}
        >
          打开视频
        </Button>
        {!isRecording ? (
          <Button
            variant="contained"
            color="error"
            startIcon={<RecordIcon />}
            onClick={handleStartRecording}
            size="small"
          >
            录制屏幕
          </Button>
        ) : (
          <Button
            variant="contained"
            color="error"
            startIcon={<StopIcon />}
            onClick={handleStopRecording}
            size="small"
          >
            停止 ({String(Math.floor(recordingTime / 60)).padStart(2, '0')}:{String(recordingTime % 60).padStart(2, '0')})
          </Button>
        )}
        <Button
          variant="outlined"
          startIcon={<ClearIcon />}
          onClick={handleClearAll}
          size="small"
          disabled={annotatedNodes.length === 0}
        >
          清除标注
        </Button>
        <Button
          variant="contained"
          startIcon={<WorkflowIcon />}
          onClick={handleOpenGenerateDialog}
          size="small"
          disabled={annotatedNodes.length === 0}
        >
          生成工作流 ({annotatedNodes.length})
        </Button>
        <Tooltip title="使用帮助">
          <IconButton onClick={() => setHelpOpen(true)} size="small">
            <HelpIcon />
          </IconButton>
        </Tooltip>
      </Paper>

      {/* ===== 主内容区 ===== */}
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* ===== 左侧：视频播放器区域 ===== */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* 视频区域 */}
          <Box sx={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
            bgcolor: theme.palette.mode === 'dark' ? '#111' : 'grey.100',
            position: 'relative', overflow: 'hidden',
          }}>
            {videoSrc ? (
              <>
                <video
                  ref={videoRef}
                  src={videoSrc}
                  muted={muted}
                  onLoadedMetadata={handleLoadedMetadata}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={handleEnded}
                  onPause={() => setPlaying(false)}
                  onPlay={() => setPlaying(true)}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                  }}
                  onClick={togglePlay}
                />
                {/* 暂停时的悬浮操作按钮 */}
                {!playing && (
                  <Box sx={{
                    position: 'absolute', bottom: 80, left: '50%', transform: 'translateX(-50%)',
                    display: 'flex', gap: 1,
                  }}>
                    <Button
                      variant="contained"
                      startIcon={<AddNodeIcon />}
                      onClick={handleAddNodeAtCurrentFrame}
                      sx={{
                        bgcolor: alpha(theme.palette.primary.main, 0.9),
                        backdropFilter: 'blur(8px)',
                        fontWeight: 600,
                        '&:hover': { bgcolor: theme.palette.primary.main },
                      }}
                    >
                      在此帧添加节点 (A)
                    </Button>
                  </Box>
                )}
                {/* 隐藏 canvas 用于帧截取 */}
                <canvas ref={canvasRef} style={{ display: 'none' }} />
              </>
            ) : (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <VideoIcon sx={{ fontSize: 80, color: 'text.disabled', mb: 2 }} />
                <Typography variant="h5" color="text.secondary" gutterBottom>
                  录屏解析
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3, maxWidth: 480, mx: 'auto' }}>
                  方式一：直接录制屏幕操作，自动捕获鼠标和键盘事件生成 RPA 节点。
                  方式二：打开外部录制的视频文件，手动标注操作步骤。
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<RecordIcon />}
                    size="large"
                    onClick={handleStartRecording}
                  >
                    开始录制
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<VideoIcon />}
                    size="large"
                    onClick={handleOpenVideo}
                  >
                    打开视频文件
                  </Button>
                </Box>
              </Box>
            )}
          </Box>

          {/* ===== 播放控制栏 ===== */}
          {videoSrc && (
            <Paper elevation={0} sx={{
              borderTop: '1px solid', borderColor: 'divider',
              px: 2, py: 1, borderRadius: 0,
            }}>
              {/* 进度条 + 标记点 */}
              <Box sx={{ position: 'relative', mx: 1, mb: 0.5 }}>
                <Slider
                  value={currentTime}
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  onChange={handleSeek}
                  sx={{
                    height: 6,
                    '& .MuiSlider-thumb': { width: 14, height: 14 },
                    '& .MuiSlider-rail': { opacity: 0.3 },
                  }}
                />
                {/* 进度条上的标记点 */}
                {markers.map(m => (
                  <Tooltip key={m.id} title={m.label} arrow>
                    <Box
                      sx={{
                        position: 'absolute',
                        left: `${m.position}%`,
                        top: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        bgcolor: m.color,
                        border: '2px solid white',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                        cursor: 'pointer',
                        zIndex: 2,
                        '&:hover': { width: 12, height: 12 },
                        transition: 'all 0.15s',
                      }}
                      onClick={() => {
                        const node = annotatedNodes.find(n => n.id === m.id);
                        if (node) handleNodeClick(node);
                      }}
                    />
                  </Tooltip>
                ))}
              </Box>

              {/* 控制按钮 */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Tooltip title="快退 5s (Shift+←)">
                  <IconButton size="small" onClick={() => skipTime(-5)}>
                    <FastRewindIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="上一帧 (←)">
                  <IconButton size="small" onClick={() => stepFrame(-1)}>
                    <PrevFrameIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title={playing ? '暂停 (Space)' : '播放 (Space)'}>
                  <IconButton
                    onClick={togglePlay}
                    sx={{
                      bgcolor: alpha(theme.palette.primary.main, 0.1),
                      '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.2) },
                      mx: 0.5,
                    }}
                  >
                    {playing ? <PauseIcon /> : <PlayIcon />}
                  </IconButton>
                </Tooltip>
                <Tooltip title="下一帧 (→)">
                  <IconButton size="small" onClick={() => stepFrame(1)}>
                    <NextFrameIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="快进 5s (Shift+→)">
                  <IconButton size="small" onClick={() => skipTime(5)}>
                    <FastForwardIcon fontSize="small" />
                  </IconButton>
                </Tooltip>

                <Typography variant="body2" sx={{ mx: 1.5, fontFamily: 'monospace', color: 'text.secondary', minWidth: 110 }}>
                  {formatTime(currentTime)} / {formatTime(duration)}
                </Typography>

                <Tooltip title={muted ? '取消静音' : '静音'}>
                  <IconButton size="small" onClick={toggleMute}>
                    {muted ? <MuteIcon fontSize="small" /> : <VolumeIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>

                <Tooltip title="播放速度">
                  <Chip
                    label={`${playbackRate}x`}
                    size="small"
                    variant="outlined"
                    onClick={(e) => setSpeedMenuAnchor(e.currentTarget)}
                    sx={{ cursor: 'pointer' }}
                  />
                </Tooltip>
                <Menu
                  anchorEl={speedMenuAnchor}
                  open={Boolean(speedMenuAnchor)}
                  onClose={() => setSpeedMenuAnchor(null)}
                >
                  {SPEED_OPTIONS.map(s => (
                    <MenuItem
                      key={s}
                      selected={s === playbackRate}
                      onClick={() => handleSpeedChange(s)}
                    >
                      {s}x
                    </MenuItem>
                  ))}
                </Menu>

                <Box sx={{ flex: 1 }} />

                <Chip
                  label={`已标注 ${annotatedNodes.length} 个节点`}
                  size="small"
                  color={annotatedNodes.length > 0 ? 'primary' : 'default'}
                  variant="outlined"
                />
              </Box>
            </Paper>
          )}
        </Box>

        {/* ===== 右侧：节点时间轴 + 配置面板 ===== */}
        <Paper elevation={0} sx={{
          width: RIGHT_PANEL_WIDTH,
          minWidth: RIGHT_PANEL_WIDTH,
          borderLeft: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: 0,
        }}>
          {/* 面板标题 */}
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <WorkflowIcon color="primary" fontSize="small" />
              节点时间轴
            </Typography>
            <Typography variant="caption" color="text.secondary">
              按视频时间顺序排列的操作节点
            </Typography>
          </Box>

          <Divider />

          {/* 节点列表 */}
          <Box sx={{ flex: 1, overflow: 'auto' }}>
            {annotatedNodes.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6, px: 2 }}>
                <AddNodeIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  暂无标注节点
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  播放视频并暂停，点击「添加节点」或按 A 键标注操作步骤
                </Typography>
              </Box>
            ) : (
              <List sx={{ py: 0 }}>
                {annotatedNodes.map((node, idx) => {
                  const palItem = paletteItems.find(p => p.type === node.nodeType);
                  const isSelected = selectedNodeId === node.id;
                  const isDragOver = dragOverIndex === idx && dragIndex !== idx;
                  // 参数预览文本
                  const paramPreview = (() => {
                    const p = node.params;
                    if (node.nodeType === 'typeText') return `"${(p.text as string || '').substring(0, 16)}${(p.text as string || '').length > 16 ? '...' : ''}"`;
                    if (node.nodeType === 'hotkey') return (p.keys as string[] || []).join('+');
                    if (node.nodeType === 'wait') return `${p.seconds}s`;
                    if (node.nodeType.startsWith('relative')) return `(${((p.rel_x as number) || 0).toFixed(2)}, ${((p.rel_y as number) || 0).toFixed(2)})`;
                    if (node.nodeType === 'click' || node.nodeType === 'doubleClick') return `(${p.x || 0}, ${p.y || 0})`;
                    if (node.nodeType === 'scroll') return `${(p.clicks as number || 0) > 0 ? '↑' : '↓'} ${Math.abs(p.clicks as number || 0)}`;
                    return '';
                  })();
                  return (
                    <ListItemButton
                      key={node.id}
                      selected={isSelected}
                      onClick={() => handleNodeClick(node)}
                      draggable
                      onDragStart={() => handleDragStart(idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={() => handleDrop(idx)}
                      onDragEnd={handleDragEnd}
                      sx={{
                        py: 1, px: 1.5,
                        borderLeft: isSelected ? `3px solid ${palItem?.color || '#6366f1'}` : '3px solid transparent',
                        borderTop: isDragOver ? '2px solid' : '2px solid transparent',
                        borderTopColor: isDragOver ? 'primary.main' : 'transparent',
                        opacity: dragIndex === idx ? 0.4 : 1,
                        '&.Mui-selected': {
                          bgcolor: alpha(palItem?.color || '#6366f1', 0.08),
                        },
                        transition: 'opacity 0.15s, border-top-color 0.15s',
                      }}
                    >
                      {/* 拖拽手柄 */}
                      <DragIcon sx={{ fontSize: 16, color: 'text.disabled', mr: 0.5, cursor: 'grab', flexShrink: 0 }} />
                      {/* 缩略图 */}
                      {node.frameThumbnail ? (
                        <Box
                          component="img"
                          src={node.frameThumbnail}
                          sx={{
                            width: 44, height: 33, borderRadius: 0.5, mr: 1,
                            objectFit: 'cover', border: '1px solid', borderColor: 'divider',
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <Box sx={{
                          width: 44, height: 33, borderRadius: 0.5, mr: 1,
                          bgcolor: alpha(palItem?.color || '#6366f1', 0.15),
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          {palItem?.icon}
                        </Box>
                      )}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Chip
                            label={`${idx + 1}`}
                            size="small"
                            sx={{
                              height: 18, fontSize: 10, bgcolor: palItem?.color || '#6366f1',
                              color: 'white', fontWeight: 700, minWidth: 22,
                            }}
                          />
                          <Typography variant="body2" fontWeight={600} noWrap sx={{ fontSize: 13 }}>
                            {node.label}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.2 }}>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
                            {formatTime(node.timestamp)}
                          </Typography>
                          {paramPreview && (
                            <>
                              <Typography variant="caption" color="text.disabled" sx={{ fontSize: 11 }}>·</Typography>
                              <Typography variant="caption" sx={{ fontSize: 11, color: palItem?.color || 'text.secondary', fontFamily: 'monospace' }}>
                                {paramPreview}
                              </Typography>
                            </>
                          )}
                        </Box>
                      </Box>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={(e) => { e.stopPropagation(); handleDeleteNode(node.id); }}
                        sx={{ opacity: 0.4, '&:hover': { opacity: 1 }, ml: 0.5 }}
                      >
                        <DeleteIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </ListItemButton>
                  );
                })}
              </List>
            )}
          </Box>

          <Divider />

          {/* ===== 选中节点的配置面板 ===== */}
          {selectedNode && (
            <Box sx={{ p: 2, maxHeight: 300, overflow: 'auto' }}>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                节点参数配置
              </Typography>
              <TextField
                label="节点名称"
                size="small"
                fullWidth
                value={selectedNode.label}
                onChange={(e) => handleUpdateNode(selectedNode.id, { label: e.target.value })}
                sx={{ mb: 1.5 }}
              />
              <NodeParamEditor
                nodeType={selectedNode.nodeType}
                params={selectedNode.params}
                onChange={(params) => handleUpdateNode(selectedNode.id, { params })}
              />
            </Box>
          )}
        </Paper>
      </Box>

      {/* ===== 录制悬浮面板 ===== */}
      {isRecording && (
        <Paper
          elevation={8}
          sx={{
            position: 'fixed', bottom: 32, left: '50%', transform: 'translateX(-50%)',
            zIndex: 9999, display: 'flex', alignItems: 'center', gap: 2, px: 3, py: 1.5,
            borderRadius: 3, bgcolor: alpha(theme.palette.background.paper, 0.95), backdropFilter: 'blur(12px)',
            border: '1px solid', borderColor: 'error.main',
          }}
        >
          <RecordIcon
            sx={{ color: 'error.main', fontSize: 20,
              animation: 'recPulse 1.5s infinite',
              '@keyframes recPulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.3 } },
            }}
          />
          <Typography variant="body1" fontWeight={700} color="error.main">录制中</Typography>
          <Chip label={`${String(Math.floor(recordingTime / 60)).padStart(2, '0')}:${String(recordingTime % 60).padStart(2, '0')}`} size="small" sx={{ fontFamily: 'monospace', fontWeight: 700 }} />
          <Chip label={`${capturedEvents.length} 个事件`} size="small" color="primary" variant="outlined" />
          <Button variant="contained" color="error" startIcon={<StopIcon />} onClick={handleStopRecording} size="small" sx={{ fontWeight: 700 }}>停止录制</Button>
          <Typography variant="caption" color="grey.500" sx={{ ml: 0.5 }}>按 Esc 停止</Typography>
        </Paper>
      )}

      {/* ===== 录制处理中遮罩 ===== */}
      {recordingProcessing && (
        <Box sx={{
          position: 'fixed', inset: 0, zIndex: 9998,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          bgcolor: alpha(theme.palette.background.default, 0.8), backdropFilter: 'blur(4px)',
        }}>
          <CircularProgress size={48} sx={{ mb: 2 }} />
          <Typography variant="h6" color="text.primary" fontWeight={700}>正在处理录制内容...</Typography>
          <Typography variant="body2" color="text.secondary">自动识别操作事件并生成工作流节点</Typography>
        </Box>
      )}

      {/* ===== 添加节点对话框 ===== */}
      <AddNodeDialog
        open={addNodeDialogOpen}
        onClose={() => setAddNodeDialogOpen(false)}
        onConfirm={handleConfirmAddNode}
        frameThumbnail={pendingFrame}
        timestamp={currentTime}
      />

      {/* ===== 生成工作流对话框 ===== */}
      <Dialog open={generateDialogOpen} onClose={() => setGenerateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          <WorkflowIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          生成 RPA 工作流
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            将 {annotatedNodes.length} 个标注节点转换为可编辑的 RPA 工作流
          </Typography>
          <TextField
            label="工作流名称"
            fullWidth
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            label="工作流描述"
            fullWidth
            multiline
            rows={3}
            value={workflowDesc}
            onChange={(e) => setWorkflowDesc(e.target.value)}
          />

          {/* 预览节点列表 */}
          <Typography variant="subtitle2" fontWeight={600} sx={{ mt: 2, mb: 1 }}>
            节点预览
          </Typography>
          <Box sx={{ maxHeight: 200, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            {annotatedNodes.map((n, i) => {
              const palItem = paletteItems.find(p => p.type === n.nodeType);
              return (
                <Box key={n.id} sx={{ display: 'flex', alignItems: 'center', px: 1.5, py: 0.8, borderBottom: '1px solid', borderColor: 'divider' }}>
                  <Chip
                    label={i + 1}
                    size="small"
                    sx={{ height: 20, fontSize: 10, bgcolor: palItem?.color || '#6366f1', color: 'white', fontWeight: 700, mr: 1, minWidth: 24 }}
                  />
                  <Typography variant="body2" sx={{ flex: 1 }}>{n.label}</Typography>
                  <Typography variant="caption" color="text.secondary">{formatTime(n.timestamp)}</Typography>
                </Box>
              );
            })}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGenerateDialogOpen(false)}>取消</Button>
          <Button
            variant="contained"
            onClick={handleGenerateWorkflow}
            disabled={generating || !workflowName.trim()}
            startIcon={generating ? <CircularProgress size={16} color="inherit" /> : <WorkflowIcon />}
          >
            {generating ? '生成中...' : '生成工作流'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===== 帮助对话框 ===== */}
      <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          <HelpIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          录屏解析使用指南
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="subtitle2" fontWeight={700} gutterBottom>基本流程</Typography>
          <Typography variant="body2" paragraph>
            <strong>方式一：自动录制（推荐）</strong><br />
            1. 点击「录制屏幕」并选择要录制的屏幕/窗口<br />
            2. 切换到目标应用进行操作，系统自动捕获鼠标/键盘事件<br />
            3. 按 <strong>Escape</strong> 键可随时停止录制（无需切回浏览器），或回到浏览器点击「停止录制」<br />
            4. 查看录制摘要，在时间轴中拖拽调整节点顺序，点击「生成工作流」<br />
            <em>✨ 坐标使用相对窗口定位，不同分辨率下均可复现</em>
          </Typography>
          <Typography variant="body2" paragraph>
            <strong>方式二：手动标注</strong><br />
            1. 点击「打开视频」加载外部录制的视频文件<br />
            2. 播放视频，在关键操作帧暂停<br />
            3. 点击「添加节点」选择对应的操作类型
          </Typography>
          <Typography variant="subtitle2" fontWeight={700} gutterBottom>快捷键</Typography>
          <Box component="table" sx={{ width: '100%', '& td': { py: 0.5, px: 1, fontSize: 13 }, '& td:first-of-type': { fontWeight: 600, width: 120 } }}>
            <tbody>
              <tr><td>Space</td><td>播放 / 暂停</td></tr>
              <tr><td>← / →</td><td>上一帧 / 下一帧</td></tr>
              <tr><td>Shift + ← / →</td><td>快退 / 快进 5 秒</td></tr>
              <tr><td>A</td><td>在当前帧添加节点</td></tr>
              <tr><td>Escape</td><td>录制中按此键停止录制（全局有效）</td></tr>
            </tbody>
          </Box>
          <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 2 }} gutterBottom>支持的视频格式</Typography>
          <Typography variant="body2">
            MP4, WebM, MOV (浏览器原生支持的视频格式)
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHelpOpen(false)}>知道了</Button>
        </DialogActions>
      </Dialog>

      {/* ===== 录制结果摘要对话框 ===== */}
      <Dialog open={recordingSummaryOpen} onClose={() => setRecordingSummaryOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, textAlign: 'center', pb: 1 }}>
          🎉 录制完成
        </DialogTitle>
        <DialogContent>
          {recordingSummary && (
            <Box sx={{ textAlign: 'center' }}>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, my: 2 }}>
                <Box>
                  <Typography variant="h4" fontWeight={700} color="primary.main">
                    {recordingSummary.nodeCount}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">操作节点</Typography>
                </Box>
                <Box>
                  <Typography variant="h4" fontWeight={700} color="text.primary">
                    {recordingSummary.totalEvents}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">原始事件</Typography>
                </Box>
                <Box>
                  <Typography variant="h4" fontWeight={700} color="text.primary">
                    {recordingSummary.duration.toFixed(1)}s
                  </Typography>
                  <Typography variant="caption" color="text.secondary">录制时长</Typography>
                </Box>
              </Box>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1, textAlign: 'left' }}>
                节点类型分布
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, justifyContent: 'center' }}>
                {Object.entries(recordingSummary.nodeTypes).map(([type, count]) => {
                  const pal = paletteItems.find(p => p.type === type);
                  return (
                    <Chip
                      key={type}
                      label={`${pal?.label || type} ×${count}`}
                      size="small"
                      sx={{ bgcolor: alpha(pal?.color || '#666', 0.15), color: pal?.color || 'text.primary', fontWeight: 600 }}
                    />
                  );
                })}
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontSize: 12 }}>
                提示：尾部 0.6 秒的事件已自动过滤（停止按钮点击）。你可以在时间轴中编辑或拖拽调整节点顺序。
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button onClick={() => setRecordingSummaryOpen(false)}>继续编辑</Button>
          <Button
            variant="contained"
            onClick={() => { setRecordingSummaryOpen(false); handleOpenGenerateDialog(); }}
            disabled={annotatedNodes.length === 0}
            startIcon={<WorkflowIcon />}
          >
            直接生成工作流
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===== Snackbar ===== */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snack.severity}
          variant="filled"
          onClose={() => setSnack(prev => ({ ...prev, open: false }))}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

// ============ 添加节点对话框组件 ============

function AddNodeDialog({
  open,
  onClose,
  onConfirm,
  frameThumbnail,
  timestamp,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (nodeType: string, label: string, params: Record<string, unknown>) => void;
  frameThumbnail: string;
  timestamp: number;
}) {
  const [selectedType, setSelectedType] = useState<string>('');
  const [label, setLabel] = useState('');
  const [params, setParams] = useState<Record<string, unknown>>({});

  // 重置状态
  useEffect(() => {
    if (open) {
      setSelectedType('');
      setLabel('');
      setParams({});
    }
  }, [open]);

  // 选择类型后自动填写标签
  const handleTypeSelect = (type: string) => {
    setSelectedType(type);
    const palItem = paletteItems.find(p => p.type === type);
    if (palItem && !label) {
      setLabel(palItem.label);
    }
    setParams({});
  };

  const handleConfirm = () => {
    if (!selectedType) return;
    onConfirm(selectedType, label || paletteItems.find(p => p.type === selectedType)?.label || selectedType, params);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        <AddNodeIcon sx={{ mr: 1, verticalAlign: 'middle', color: 'primary.main' }} />
        添加操作节点
        <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
          时刻: {formatTime(timestamp)}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Box sx={{ display: 'flex', gap: 3 }}>
          {/* 左侧：帧预览 + 类型选择 */}
          <Box sx={{ flex: 1 }}>
            {/* 帧预览 */}
            {frameThumbnail && (
              <Box sx={{
                mb: 2, borderRadius: 1, overflow: 'hidden',
                border: '1px solid', borderColor: 'divider',
              }}>
                <Box
                  component="img"
                  src={frameThumbnail}
                  sx={{ width: '100%', display: 'block' }}
                />
              </Box>
            )}

            {/* 节点类型选择 */}
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              选择操作类型
            </Typography>
            {Object.entries(paletteByCategory).map(([category, items]) => (
              <Box key={category} sx={{ mb: 1.5 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 0.5, display: 'block' }}>
                  {category}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {items.map(item => (
                    <Chip
                      key={item.type}
                      icon={item.icon}
                      label={item.label}
                      size="small"
                      variant={selectedType === item.type ? 'filled' : 'outlined'}
                      onClick={() => handleTypeSelect(item.type)}
                      sx={{
                        cursor: 'pointer',
                        ...(selectedType === item.type
                          ? { bgcolor: item.color, color: 'white', '& .MuiChip-icon': { color: 'white' } }
                          : { borderColor: item.color, color: item.color, '& .MuiChip-icon': { color: item.color } }),
                      }}
                    />
                  ))}
                </Box>
              </Box>
            ))}
          </Box>

          {/* 右侧：参数配置 */}
          <Box sx={{ width: 280 }}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              节点配置
            </Typography>
            <TextField
              label="节点名称"
              size="small"
              fullWidth
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              sx={{ mb: 2 }}
              placeholder={paletteItems.find(p => p.type === selectedType)?.label || '请输入名称'}
            />
            {selectedType && (
              <NodeParamEditor
                nodeType={selectedType}
                params={params}
                onChange={setParams}
              />
            )}
            {!selectedType && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                ← 请先选择操作类型
              </Typography>
            )}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>取消</Button>
        <Button
          variant="contained"
          onClick={handleConfirm}
          disabled={!selectedType}
          startIcon={<AddNodeIcon />}
        >
          添加节点
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ============ 节点参数编辑器 (精简版，复用 WorkflowEditor 逻辑) ============

function NodeParamEditor({
  nodeType,
  params,
  onChange,
}: {
  nodeType: string;
  params: Record<string, unknown>;
  onChange: (params: Record<string, unknown>) => void;
}) {
  const handleChange = (key: string, value: unknown) => {
    onChange({ ...params, [key]: value });
  };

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
            value={params.x ?? ''}
            onChange={(e) => handleChange('x', parseInt(e.target.value) || 0)}
            sx={{ mb: 1.5 }}
          />
          <TextField
            label="Y 坐标"
            type="number"
            size="small"
            fullWidth
            value={params.y ?? ''}
            onChange={(e) => handleChange('y', parseInt(e.target.value) || 0)}
            sx={{ mb: 1.5 }}
          />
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
          value={params.text ?? ''}
          onChange={(e) => handleChange('text', e.target.value)}
          sx={{ mb: 1.5 }}
        />
      );

    case 'hotkey':
      return (
        <TextField
          label="快捷键 (逗号分隔，如 ctrl,c)"
          size="small"
          fullWidth
          value={((params.keys as string[]) || []).join(',')}
          onChange={(e) => handleChange('keys', e.target.value.split(',').map(s => s.trim()))}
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
          value={params.seconds ?? 1}
          onChange={(e) => handleChange('seconds', parseFloat(e.target.value) || 1)}
          sx={{ mb: 1.5 }}
        />
      );

    case 'openApp':
      return (
        <TextField
          label="应用路径"
          size="small"
          fullWidth
          value={params.app_path ?? ''}
          onChange={(e) => handleChange('app_path', e.target.value)}
          placeholder="/Applications/Safari.app"
          sx={{ mb: 1.5 }}
        />
      );

    case 'mouseMove':
      return (
        <>
          <TextField
            label="X 坐标"
            type="number"
            size="small"
            fullWidth
            value={params.x ?? ''}
            onChange={(e) => handleChange('x', parseInt(e.target.value) || 0)}
            sx={{ mb: 1.5 }}
          />
          <TextField
            label="Y 坐标"
            type="number"
            size="small"
            fullWidth
            value={params.y ?? ''}
            onChange={(e) => handleChange('y', parseInt(e.target.value) || 0)}
            sx={{ mb: 1.5 }}
          />
        </>
      );

    case 'scroll':
      return (
        <TextField
          label="滚动量 (正向上，负向下)"
          type="number"
          size="small"
          fullWidth
          value={params.clicks ?? 3}
          onChange={(e) => handleChange('clicks', parseInt(e.target.value) || 0)}
          sx={{ mb: 1.5 }}
        />
      );

    case 'imageClick':
    case 'imageDoubleClick':
    case 'imageWait':
      return (
        <>
          <TextField
            label="元素名称"
            size="small"
            fullWidth
            value={params.element_name ?? ''}
            onChange={(e) => handleChange('element_name', e.target.value)}
            sx={{ mb: 1.5 }}
            placeholder="从元素库选择或输入名称"
          />
          <TextField
            label="匹配阈值 (0-1)"
            type="number"
            size="small"
            fullWidth
            value={params.threshold ?? 0.8}
            onChange={(e) => handleChange('threshold', parseFloat(e.target.value) || 0.8)}
            inputProps={{ step: 0.05, min: 0, max: 1 }}
            sx={{ mb: 1.5 }}
          />
          {nodeType === 'imageWait' && (
            <TextField
              label="等待超时 (秒)"
              type="number"
              size="small"
              fullWidth
              value={params.timeout ?? 30}
              onChange={(e) => handleChange('timeout', parseInt(e.target.value) || 30)}
              sx={{ mb: 1.5 }}
            />
          )}
        </>
      );

    case 'imageInput':
      return (
        <>
          <TextField
            label="元素名称"
            size="small"
            fullWidth
            value={params.element_name ?? ''}
            onChange={(e) => handleChange('element_name', e.target.value)}
            sx={{ mb: 1.5 }}
            placeholder="输入框图像元素名称"
          />
          <TextField
            label="输入文本"
            size="small"
            fullWidth
            value={params.text ?? ''}
            onChange={(e) => handleChange('text', e.target.value)}
            sx={{ mb: 1.5 }}
          />
          <TextField
            label="匹配阈值 (0-1)"
            type="number"
            size="small"
            fullWidth
            value={params.threshold ?? 0.8}
            onChange={(e) => handleChange('threshold', parseFloat(e.target.value) || 0.8)}
            inputProps={{ step: 0.05, min: 0, max: 1 }}
            sx={{ mb: 1.5 }}
          />
        </>
      );

    case 'relativeClick':
    case 'relativeDoubleClick':
    case 'relativeRightClick':
    case 'relativeInput':
      return (
        <>
          <TextField
            label="窗口标题关键词"
            size="small"
            fullWidth
            value={params.window_title ?? ''}
            onChange={(e) => handleChange('window_title', e.target.value)}
            sx={{ mb: 1.5 }}
          />
          <TextField
            label="相对 X (0~1)"
            type="number"
            size="small"
            fullWidth
            value={params.rel_x ?? 0.5}
            onChange={(e) => handleChange('rel_x', parseFloat(e.target.value) || 0)}
            inputProps={{ step: 0.05, min: 0, max: 1 }}
            sx={{ mb: 1.5 }}
          />
          <TextField
            label="相对 Y (0~1)"
            type="number"
            size="small"
            fullWidth
            value={params.rel_y ?? 0.5}
            onChange={(e) => handleChange('rel_y', parseFloat(e.target.value) || 0)}
            inputProps={{ step: 0.05, min: 0, max: 1 }}
            sx={{ mb: 1.5 }}
          />
          {nodeType === 'relativeInput' && (
            <TextField
              label="输入文本"
              size="small"
              fullWidth
              value={params.text ?? ''}
              onChange={(e) => handleChange('text', e.target.value)}
              sx={{ mb: 1.5 }}
            />
          )}
        </>
      );

    case 'screenshot':
      return (
        <TextField
          label="文件名"
          size="small"
          fullWidth
          value={params.filename ?? ''}
          onChange={(e) => handleChange('filename', e.target.value)}
          placeholder="screenshot.png"
          sx={{ mb: 1.5 }}
        />
      );

    case 'condition':
      return (
        <TextField
          label="条件表达式"
          size="small"
          fullWidth
          value={params.condition ?? ''}
          onChange={(e) => handleChange('condition', e.target.value)}
          placeholder="如：count > 5"
          sx={{ mb: 1.5 }}
        />
      );

    case 'loop':
      return (
        <TextField
          label="循环次数"
          type="number"
          size="small"
          fullWidth
          value={params.count ?? 5}
          onChange={(e) => handleChange('count', parseInt(e.target.value) || 1)}
          sx={{ mb: 1.5 }}
        />
      );

    default:
      return (
        <Typography variant="body2" color="text.secondary">
          该节点类型暂无需配置参数
        </Typography>
      );
  }
}
