import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  IconButton,
  TextField,
  InputAdornment,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Menu,
  MenuItem,
  CircularProgress,
  Alert,
  Snackbar,
  Select,
  FormControl,
  InputLabel,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  MoreVert as MoreIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  PlayArrow as PlayIcon,
  AccountTree as TreeIcon,
  FileDownload as ExportIcon,
  FileUpload as ImportIcon,
  VideoFile as VideoIcon,
  Archive as ArchiveIcon,
  Unarchive as UnarchiveIcon,
} from '@mui/icons-material';
import { workflowApi, instanceApi, agentApi, Agent } from '../api';
import { useTheme, alpha } from '@mui/material/styles';
import dayjs from 'dayjs';

interface Workflow {
  id: string;
  name: string;
  description: string;
  status: string;
  node_count: number;
  run_count: number;
  last_run_status: string | null;
  last_run_at: string | null;
  tags: string[];
  updated_at: string;
}

const statusChipProps: Record<string, { color: 'success' | 'warning' | 'default'; label: string }> = {
  active: { color: 'success', label: '活跃' },
  draft: { color: 'warning', label: '草稿' },
  archived: { color: 'default', label: '归档' },
};

export default function Workflows() {
  const navigate = useNavigate();
  const theme = useTheme();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [createDialog, setCreateDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });
  const [agents, setAgents] = useState<Agent[]>([]);
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [runTargetId, setRunTargetId] = useState<string | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [runSubmitting, setRunSubmitting] = useState(false);

  // 状态筛选 & 排序
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('updated');

  // 搜索防抖
  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(value);
    }, 300);
  }, []);

  useEffect(() => {
    loadWorkflows();
  }, [debouncedSearch]);

  const loadWorkflows = async () => {
    try {
      const res = await workflowApi.list({ search: debouncedSearch || undefined });
      setWorkflows(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      const res = await workflowApi.create({
        name: newName,
        description: newDesc,
        nodes_data: [
          {
            id: 'start-1',
            type: 'start',
            position: { x: 250, y: 50 },
            data: { label: '开始' },
          },
          {
            id: 'end-1',
            type: 'end',
            position: { x: 250, y: 400 },
            data: { label: '结束' },
          },
        ],
        edges_data: [],
      });
      setCreateDialog(false);
      setNewName('');
      setNewDesc('');
      navigate(`/workflows/${res.data.id}/edit`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRun = async (id: string) => {
    setRunTargetId(id);
    setRunDialogOpen(true);
    if (agents.length === 0) {
      try {
        const res = await agentApi.list();
        setAgents(res.data || []);
      } catch {
        setAgents([]);
      }
    }
  };

  const handleConfirmRun = async () => {
    if (!runTargetId) return;
    setRunSubmitting(true);
    try {
      await instanceApi.create({
        workflow_id: runTargetId,
        triggered_by: 'manual',
        agent_id: selectedAgentId || undefined,
      });
      setRunDialogOpen(false);
      setSelectedAgentId('');
      navigate('/instances');
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: '启动失败', severity: 'error' });
    } finally {
      setRunSubmitting(false);
    }
  };

  const handleDuplicate = async () => {
    if (!selectedId) return;
    try {
      const res = await workflowApi.duplicate(selectedId);
      setSnackbar({ open: true, message: `已复制为「${res.data.name}」`, severity: 'success' });
      loadWorkflows();
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: '复制流程失败', severity: 'error' });
    }
    setAnchorEl(null);
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedId) return;
    const labels: Record<string, string> = { active: '已激活', draft: '已设为草稿', archived: '已归档' };
    try {
      await workflowApi.update(selectedId, { status: newStatus });
      setSnackbar({ open: true, message: labels[newStatus] || '状态已更新', severity: 'success' });
      loadWorkflows();
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: '状态更新失败', severity: 'error' });
    }
    setAnchorEl(null);
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    try {
      await workflowApi.delete(selectedId);
      setSnackbar({ open: true, message: '流程已删除', severity: 'success' });
      loadWorkflows();
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: '删除失败', severity: 'error' });
    }
    setDeleteDialog(false);
    setAnchorEl(null);
  };

  const handleExport = async (id: string) => {
    try {
      const res = await workflowApi.exportWorkflow(id);
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${res.data.workflow?.name || 'workflow'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setSnackbar({ open: true, message: '流程导出成功', severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: '导出失败', severity: 'error' });
    }
    setAnchorEl(null);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        await workflowApi.importWorkflow(data);
        setSnackbar({ open: true, message: '流程导入成功', severity: 'success' });
        loadWorkflows();
      } catch {
        setSnackbar({ open: true, message: '导入失败，请检查文件格式', severity: 'error' });
      }
    };
    input.click();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="h4">流程管理</Typography>
            {workflows.length > 0 && (
              <Chip label={`${workflows.length} 个`} size="small" color="primary" variant="outlined" />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary">
            创建和管理自动化流程
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<VideoIcon />}
            onClick={() => navigate('/video-analyzer')}
          >
            录屏导入
          </Button>
          <Button
            variant="outlined"
            startIcon={<ImportIcon />}
            onClick={handleImport}
          >
            导入流程
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialog(true)}
            sx={{ px: 3 }}
          >
            新建流程
          </Button>
        </Box>
      </Box>

      {/* 搜索 + 筛选 + 排序 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          placeholder="搜索流程..."
          size="small"
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
          }}
          sx={{ width: 280 }}
        />
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          {[
            { key: 'all', label: '全部' },
            { key: 'active', label: '活跃' },
            { key: 'draft', label: '草稿' },
            { key: 'archived', label: '归档' },
          ].map(({ key, label }) => (
            <Chip
              key={key}
              label={label}
              size="small"
              variant={statusFilter === key ? 'filled' : 'outlined'}
              color={statusFilter === key ? 'primary' : 'default'}
              onClick={() => setStatusFilter(key)}
              sx={{ fontWeight: statusFilter === key ? 600 : 400 }}
            />
          ))}
        </Box>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>排序方式</InputLabel>
          <Select value={sortBy} label="排序方式" onChange={(e) => setSortBy(e.target.value)}>
            <MenuItem value="updated">最近更新</MenuItem>
            <MenuItem value="name">名称 A-Z</MenuItem>
            <MenuItem value="nodes">节点数</MenuItem>
            <MenuItem value="runs">执行次数</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
          <CircularProgress />
        </Box>
      ) : (
        (() => {
          // 筛选
          let filtered = statusFilter === 'all'
            ? workflows
            : workflows.filter((wf) => wf.status === statusFilter);
          // 排序
          filtered = [...filtered].sort((a, b) => {
            if (sortBy === 'name') return a.name.localeCompare(b.name);
            if (sortBy === 'nodes') return b.node_count - a.node_count;
            if (sortBy === 'runs') return (b.run_count || 0) - (a.run_count || 0);
            return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
          });
          return (
        <Grid container spacing={2.5}>
          {filtered.map((wf) => {
            const chip = statusChipProps[wf.status] || statusChipProps.draft;
            return (
              <Grid item xs={12} sm={6} md={4} key={wf.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    '&:hover': {
                      boxShadow: 6,
                      transform: 'translateY(-2px)',
                    },
                  }}
                  onClick={() => navigate(`/workflows/${wf.id}/edit`)}
                >
                  <CardContent sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Box
                          sx={{
                            bgcolor: alpha(theme.palette.primary.main, 0.08),
                            p: 0.8,
                            borderRadius: 2,
                            display: 'flex',
                          }}
                        >
                          <TreeIcon sx={{ color: theme.palette.primary.main, fontSize: 20 }} />
                        </Box>
                        <Typography variant="subtitle1" fontWeight={600} noWrap>
                          {wf.name}
                        </Typography>
                      </Box>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAnchorEl(e.currentTarget);
                          setSelectedId(wf.id);
                        }}
                      >
                        <MoreIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 1.5, minHeight: 40 }}
                    >
                      {wf.description || '暂无描述'}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Chip label={chip.label} color={chip.color} size="small" />
                      <Chip
                        label={`${wf.node_count} 个节点`}
                        size="small"
                        variant="outlined"
                      />
                      {(wf.run_count || 0) > 0 && (
                        <Chip
                          label={`执行 ${wf.run_count} 次`}
                          size="small"
                          variant="outlined"
                          color="info"
                        />
                      )}
                      {wf.last_run_status && (
                        <Chip
                          label={
                            wf.last_run_status === 'completed' ? '最近成功' :
                            wf.last_run_status === 'failed' ? '最近失败' :
                            wf.last_run_status === 'running' ? '运行中' : `最近: ${wf.last_run_status}`
                          }
                          size="small"
                          color={
                            wf.last_run_status === 'completed' ? 'success' :
                            wf.last_run_status === 'failed' ? 'error' :
                            wf.last_run_status === 'running' ? 'warning' : 'default'
                          }
                        />
                      )}
                      {wf.tags?.slice(0, 3).map((tag) => (
                        <Chip key={tag} label={tag} size="small" variant="outlined" sx={{ maxWidth: 80 }} />
                      ))}
                      {(wf.tags?.length || 0) > 3 && (
                        <Tooltip title={wf.tags.join(', ')}>
                          <Chip label={`+${wf.tags.length - 3}`} size="small" variant="outlined" />
                        </Tooltip>
                      )}
                    </Box>
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 2 }}>
                    <Tooltip title={dayjs(wf.updated_at).format('YYYY-MM-DD HH:mm:ss')} placement="top">
                      <Typography variant="caption" color="text.secondary" sx={{ flex: 1, cursor: 'default' }}>
                        更新于 {dayjs(wf.updated_at).fromNow()}
                      </Typography>
                    </Tooltip>
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/workflows/${wf.id}/edit`);
                      }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="success"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRun(wf.id);
                      }}
                    >
                      <PlayIcon fontSize="small" />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
          {filtered.length === 0 && (
            <Grid item xs={12}>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <TreeIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  {statusFilter === 'all' ? '暂无流程' : `暂无${statusFilter === 'active' ? '活跃' : statusFilter === 'draft' ? '草稿' : '归档'}流程`}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {statusFilter === 'all' ? '点击上方按钮创建你的第一个自动化流程' : '切换筛选条件查看其他流程'}
                </Typography>
                {statusFilter === 'all' && (
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => setCreateDialog(true)}
                  >
                    新建流程
                  </Button>
                )}
              </Box>
            </Grid>
          )}
        </Grid>
          );
        })()
      )}

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        <MenuItem onClick={() => { setAnchorEl(null); if (selectedId) navigate(`/workflows/${selectedId}/edit`); }}>
          <EditIcon fontSize="small" sx={{ mr: 1 }} /> 编辑
        </MenuItem>
        <MenuItem onClick={handleDuplicate}>
          <CopyIcon fontSize="small" sx={{ mr: 1 }} /> 复制
        </MenuItem>
        <MenuItem onClick={() => { if (selectedId) handleExport(selectedId); }}>
          <ExportIcon fontSize="small" sx={{ mr: 1 }} /> 导出
        </MenuItem>
        {(() => {
          const wf = workflows.find((w) => w.id === selectedId);
          if (!wf) return null;
          if (wf.status !== 'active') return (
            <MenuItem onClick={() => handleStatusChange('active')}>
              <UnarchiveIcon fontSize="small" sx={{ mr: 1 }} /> 设为活跃
            </MenuItem>
          );
          return (
            <MenuItem onClick={() => handleStatusChange('archived')}>
              <ArchiveIcon fontSize="small" sx={{ mr: 1 }} /> 归档
            </MenuItem>
          );
        })()}
        <MenuItem onClick={() => { setAnchorEl(null); setDeleteDialog(true); }} sx={{ color: 'error.main' }}>
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} /> 删除
        </MenuItem>
      </Menu>

      {/* Create Dialog */}
      <Dialog open={createDialog} onClose={() => setCreateDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>新建流程</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="流程名称"
            fullWidth
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="流程描述"
            fullWidth
            multiline
            rows={3}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialog(false)}>取消</Button>
          <Button onClick={handleCreate} variant="contained" disabled={!newName.trim()}>
            创建
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent>
          <Typography>删除后无法恢复，确认要删除此流程吗？</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>取消</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            删除
          </Button>
        </DialogActions>
      </Dialog>

      {/* Run Dialog */}
      <Dialog open={runDialogOpen} onClose={() => setRunDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>运行流程</DialogTitle>
        <DialogContent>
          <FormControl fullWidth size="small" sx={{ mt: 1 }}>
            <InputLabel id="workflow-run-agent-label">执行节点</InputLabel>
            <Select
              labelId="workflow-run-agent-label"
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
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRunDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleConfirmRun} disabled={runSubmitting}>
            确认运行
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
