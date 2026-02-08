import { useState, useEffect, useCallback } from 'react';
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
  Switch,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Stack,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  InboxOutlined as EmptyIcon,
  Schedule as SchedulePickerIcon,
} from '@mui/icons-material';
import { scheduleApi, workflowApi, agentApi, Agent } from '../api';
import CronPicker from '../components/CronPicker';
import dayjs from 'dayjs';

/* ------------------------------------------------------------------ */
/*  类型定义                                                           */
/* ------------------------------------------------------------------ */

interface Schedule {
  id: string;
  name: string;
  workflow_id: string;
  workflow_name: string;
  cron_expression: string;
  is_active: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
  description: string | null;
  agent_id: string | null;
  agent_name: string;
}

interface Workflow {
  id: string;
  name: string;
}

interface FormData {
  name: string;
  description: string;
  workflow_id: string;
  cron_expression: string;
  agent_id: string;
}

const EMPTY_FORM: FormData = {
  name: '',
  description: '',
  workflow_id: '',
  cron_expression: '',
  agent_id: '',
};

/* ------------------------------------------------------------------ */
/*  主组件                                                             */
/* ------------------------------------------------------------------ */

export default function Schedules() {
  /* ---- state ---------------------------------------------------- */
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(false);

  // 创建/编辑对话框
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // 删除确认对话框
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingName, setDeletingName] = useState('');

  // 通知
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info' | 'warning';
  }>({ open: false, message: '', severity: 'success' });

  // Cron 选择器
  const [cronPickerOpen, setCronPickerOpen] = useState(false);

  /* ---- helpers -------------------------------------------------- */

  const showMsg = useCallback(
    (message: string, severity: 'success' | 'error' | 'info' | 'warning' = 'success') => {
      setSnackbar({ open: true, message, severity });
    },
    [],
  );

  const formatTime = (value: string | null) => {
    if (!value) return '-';
    return dayjs(value).format('YYYY-MM-DD HH:mm:ss');
  };

  /* ---- 数据加载 -------------------------------------------------- */

  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await scheduleApi.list();
      const list: Schedule[] = Array.isArray(res.data)
        ? res.data
        : res.data?.data ?? [];
      setSchedules(list);
    } catch {
      showMsg('加载定时任务失败', 'error');
    } finally {
      setLoading(false);
    }
  }, [showMsg]);

  const fetchWorkflows = useCallback(async () => {
    try {
      const res = await workflowApi.list();
      const list: Workflow[] = Array.isArray(res.data)
        ? res.data
        : res.data?.data ?? [];
      setWorkflows(list);
    } catch {
      // 忽略工作流加载错误
    }
  }, []);

  const fetchAgents = useCallback(async () => {
    try {
      const res = await agentApi.list();
      // 只显示已激活的 Agent
      setAgents((res.data || []).filter((a: Agent) => a.is_active));
    } catch {
      // 忽略
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
    fetchWorkflows();
    fetchAgents();
  }, [fetchSchedules, fetchWorkflows, fetchAgents]);

  /* ---- 切换启用状态 ---------------------------------------------- */

  const handleToggle = async (id: string) => {
    try {
      await scheduleApi.toggle(id);
      setSchedules((prev) =>
        prev.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s)),
      );
      showMsg('状态已更新');
    } catch {
      showMsg('切换状态失败', 'error');
    }
  };

  /* ---- 创建/编辑 ------------------------------------------------ */

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (schedule: Schedule) => {
    setEditingId(schedule.id);
    setForm({
      name: schedule.name,
      description: schedule.description ?? '',
      workflow_id: schedule.workflow_id,
      cron_expression: schedule.cron_expression,
      agent_id: schedule.agent_id ?? '',
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.workflow_id || !form.cron_expression.trim()) {
      showMsg('请填写必要字段', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const submitData = {
        ...form,
        agent_id: form.agent_id || null,
      };
      if (editingId) {
        await scheduleApi.update(editingId, submitData);
        showMsg('定时任务已更新');
      } else {
        await scheduleApi.create(submitData);
        showMsg('定时任务已创建');
      }
      closeDialog();
      fetchSchedules();
    } catch {
      showMsg(editingId ? '更新失败' : '创建失败', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  /* ---- 删除 ----------------------------------------------------- */

  const openDelete = (id: string, name: string) => {
    setDeletingId(id);
    setDeletingName(name);
    setDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await scheduleApi.delete(deletingId);
      showMsg('定时任务已删除');
      setDeleteOpen(false);
      setDeletingId(null);
      fetchSchedules();
    } catch {
      showMsg('删除失败', 'error');
    }
  };

  /* ---- render --------------------------------------------------- */

  return (
    <Box>
      {/* 顶部 loading */}
      {loading && <LinearProgress sx={{ mb: 2 }} />}

      {/* 标题栏 */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            定时任务
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            管理流程的自动执行计划
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openCreate}
        >
          新建任务
        </Button>
      </Box>

      {/* 表格 */}
      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>任务名称</TableCell>
              <TableCell>关联流程</TableCell>
              <TableCell>执行节点</TableCell>
              <TableCell>Cron 表达式</TableCell>
              <TableCell align="center">启用状态</TableCell>
              <TableCell>下次执行</TableCell>
              <TableCell>上次执行</TableCell>
              <TableCell align="center">操作</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {schedules.length === 0 && !loading ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                  <EmptyIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography color="text.secondary">暂无定时任务</Typography>
                </TableCell>
              </TableRow>
            ) : (
              schedules.map((schedule) => (
                <TableRow key={schedule.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {schedule.name}
                    </Typography>
                    {schedule.description && (
                      <Typography variant="caption" color="text.secondary">
                        {schedule.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{schedule.workflow_name ?? '-'}</TableCell>
                  <TableCell>
                    {schedule.agent_name
                      ? <Chip label={schedule.agent_name} size="small" color="info" variant="outlined" />
                      : <Typography variant="body2" color="text.secondary">本机</Typography>}
                  </TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      sx={{ fontFamily: 'monospace' }}
                    >
                      {schedule.cron_expression}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Switch
                      size="small"
                      checked={schedule.is_active}
                      onChange={() => handleToggle(schedule.id)}
                    />
                  </TableCell>
                  <TableCell>
                    {schedule.next_run_at ? (
                      <Box>
                        <Typography variant="body2">
                          {dayjs(schedule.next_run_at).format('MM-DD HH:mm:ss')}
                        </Typography>
                        {schedule.is_active && dayjs(schedule.next_run_at).isAfter(dayjs()) && (
                          <Typography variant="caption" color="primary">
                            {(() => {
                              const diff = dayjs(schedule.next_run_at).diff(dayjs(), 'second');
                              if (diff < 60) return `${diff}s 后`;
                              if (diff < 3600) return `${Math.floor(diff / 60)}m 后`;
                              if (diff < 86400) return `${Math.floor(diff / 3600)}h ${Math.floor((diff % 3600) / 60)}m 后`;
                              return `${Math.floor(diff / 86400)}d 后`;
                            })()}
                          </Typography>
                        )}
                      </Box>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    {schedule.last_run_at ? (
                      <Tooltip title={dayjs(schedule.last_run_at).format('YYYY-MM-DD HH:mm:ss')} placement="top">
                        <span>{dayjs(schedule.last_run_at).fromNow()}</span>
                      </Tooltip>
                    ) : '-'}
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="编辑">
                      <IconButton size="small" onClick={() => openEdit(schedule)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="删除">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => openDelete(schedule.id, schedule.name)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* ---- 创建 / 编辑对话框 ------------------------------------ */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? '编辑定时任务' : '新建定时任务'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="任务名称"
              fullWidth
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />

            <TextField
              label="描述"
              fullWidth
              multiline
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />

            <FormControl fullWidth required>
              <InputLabel id="workflow-select-label">关联流程</InputLabel>
              <Select
                labelId="workflow-select-label"
                label="关联流程"
                value={form.workflow_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, workflow_id: e.target.value as string }))
                }
              >
                {workflows.map((w) => (
                  <MenuItem key={w.id} value={w.id}>
                    {w.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel id="agent-select-label">执行节点</InputLabel>
              <Select
                labelId="agent-select-label"
                label="执行节点"
                value={form.agent_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, agent_id: e.target.value as string }))
                }
              >
                <MenuItem value="">
                  <em>本机执行</em>
                </MenuItem>
                {agents.filter(a => a.is_active).map((a) => (
                  <MenuItem key={a.id} value={a.id}>
                    {a.name} ({a.host}:{a.port})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Cron表达式"
              fullWidth
              required
              value={form.cron_expression}
              onChange={(e) =>
                setForm((f) => ({ ...f, cron_expression: e.target.value }))
              }
              helperText="例如: 0 9 * * * (每天9点)"
              InputProps={{
                sx: { fontFamily: 'monospace' },
                endAdornment: (
                  <Tooltip title="打开 Cron 可视化配置">
                    <IconButton onClick={() => setCronPickerOpen(true)} edge="end">
                      <SchedulePickerIcon />
                    </IconButton>
                  </Tooltip>
                ),
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>取消</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? '提交中...' : editingId ? '保存' : '创建'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---- 删除确认对话框 ---------------------------------------- */}
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent>
          <Typography>
            确定要删除定时任务 <strong>{deletingName}</strong> 吗？此操作不可撤销。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>取消</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>
            删除
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---- Cron 可视化选择器 ------------------------------------ */}
      <CronPicker
        open={cronPickerOpen}
        value={form.cron_expression}
        onConfirm={(cron) => {
          setForm((f) => ({ ...f, cron_expression: cron }));
          setCronPickerOpen(false);
        }}
        onClose={() => setCronPickerOpen(false)}
      />

      {/* ---- Snackbar 通知 ---------------------------------------- */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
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
