import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Snackbar,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  TablePagination,
  Checkbox,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Visibility as ViewIcon,
  Delete as DeleteIcon,
  DeleteSweep as DeleteSweepIcon,
  Stop as StopIcon,
  InboxOutlined as EmptyIcon,
  Info as InfoIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  BugReport as DebugIcon,
  CheckCircle as SuccessIcon,
} from '@mui/icons-material';
import { instanceApi, logApi } from '../api';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';

dayjs.extend(duration);

/* ------------------------------------------------------------------ */
/*  工具函数                                                           */
/* ------------------------------------------------------------------ */

/** 格式化执行耗时 */
function formatDuration(startedAt: string | null, finishedAt: string | null): string {
  if (!startedAt) return '-';
  const start = dayjs(startedAt);
  const end = finishedAt ? dayjs(finishedAt) : dayjs();
  const diff = end.diff(start, 'second');
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ${diff % 60}s`;
  return `${Math.floor(diff / 3600)}h ${Math.floor((diff % 3600) / 60)}m`;
}

/* ------------------------------------------------------------------ */
/*  类型定义                                                           */
/* ------------------------------------------------------------------ */

interface Instance {
  id: string;
  workflow_name: string;
  agent_name?: string;
  status: 'running' | 'completed' | 'failed' | 'pending' | 'cancelled';
  progress: number;
  triggered_by: 'manual' | 'schedule' | 'api';
  started_at: string | null;
  finished_at: string | null;
  variables: Record<string, unknown> | null;
  error_message: string | null;
}

interface LogEntry {
  id: string;
  instance_id: string;
  node_id: string | null;
  node_name: string | null;
  action_type: string | null;
  level: string;
  message: string;
  details: Record<string, unknown>;
  screenshot_path: string | null;
  duration_ms: number;
  timestamp: string;
}

/* ------------------------------------------------------------------ */
/*  常量映射                                                           */
/* ------------------------------------------------------------------ */

type ChipColor = 'success' | 'info' | 'error' | 'warning' | 'default';

const STATUS_MAP: Record<string, { color: ChipColor; label: string }> = {
  completed: { color: 'success', label: '已完成' },
  running:   { color: 'info',    label: '运行中' },
  failed:    { color: 'error',   label: '失败' },
  pending:   { color: 'warning', label: '等待中' },
  cancelled: { color: 'default', label: '已取消' },
};

const TRIGGER_MAP: Record<string, string> = {
  manual:   '手动',
  schedule: '计划',
  api:      'API',
};

const LOG_LEVEL_ICON: Record<string, React.ReactElement> = {
  info:    <InfoIcon fontSize="small" color="info" />,
  warning: <WarningIcon fontSize="small" color="warning" />,
  error:   <ErrorIcon fontSize="small" color="error" />,
  debug:   <DebugIcon fontSize="small" color="action" />,
  success: <SuccessIcon fontSize="small" color="success" />,
};

/* ------------------------------------------------------------------ */
/*  组件                                                               */
/* ------------------------------------------------------------------ */

export default function Instances() {
  const navigate = useNavigate();
  /* ---- 状态 ---- */
  const [instances, setInstances] = useState<Instance[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // 日志对话框
  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [logDialogTitle, setLogDialogTitle] = useState('');
  const [logInstanceId, setLogInstanceId] = useState<string>('');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // 删除确认对话框
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Instance | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // 通知
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'info' });

  /* ---- 数据加载 ---- */
  const fetchInstances = useCallback(async () => {
    setLoading(true);
    try {
      const res = await instanceApi.list();
      setInstances(res.data?.data ?? res.data ?? []);
    } catch {
      showSnackbar('加载实例列表失败', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInstances();
  }, [fetchInstances]);

  // 当有运行中/待执行的实例时，每 3 秒自动刷新
  useEffect(() => {
    const hasActive = instances.some((i) => i.status === 'running' || i.status === 'pending');
    if (!hasActive) return;
    const timer = setInterval(() => {
      instanceApi.list().then((res) => {
        setInstances(res.data?.data ?? res.data ?? []);
      }).catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [instances]);

  /* ---- 工具函数 ---- */
  const showSnackbar = (message: string, severity: 'success' | 'error' | 'info') => {
    setSnackbar({ open: true, message, severity });
  };

  /* ---- 查看日志 ---- */
  const handleViewLogs = async (instance: Instance) => {
    setLogDialogTitle(`日志 - ${instance.workflow_name}`);
    setLogInstanceId(instance.id);
    setLogDialogOpen(true);
    setLogsLoading(true);
    setLogs([]);
    try {
      const res = await logApi.list({ instance_id: instance.id });
      setLogs(res.data?.data ?? res.data ?? []);
    } catch {
      showSnackbar('加载日志失败', 'error');
    } finally {
      setLogsLoading(false);
    }
  };

  /* ---- 停止实例 ---- */
  const handleStop = async (instance: Instance) => {
    try {
      await instanceApi.stop(instance.id);
      showSnackbar('已发送停止指令', 'success');
      fetchInstances();
    } catch {
      showSnackbar('停止实例失败', 'error');
    }
  };

  /* ---- 删除实例 ---- */
  const handleDeleteClick = (instance: Instance) => {
    setDeleteTarget(instance);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await instanceApi.delete(deleteTarget.id);
      showSnackbar('实例已删除', 'success');
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
      fetchInstances();
    } catch {
      showSnackbar('删除实例失败', 'error');
    }
  };

  /* ---- 批量删除 ---- */
  const handleBatchDelete = async () => {
    if (selected.size === 0) return;
    try {
      await instanceApi.batchDelete(Array.from(selected));
      showSnackbar(`已删除 ${selected.size} 个实例`, 'success');
      setSelected(new Set());
      fetchInstances();
    } catch {
      showSnackbar('批量删除失败', 'error');
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const filtered = statusFilter === 'all'
      ? instances
      : instances.filter((i) => i.status === statusFilter);
    const pageItems = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
    const allSelected = pageItems.every((i) => selected.has(i.id));
    setSelected((prev) => {
      const next = new Set(prev);
      pageItems.forEach((i) => {
        if (allSelected) next.delete(i.id);
        else next.add(i.id);
      });
      return next;
    });
  };

  /* ---- 渲染 ---- */
  return (
    <Box>
      {/* 顶部加载条 */}
      {loading && <LinearProgress sx={{ mb: 1 }} />}

      {/* 头部 */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="h4" fontWeight={700}>
              运行实例
            </Typography>
            {instances.length > 0 && (
              <Chip label={`${instances.length} 条`} size="small" color="primary" variant="outlined" />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            查看和管理流程执行实例
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          {selected.size > 0 && (
            <Button
              size="small"
              color="error"
              variant="outlined"
              startIcon={<DeleteSweepIcon />}
              onClick={handleBatchDelete}
            >
              删除选中 ({selected.size})
            </Button>
          )}
          <Tooltip title="刷新">
            <IconButton onClick={fetchInstances} color="primary">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* 状态筛选 */}
      <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        {[
          { key: 'all', label: '全部' },
          { key: 'running', label: '运行中', color: 'info' as const },
          { key: 'completed', label: '已完成', color: 'success' as const },
          { key: 'failed', label: '失败', color: 'error' as const },
          { key: 'pending', label: '等待中', color: 'warning' as const },
          { key: 'cancelled', label: '已取消', color: 'default' as const },
        ].map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            color={statusFilter === f.key ? (f.color || 'primary') : 'default'}
            variant={statusFilter === f.key ? 'filled' : 'outlined'}
            onClick={() => { setStatusFilter(f.key); setPage(0); }}
            clickable
            size="small"
          />
        ))}
      </Box>

      {/* 表格 */}
      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  size="small"
                  onChange={toggleSelectAll}
                  checked={(() => {
                    const filtered = statusFilter === 'all'
                      ? instances
                      : instances.filter((i) => i.status === statusFilter);
                    const pageItems = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
                    return pageItems.length > 0 && pageItems.every((i) => selected.has(i.id));
                  })()}
                />
              </TableCell>
              <TableCell>流程名称</TableCell>
              <TableCell>执行节点</TableCell>
              <TableCell>状态</TableCell>
              <TableCell sx={{ minWidth: 180 }}>进度</TableCell>
              <TableCell>触发方式</TableCell>
              <TableCell>开始时间</TableCell>
              <TableCell>耗时</TableCell>
              <TableCell align="right">操作</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(() => {
              const filtered = statusFilter === 'all'
                ? instances
                : instances.filter((i) => i.status === statusFilter);
              if (!loading && filtered.length === 0) {
                return (
                  <TableRow>
                    <TableCell colSpan={9}>
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          py: 6,
                        }}
                      >
                        <EmptyIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                        <Typography color="text.secondary">
                          {statusFilter === 'all' ? '暂无运行实例' : `暂无${STATUS_MAP[statusFilter]?.label || ''}实例`}
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              }
              return filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((inst) => {
              const statusCfg = STATUS_MAP[inst.status] ?? {
                color: 'default' as ChipColor,
                label: inst.status,
              };

              return (
                <TableRow key={inst.id} hover selected={selected.has(inst.id)}>
                  {/* 选择框 */}
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      checked={selected.has(inst.id)}
                      onChange={() => toggleSelect(inst.id)}
                    />
                  </TableCell>
                  {/* 流程名称 */}
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {inst.workflow_name}
                    </Typography>
                  </TableCell>

                  {/* 执行节点 */}
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {inst.agent_name || '默认节点'}
                    </Typography>
                  </TableCell>

                  {/* 状态 */}
                  <TableCell>
                    <Chip
                      label={statusCfg.label}
                      color={statusCfg.color}
                      size="small"
                    />
                  </TableCell>

                  {/* 进度 */}
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={inst.progress ?? 0}
                        sx={{ flex: 1, height: 8, borderRadius: 4 }}
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 36 }}>
                        {inst.progress ?? 0}%
                      </Typography>
                    </Box>
                  </TableCell>

                  {/* 触发方式 */}
                  <TableCell>
                    <Chip
                      label={TRIGGER_MAP[inst.triggered_by] ?? inst.triggered_by}
                      variant="outlined"
                      size="small"
                    />
                  </TableCell>

                  {/* 开始时间 */}
                  <TableCell>
                    <Tooltip title={inst.started_at ? dayjs(inst.started_at).format('YYYY-MM-DD HH:mm:ss') : ''} placement="top">
                      <Typography variant="body2" color="text.secondary" sx={{ cursor: 'default' }}>
                        {inst.started_at
                          ? dayjs(inst.started_at).fromNow()
                          : '-'}
                      </Typography>
                    </Tooltip>
                  </TableCell>

                  {/* 耗时 */}
                  <TableCell>
                    <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      {formatDuration(inst.started_at, inst.finished_at)}
                    </Typography>
                  </TableCell>

                  {/* 操作 */}
                  <TableCell align="right">
                    <Tooltip title="查看日志">
                      <IconButton size="small" onClick={() => handleViewLogs(inst)}>
                        <ViewIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {(inst.status === 'running' || inst.status === 'pending') && (
                      <Tooltip title="停止">
                        <IconButton
                          size="small"
                          color="warning"
                          onClick={() => handleStop(inst)}
                        >
                          <StopIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="删除">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteClick(inst)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            });
            })()}
          </TableBody>
        </Table>
        {(() => {
          const filtered = statusFilter === 'all'
            ? instances
            : instances.filter((i) => i.status === statusFilter);
          return filtered.length > 0 ? (
            <TablePagination
              component="div"
              count={filtered.length}
              page={page}
              onPageChange={(_, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[10, 25, 50]}
            labelRowsPerPage="每页行数"
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} / 共 ${count}`}
          />
          ) : null;
        })()}
      </TableContainer>

      {/* ---- 日志对话框 ---- */}
      <Dialog
        open={logDialogOpen}
        onClose={() => setLogDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>{logDialogTitle}</DialogTitle>
        <DialogContent dividers>
          {logsLoading && <LinearProgress sx={{ mb: 2 }} />}
          {!logsLoading && logs.length === 0 && (
            <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
              暂无日志记录
            </Typography>
          )}
          {logs.length > 0 && (
            <List dense disablePadding>
              {logs.map((log) => (
                <ListItem key={log.id} divider>
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    {LOG_LEVEL_ICON[log.level] ?? <InfoIcon fontSize="small" />}
                  </ListItemIcon>
                  <ListItemText
                    primary={log.message}
                    secondary={dayjs(log.timestamp).format('HH:mm:ss.SSS')}
                    primaryTypographyProps={{ variant: 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            size="small"
            onClick={() => {
              setLogDialogOpen(false);
              navigate(`/logs?instance_id=${logInstanceId}`);
            }}
          >
            在日志页查看详情
          </Button>
          <Button onClick={() => setLogDialogOpen(false)}>关闭</Button>
        </DialogActions>
      </Dialog>

      {/* ---- 删除确认对话框 ---- */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent>
          <Typography>
            确定要删除实例 <strong>{deleteTarget?.workflow_name}</strong> 吗？此操作不可撤销。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>取消</Button>
          <Button color="error" variant="contained" onClick={handleDeleteConfirm}>
            删除
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---- Snackbar 通知 ---- */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
