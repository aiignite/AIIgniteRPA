/**
 * AI 助手侧边栏组件
 * 包含三个标签页: 对话、助手管理、模型管理
 */
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  IconButton,
  TextField,
  Button,
  Tabs,
  Tab,
  Paper,
  Chip,
  Avatar,
  List,
  ListItemButton,
  ListItemText,
  ListItemAvatar,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  CircularProgress,
  Tooltip,
  Divider,
  Alert,
  InputAdornment,
} from '@mui/material';
import {
  Send as SendIcon,
  SmartToy as BotIcon,
  Psychology as AIIcon,
  Settings as SettingsIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  ContentCopy as CopyIcon,
  AutoFixHigh as MagicIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useAIStore } from '../store/aiStore';
import type { AIModelConfig, AIAssistantConfig, CanvasUpdate } from '../api';

// ============ 聊天面板 ============

function ChatPanel({
  getCanvasData,
  onApplyCanvasUpdate,
}: {
  getCanvasData: () => Record<string, unknown>;
  onApplyCanvasUpdate: (update: CanvasUpdate) => void;
}) {
  const {
    messages,
    sending,
    pendingCanvasUpdate,
    activeAssistantId,
    assistants,
    sessions,
    activeSessionId,
    sendMessage,
    clearMessages,
    applyCanvasUpdate,
    dismissCanvasUpdate,
    fetchSessions,
    createSession,
    switchSession,
    deleteSession,
  } = useAIStore();

  const [input, setInput] = useState('');
  const [includeCanvas, setIncludeCanvas] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeAssistant = assistants.find((a) => a.id === activeAssistantId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 加载会话列表
  useEffect(() => {
    fetchSessions();
  }, [activeAssistantId, fetchSessions]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || sending) return;
    const content = input.trim();
    setInput('');
    const canvasData = includeCanvas ? getCanvasData() : undefined;
    await sendMessage(content, canvasData);
  }, [input, sending, includeCanvas, getCanvasData, sendMessage]);

  const handleApply = useCallback(() => {
    if (pendingCanvasUpdate) {
      onApplyCanvasUpdate(pendingCanvasUpdate);
      applyCanvasUpdate();
    }
  }, [pendingCanvasUpdate, onApplyCanvasUpdate, applyCanvasUpdate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Markdown 自定义组件 - 代码块高亮、复制
  const markdownComponents = useMemo(() => ({
    code({ className, children, ...props }: { className?: string; children?: React.ReactNode; [key: string]: unknown }) {
      const match = /language-(\w+)/.exec(className || '');
      const codeStr = String(children).replace(/\n$/, '');
      if (match) {
        return (
          <Box sx={{ position: 'relative', my: 1 }}>
            <Box sx={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              bgcolor: '#282c34', color: '#abb2bf', px: 1.5, py: 0.5,
              borderRadius: '6px 6px 0 0', fontSize: 12,
            }}>
              <span>{match[1]}</span>
              <IconButton
                size="small"
                onClick={() => navigator.clipboard.writeText(codeStr)}
                sx={{ color: '#abb2bf', p: 0.3, '&:hover': { color: '#fff' } }}
              >
                <CopyIcon sx={{ fontSize: 14 }} />
              </IconButton>
            </Box>
            <SyntaxHighlighter
              style={oneDark}
              language={match[1]}
              PreTag="div"
              customStyle={{ margin: 0, borderRadius: '0 0 6px 6px', fontSize: 12 }}
            >
              {codeStr}
            </SyntaxHighlighter>
          </Box>
        );
      }
      return (
        <Box
          component="code"
          sx={{
            bgcolor: 'action.hover', px: 0.6, py: 0.2, borderRadius: 0.5,
            fontSize: '0.85em', fontFamily: 'monospace',
          }}
          {...props}
        >
          {children}
        </Box>
      );
    },
    p({ children }: { children?: React.ReactNode }) {
      return <Typography variant="body2" sx={{ lineHeight: 1.7, mb: 0.8, '&:last-child': { mb: 0 } }}>{children}</Typography>;
    },
    li({ children }: { children?: React.ReactNode }) {
      return <Typography component="li" variant="body2" sx={{ lineHeight: 1.6 }}>{children}</Typography>;
    },
    h1({ children }: { children?: React.ReactNode }) {
      return <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 1, mb: 0.5 }}>{children}</Typography>;
    },
    h2({ children }: { children?: React.ReactNode }) {
      return <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 1, mb: 0.5 }}>{children}</Typography>;
    },
    h3({ children }: { children?: React.ReactNode }) {
      return <Typography variant="body2" fontWeight={700} sx={{ mt: 0.8, mb: 0.3 }}>{children}</Typography>;
    },
    table({ children }: { children?: React.ReactNode }) {
      return (
        <Box sx={{ overflowX: 'auto', my: 1 }}>
          <Box component="table" sx={{
            borderCollapse: 'collapse', fontSize: 12, width: '100%',
            '& th, & td': { border: '1px solid', borderColor: 'divider', px: 1, py: 0.5 },
            '& th': { bgcolor: 'action.hover', fontWeight: 600 },
          }}>
            {children}
          </Box>
        </Box>
      );
    },
    blockquote({ children }: { children?: React.ReactNode }) {
      return (
        <Box sx={{ borderLeft: 3, borderColor: 'primary.main', pl: 1.5, my: 1, color: 'text.secondary' }}>
          {children}
        </Box>
      );
    },
  }), []);

  // 渲染消息中的 canvas-update 块，过滤 <think> 思考内容
  const renderMessageContent = (content: string) => {
    // 移除 <think>...</think> 思考过程（qwq 等推理模型）
    let cleaned = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    // 如果正在流式输出，可能只有半个 <think> 标签（还没结束）
    if (sending && cleaned.startsWith('<think>')) {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={14} />
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            深度思考中...
          </Typography>
        </Box>
      );
    }
    // 移除残留的未闭合 <think> 标签
    cleaned = cleaned.replace(/<think>[\s\S]*$/g, '').trim();
    if (!cleaned) {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={14} />
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            深度思考中...
          </Typography>
        </Box>
      );
    }

    // 提取 canvas-update 块并用 Markdown 渲染其余内容
    const textWithoutCanvas = cleaned.replace(/```canvas-update[\s\S]*?```/g, '').trim();
    const hasCanvasBlock = /```canvas-update/.test(cleaned);

    return (
      <Box sx={{ '& > *:first-of-type': { mt: 0 } }}>
        {textWithoutCanvas && (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={markdownComponents as never}
          >
            {textWithoutCanvas}
          </ReactMarkdown>
        )}
        {hasCanvasBlock && pendingCanvasUpdate && (
          <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
            <Button
              size="small"
              variant="contained"
              startIcon={<MagicIcon />}
              onClick={handleApply}
              sx={{ fontSize: 12, textTransform: 'none' }}
            >
              应用到画布
            </Button>
            <Button
              size="small"
              variant="outlined"
              onClick={dismissCanvasUpdate}
              sx={{ fontSize: 12, textTransform: 'none' }}
            >
              忽略
            </Button>
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 助手信息 + 会话控制 */}
      <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: 14 }}>
            <BotIcon sx={{ fontSize: 16 }} />
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {activeAssistant?.name || '流程设计助手'}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {activeAssistant?.description || '帮助你设计 RPA 流程'}
            </Typography>
          </Box>
          <Tooltip title="新对话">
            <IconButton size="small" onClick={() => { clearMessages(); }}>
              <AddIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title={showHistory ? '关闭历史' : '历史会话'}>
            <IconButton size="small" onClick={() => setShowHistory(!showHistory)}>
              <RefreshIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* 历史会话列表 */}
      {showHistory && (
        <Box sx={{
          maxHeight: 200, overflow: 'auto', borderBottom: '1px solid', borderColor: 'divider',
          bgcolor: 'action.hover',
        }}>
          {sessions.length === 0 ? (
            <Typography variant="caption" sx={{ p: 2, display: 'block', textAlign: 'center', color: 'text.secondary' }}>
              暂无历史会话
            </Typography>
          ) : (
            <List dense disablePadding>
              {sessions.map((s) => (
                <ListItemButton
                  key={s.id}
                  selected={s.id === activeSessionId}
                  onClick={() => { switchSession(s.id); setShowHistory(false); }}
                  sx={{ py: 0.5, px: 2 }}
                >
                  <ListItemText
                    primary={s.title || '新对话'}
                    secondary={new Date(s.updated_at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    primaryTypographyProps={{ variant: 'body2', noWrap: true, fontSize: 13 }}
                    secondaryTypographyProps={{ variant: 'caption', fontSize: 11 }}
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      size="small"
                      onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                      sx={{ opacity: 0.5, '&:hover': { opacity: 1 } }}
                    >
                      <DeleteIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItemButton>
              ))}
            </List>
          )}
        </Box>
      )}

      {/* 消息列表 */}
      <Box sx={{ flex: 1, overflow: 'auto', px: 2, py: 1 }}>
        {messages.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
            <AIIcon sx={{ fontSize: 48, opacity: 0.3, mb: 1 }} />
            <Typography variant="body2" color="text.secondary">
              向 AI 助手描述你想要的流程
            </Typography>
            <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {[
                '帮我生成一个网页登录流程',
                '分析当前画布的流程结构',
                '优化现有流程的执行效率',
              ].map((hint) => (
                <Chip
                  key={hint}
                  label={hint}
                  size="small"
                  variant="outlined"
                  onClick={() => setInput(hint)}
                  sx={{ fontSize: 11, cursor: 'pointer' }}
                />
              ))}
            </Box>
          </Box>
        )}

        {messages.map((msg, idx) => {
          // 跳过流式输出的初始空占位消息（此时显示"思考中..."）
          if (sending && idx === messages.length - 1 && msg.role === 'assistant' && msg.content === '') {
            return null;
          }
          return (
          <Box
            key={idx}
            sx={{
              display: 'flex',
              mb: 1.5,
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              gap: 1,
            }}
          >
            <Avatar
              sx={{
                width: 26,
                height: 26,
                bgcolor: msg.role === 'user' ? '#6366f1' : '#10b981',
                fontSize: 12,
                flexShrink: 0,
                mt: 0.3,
              }}
            >
              {msg.role === 'user' ? '我' : <BotIcon sx={{ fontSize: 14 }} />}
            </Avatar>
            <Paper
              elevation={0}
              sx={{
                px: 1.5,
                py: 1,
                maxWidth: '85%',
                bgcolor: msg.role === 'user' ? 'primary.main' : 'action.hover',
                color: msg.role === 'user' ? 'white' : 'text.primary',
                borderRadius: 2,
                ...(msg.role === 'user'
                  ? { borderTopRightRadius: 4 }
                  : { borderTopLeftRadius: 4 }),
              }}
            >
              {renderMessageContent(msg.content)}
            </Paper>
          </Box>
          );
        })}

        {sending && messages.length > 0 && messages[messages.length - 1].content === '' && (
          <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
            <Avatar sx={{ width: 26, height: 26, bgcolor: '#10b981', fontSize: 12 }}>
              <BotIcon sx={{ fontSize: 14 }} />
            </Avatar>
            <Paper elevation={0} sx={{ px: 2, py: 1.5, bgcolor: 'action.hover', borderRadius: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={14} />
                <Typography variant="body2" color="text.secondary">
                  思考中...
                </Typography>
              </Box>
            </Paper>
          </Box>
        )}

        <div ref={messagesEndRef} />
      </Box>

      {/* 输入区域 */}
      <Box sx={{ p: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
          <Chip
            icon={includeCanvas ? <CheckIcon sx={{ fontSize: '14px !important' }} /> : undefined}
            label="附带画布数据"
            size="small"
            variant={includeCanvas ? 'filled' : 'outlined'}
            color={includeCanvas ? 'primary' : 'default'}
            onClick={() => setIncludeCanvas(!includeCanvas)}
            sx={{ fontSize: 11, height: 24 }}
          />
        </Box>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="描述你需要的流程..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            multiline
            maxRows={4}
            sx={{
              '& .MuiOutlinedInput-root': {
                fontSize: 13,
                borderRadius: 2,
              },
            }}
          />
          <IconButton
            color="primary"
            onClick={handleSend}
            disabled={!input.trim() || sending}
            sx={{ alignSelf: 'flex-end' }}
          >
            <SendIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
}

// ============ 助手管理面板 ============

function AssistantsPanel() {
  const {
    assistants,
    models,
    activeAssistantId,
    fetchAssistants,
    addAssistant,
    updateAssistant,
    removeAssistant,
    setActiveAssistant,
  } = useAIStore();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    model_id: '',
    system_prompt: '',
    temperature: 0.7,
    max_tokens: 4096,
  });

  useEffect(() => {
    fetchAssistants();
  }, [fetchAssistants]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: '', description: '', model_id: models[0]?.id || '', system_prompt: '', temperature: 0.7, max_tokens: 4096 });
    setDialogOpen(true);
  };

  const openEdit = (a: AIAssistantConfig) => {
    setEditingId(a.id);
    setForm({
      name: a.name,
      description: a.description,
      model_id: a.model_id,
      system_prompt: a.system_prompt,
      temperature: a.temperature,
      max_tokens: a.max_tokens,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (editingId) {
      await updateAssistant(editingId, form);
    } else {
      await addAssistant(form);
    }
    setDialogOpen(false);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="body2" fontWeight={600}>助手列表</Typography>
        <IconButton size="small" onClick={openCreate}>
          <AddIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>

      <List sx={{ flex: 1, overflow: 'auto', py: 0 }}>
        {assistants.map((a) => (
          <ListItemButton
            key={a.id}
            selected={a.id === activeAssistantId}
            onClick={() => setActiveAssistant(a.id)}
            sx={{ py: 1.5, px: 2 }}
          >
            <ListItemAvatar sx={{ minWidth: 36 }}>
              <Avatar sx={{ width: 28, height: 28, bgcolor: a.id === activeAssistantId ? 'primary.main' : 'text.disabled', fontSize: 14 }}>
                <BotIcon sx={{ fontSize: 16 }} />
              </Avatar>
            </ListItemAvatar>
            <ListItemText
              primary={a.name}
              secondary={a.description || '无描述'}
              primaryTypographyProps={{ fontSize: 13, fontWeight: 600 }}
              secondaryTypographyProps={{ fontSize: 11, noWrap: true }}
            />
            <ListItemSecondaryAction>
              <IconButton edge="end" size="small" onClick={(e) => { e.stopPropagation(); openEdit(a); }}>
                <EditIcon sx={{ fontSize: 14 }} />
              </IconButton>
              {!a.is_default && (
                <IconButton edge="end" size="small" onClick={(e) => { e.stopPropagation(); removeAssistant(a.id); }}>
                  <DeleteIcon sx={{ fontSize: 14 }} />
                </IconButton>
              )}
            </ListItemSecondaryAction>
          </ListItemButton>
        ))}
      </List>

      {/* 编辑/新建对话框 */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600, fontSize: 16 }}>
          {editingId ? '编辑助手' : '新建助手'}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
          <TextField label="名称" size="small" fullWidth value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <TextField label="描述" size="small" fullWidth value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <FormControl fullWidth size="small">
            <InputLabel>关联模型</InputLabel>
            <Select label="关联模型" value={form.model_id} onChange={(e) => setForm({ ...form, model_id: e.target.value })}>
              {models.map((m) => (
                <MenuItem key={m.id} value={m.id}>{m.name} ({m.provider})</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Box>
            <Typography variant="caption" color="text.secondary">温度: {form.temperature}</Typography>
            <Slider
              value={form.temperature}
              onChange={(_, v) => setForm({ ...form, temperature: v as number })}
              min={0} max={1} step={0.1}
              size="small"
            />
          </Box>
          <TextField
            label="最大 Token"
            type="number"
            size="small"
            fullWidth
            value={form.max_tokens}
            onChange={(e) => setForm({ ...form, max_tokens: parseInt(e.target.value) || 4096 })}
          />
          <TextField
            label="系统提示词"
            size="small"
            fullWidth
            multiline
            rows={4}
            value={form.system_prompt}
            onChange={(e) => setForm({ ...form, system_prompt: e.target.value })}
            placeholder="留空则使用默认流程设计助手提示词"
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.name}>保存</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// ============ 模型管理面板 ============

function ModelsPanel() {
  const { models, fetchModels, addModel, updateModel, removeModel } = useAIStore();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({
    name: '',
    provider: 'openai' as AIModelConfig['provider'],
    api_key: '',
    base_url: '',
    model_id: '',
  });

  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  const providerDefaults: Record<string, { base_url: string; model_id: string }> = {
    anthropic: { base_url: 'https://api.anthropic.com', model_id: 'claude-sonnet-4-20250514' },
    openai: { base_url: 'https://api.openai.com/v1', model_id: 'gpt-4o' },
    ollama: { base_url: 'http://localhost:11434', model_id: 'llama3' },
    custom: { base_url: '', model_id: '' },
  };

  const providerLabels: Record<string, { label: string; color: string }> = {
    anthropic: { label: 'Anthropic', color: '#d97706' },
    openai: { label: 'OpenAI', color: '#10b981' },
    ollama: { label: 'Ollama', color: '#6366f1' },
    custom: { label: '自定义', color: '#64748b' },
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: '', provider: 'openai', api_key: '', base_url: 'https://api.openai.com/v1', model_id: 'gpt-4o' });
    setDialogOpen(true);
  };

  const openEdit = (m: AIModelConfig) => {
    setEditingId(m.id);
    setForm({ name: m.name, provider: m.provider, api_key: m.api_key, base_url: m.base_url, model_id: m.model_id });
    setDialogOpen(true);
  };

  const handleProviderChange = (provider: AIModelConfig['provider']) => {
    const defaults = providerDefaults[provider];
    setForm({ ...form, provider, base_url: defaults.base_url, model_id: defaults.model_id });
  };

  const handleSave = async () => {
    if (editingId) {
      await updateModel(editingId, form);
    } else {
      await addModel(form);
    }
    setDialogOpen(false);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="body2" fontWeight={600}>模型管理</Typography>
        <IconButton size="small" onClick={openCreate}>
          <AddIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>

      <List sx={{ flex: 1, overflow: 'auto', py: 0 }}>
        {models.map((m) => {
          const pInfo = providerLabels[m.provider] || providerLabels.custom;
          return (
            <ListItemButton key={m.id} sx={{ py: 1.5, px: 2 }} onClick={() => openEdit(m)}>
              <ListItemAvatar sx={{ minWidth: 36 }}>
                <Avatar sx={{ width: 28, height: 28, bgcolor: pInfo.color, fontSize: 10 }}>
                  {m.provider.substring(0, 2).toUpperCase()}
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={m.name}
                secondary={`${pInfo.label} · ${m.model_id}`}
                primaryTypographyProps={{ fontSize: 13, fontWeight: 600 }}
                secondaryTypographyProps={{ fontSize: 11 }}
              />
              <ListItemSecondaryAction>
                <IconButton edge="end" size="small" onClick={(e) => { e.stopPropagation(); removeModel(m.id); }}>
                  <DeleteIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItemButton>
          );
        })}
      </List>

      {/* 编辑/新建模型对话框 */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 600, fontSize: 16 }}>
          {editingId ? '编辑模型' : '添加模型'}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
          <TextField label="名称" size="small" fullWidth value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <FormControl fullWidth size="small">
            <InputLabel>提供商</InputLabel>
            <Select label="提供商" value={form.provider} onChange={(e) => handleProviderChange(e.target.value as AIModelConfig['provider'])}>
              <MenuItem value="anthropic">Anthropic</MenuItem>
              <MenuItem value="openai">OpenAI</MenuItem>
              <MenuItem value="ollama">Ollama (本地)</MenuItem>
              <MenuItem value="custom">自定义</MenuItem>
            </Select>
          </FormControl>
          <TextField label="模型标识" size="small" fullWidth value={form.model_id} onChange={(e) => setForm({ ...form, model_id: e.target.value })} placeholder="如 gpt-4o, claude-sonnet-4-20250514" />
          <TextField label="API 地址" size="small" fullWidth value={form.base_url} onChange={(e) => setForm({ ...form, base_url: e.target.value })} />
          {form.provider !== 'ollama' && (
            <TextField
              label="API Key"
              size="small"
              fullWidth
              type={showKeys[editingId || '__new__'] ? 'text' : 'password'}
              value={form.api_key}
              onChange={(e) => setForm({ ...form, api_key: e.target.value })}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowKeys({ ...showKeys, [editingId || '__new__']: !showKeys[editingId || '__new__'] })}
                    >
                      {showKeys[editingId || '__new__'] ? <VisibilityOffIcon sx={{ fontSize: 16 }} /> : <VisibilityIcon sx={{ fontSize: 16 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              placeholder="输入 API Key"
            />
          )}
          {form.provider === 'ollama' && (
            <Alert severity="info" sx={{ fontSize: 12 }}>
              Ollama 本地模型无需 API Key，请确保 Ollama 服务已启动。
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.name || !form.model_id}>保存</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// ============ 主组件 ============

interface AISidebarProps {
  getCanvasData: () => Record<string, unknown>;
  onApplyCanvasUpdate: (update: CanvasUpdate) => void;
}

export default function AISidebar({ getCanvasData, onApplyCanvasUpdate }: AISidebarProps) {
  const { panelOpen, activeTab, setActiveTab, togglePanel, fetchModels, fetchAssistants } = useAIStore();
  const [sidebarWidth, setSidebarWidth] = useState(380);
  const isDragging = useRef(false);

  // 初始加载
  useEffect(() => {
    fetchModels();
    fetchAssistants();
  }, [fetchModels, fetchAssistants]);

  // 拖拽调整宽度
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    const startX = e.clientX;
    const startWidth = sidebarWidth;

    const onMouseMove = (ev: MouseEvent) => {
      if (!isDragging.current) return;
      // 向左拖拽 = 增大宽度
      const newWidth = Math.max(300, Math.min(560, startWidth - (ev.clientX - startX)));
      setSidebarWidth(newWidth);
    };

    const onMouseUp = () => {
      isDragging.current = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [sidebarWidth]);

  return (
    <Box
      sx={{
        position: 'relative',
        zIndex: 10,
        width: panelOpen ? sidebarWidth : 0,
        minWidth: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'row',
        flexShrink: 0,
        overflow: 'hidden',
        transition: isDragging.current ? 'none' : 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* 左侧可拖拽的调整手柄 */}
      <Box
        onMouseDown={handleResizeStart}
        sx={{
          width: 4,
          cursor: 'col-resize',
          bgcolor: 'transparent',
          flexShrink: 0,
          borderLeft: '1px solid',
          borderColor: 'divider',
          '&:hover': { bgcolor: 'primary.main', opacity: 0.3 },
          transition: 'background-color 0.2s',
        }}
      />

      {/* 主面板内容 */}
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.paper',
        }}
      >
        {/* 顶部标签栏 + 关闭按钮 */}
        <Box sx={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            sx={{
              flex: 1,
              minHeight: 40,
              '& .MuiTab-root': {
                minHeight: 40,
                fontSize: 13,
                fontWeight: 600,
                textTransform: 'none',
                minWidth: 0,
                flex: 1,
              },
            }}
          >
            <Tab icon={<SendIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="对话" value="chat" />
            <Tab icon={<BotIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="助手" value="assistants" />
            <Tab icon={<SettingsIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="模型" value="models" />
          </Tabs>
          <Tooltip title="关闭 AI 助手">
            <IconButton size="small" onClick={togglePanel} sx={{ mr: 0.5, color: 'text.secondary' }}>
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>

        {/* 内容区 */}
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
          {activeTab === 'chat' && (
            <ChatPanel getCanvasData={getCanvasData} onApplyCanvasUpdate={onApplyCanvasUpdate} />
          )}
          {activeTab === 'assistants' && <AssistantsPanel />}
          {activeTab === 'models' && <ModelsPanel />}
        </Box>
      </Box>
    </Box>
  );
}
