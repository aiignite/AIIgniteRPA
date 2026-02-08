/**
 * 全局命令面板 — 通过 Ctrl+K / Cmd+K 唤起
 * 支持页面导航、流程搜索、快捷操作
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  TextField,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  InputAdornment,
  Typography,
  Box,
  Chip,
  useTheme,
  alpha,
} from '@mui/material';
import {
  Search as SearchIcon,
  Dashboard as DashboardIcon,
  AccountTree as WorkflowIcon,
  PlayCircleOutline as InstanceIcon,
  Schedule as ScheduleIcon,
  Description as LogIcon,
  CropFree as ElementIcon,
  Hub as AgentIcon,
  Settings as SettingsIcon,
  VideoFile as VideoIcon,
  Add as AddIcon,
  Keyboard as KeyboardIcon,
} from '@mui/icons-material';
import { workflowApi } from '../api';

/* ------------------------------------------------------------------ */
/*  类型 & 常量                                                        */
/* ------------------------------------------------------------------ */

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactElement;
  action: () => void;
  category: '导航' | '流程' | '操作';
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

/* ------------------------------------------------------------------ */
/*  组件                                                               */
/* ------------------------------------------------------------------ */

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<CommandItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [workflows, setWorkflows] = useState<Array<{ id: string; name: string; description: string }>>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const theme = useTheme();

  /* ---- 导航项 ---- */
  const navItems: CommandItem[] = [
    { id: 'nav-dashboard', label: '仪表盘', description: '查看总览数据', icon: <DashboardIcon />, action: () => navigate('/dashboard'), category: '导航' },
    { id: 'nav-workflows', label: '流程管理', description: '管理自动化流程', icon: <WorkflowIcon />, action: () => navigate('/workflows'), category: '导航' },
    { id: 'nav-instances', label: '运行实例', description: '查看执行记录', icon: <InstanceIcon />, action: () => navigate('/instances'), category: '导航' },
    { id: 'nav-agents', label: '执行节点', description: '管理 Agent 节点', icon: <AgentIcon />, action: () => navigate('/agents'), category: '导航' },
    { id: 'nav-schedules', label: '计划任务', description: '管理定时执行', icon: <ScheduleIcon />, action: () => navigate('/schedules'), category: '导航' },
    { id: 'nav-logs', label: '执行日志', description: '查看执行日志', icon: <LogIcon />, action: () => navigate('/logs'), category: '导航' },
    { id: 'nav-elements', label: '元素库', description: '管理页面元素', icon: <ElementIcon />, action: () => navigate('/elements'), category: '导航' },
    { id: 'nav-video', label: '录屏解析', description: '上传录屏自动生成流程', icon: <VideoIcon />, action: () => navigate('/video-analyzer'), category: '导航' },
    { id: 'nav-settings', label: '系统设置', description: '配置系统参数', icon: <SettingsIcon />, action: () => navigate('/settings'), category: '导航' },
  ];

  /* ---- 操作项 ---- */
  const actionItems: CommandItem[] = [
    { id: 'act-new-workflow', label: '新建流程', description: '创建新的自动化流程', icon: <AddIcon />, action: () => navigate('/workflows/new'), category: '操作' },
  ];

  /* ---- 加载流程列表 ---- */
  useEffect(() => {
    if (!open) return;
    workflowApi.list().then((res) => {
      const data = Array.isArray(res.data) ? res.data : (res.data as { items?: unknown[] })?.items || [];
      setWorkflows(data.map((w: Record<string, unknown>) => ({ id: w.id as string, name: w.name as string, description: (w.description || '') as string })));
    }).catch(() => {});
  }, [open]);

  /* ---- 搜索过滤 ---- */
  useEffect(() => {
    const q = query.toLowerCase().trim();

    const workflowItems: CommandItem[] = workflows
      .filter((w) => w.name.toLowerCase().includes(q) || w.description.toLowerCase().includes(q))
      .slice(0, 5)
      .map((w) => ({
        id: `wf-${w.id}`,
        label: w.name,
        description: w.description || '暂无描述',
        icon: <WorkflowIcon />,
        action: () => navigate(`/workflows/${w.id}/edit`),
        category: '流程' as const,
      }));

    const allItems = [
      ...actionItems.filter((i) => !q || i.label.toLowerCase().includes(q)),
      ...workflowItems,
      ...navItems.filter((i) => !q || i.label.toLowerCase().includes(q) || (i.description || '').toLowerCase().includes(q)),
    ];

    setItems(allItems);
    setSelectedIndex(0);
  }, [query, workflows]);

  /* ---- 键盘导航 ---- */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].action();
        onClose();
      }
    },
    [items, selectedIndex, onClose],
  );

  /* ---- 打开时自动聚焦 & 重置 ---- */
  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  /* ---- 分类渲染 ---- */
  const categories = ['操作', '流程', '导航'] as const;
  const groupedItems = categories
    .map((cat) => ({ cat, list: items.filter((i) => i.category === cat) }))
    .filter((g) => g.list.length > 0);

  let globalIdx = 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          mt: '12vh',
          borderRadius: 3,
          bgcolor: 'background.paper',
          backgroundImage: 'none',
          maxHeight: '60vh',
        },
      }}
      slotProps={{ backdrop: { sx: { bgcolor: alpha(theme.palette.common.black, 0.4), backdropFilter: 'blur(4px)' } } }}
      sx={{ '& .MuiDialog-container': { alignItems: 'flex-start' } }}
    >
      <DialogContent sx={{ p: 0 }}>
        {/* 搜索框 */}
        <TextField
          inputRef={inputRef}
          fullWidth
          placeholder="输入页面名称、流程名或操作..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          variant="standard"
          InputProps={{
            disableUnderline: true,
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'text.secondary', ml: 1 }} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <Chip
                  label="ESC"
                  size="small"
                  variant="outlined"
                  sx={{ fontSize: '0.7rem', height: 22, mr: 1 }}
                />
              </InputAdornment>
            ),
            sx: { py: 1.5, px: 1, fontSize: '1rem' },
          }}
        />

        <Box sx={{ borderTop: 1, borderColor: 'divider' }} />

        {/* 结果列表 */}
        {items.length > 0 ? (
          <List dense sx={{ py: 0.5, maxHeight: '45vh', overflow: 'auto' }}>
            {groupedItems.map((group) => (
              <Box key={group.cat}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ px: 2, pt: 1, pb: 0.5, display: 'block', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}
                >
                  {group.cat}
                </Typography>
                {group.list.map((item) => {
                  const idx = globalIdx++;
                  return (
                    <ListItemButton
                      key={item.id}
                      selected={idx === selectedIndex}
                      onClick={() => {
                        item.action();
                        onClose();
                      }}
                      sx={{
                        mx: 0.5,
                        borderRadius: 1.5,
                        py: 0.8,
                        '&.Mui-selected': {
                          bgcolor: alpha(theme.palette.primary.main, 0.1),
                        },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 36, color: idx === selectedIndex ? 'primary.main' : 'text.secondary' }}>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        secondary={item.description}
                        primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: idx === selectedIndex ? 600 : 400 }}
                        secondaryTypographyProps={{ fontSize: '0.75rem' }}
                      />
                      {item.category === '流程' && (
                        <Chip label="流程" size="small" variant="outlined" sx={{ fontSize: '0.7rem', height: 20 }} />
                      )}
                    </ListItemButton>
                  );
                })}
              </Box>
            ))}
          </List>
        ) : (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography color="text.secondary" variant="body2">
              没有匹配的结果
            </Typography>
          </Box>
        )}

        {/* 底部提示 */}
        <Box sx={{ borderTop: 1, borderColor: 'divider', px: 2, py: 1, display: 'flex', gap: 2, justifyContent: 'center' }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <KeyboardIcon sx={{ fontSize: 14 }} /> ↑↓ 导航
          </Typography>
          <Typography variant="caption" color="text.secondary">
            ↵ 确认
          </Typography>
          <Typography variant="caption" color="text.secondary">
            ESC 关闭
          </Typography>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
