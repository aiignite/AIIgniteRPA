import { useState, useEffect } from 'react';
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
} from '@mui/icons-material';
import { workflowApi, instanceApi } from '../api';
import dayjs from 'dayjs';

const statusChipProps: Record<string, { color: 'success' | 'warning' | 'default'; label: string }> = {
  active: { color: 'success', label: '活跃' },
  draft: { color: 'warning', label: '草稿' },
  archived: { color: 'default', label: '归档' },
};

export default function Workflows() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [createDialog, setCreateDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  useEffect(() => {
    loadWorkflows();
  }, [search]);

  const loadWorkflows = async () => {
    try {
      const res = await workflowApi.list({ search: search || undefined });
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
    try {
      await instanceApi.create({ workflow_id: id, triggered_by: 'manual' });
      navigate('/instances');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDuplicate = async () => {
    if (!selectedId) return;
    try {
      await workflowApi.duplicate(selectedId);
      loadWorkflows();
    } catch (err) {
      console.error(err);
    }
    setAnchorEl(null);
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    try {
      await workflowApi.delete(selectedId);
      loadWorkflows();
    } catch (err) {
      console.error(err);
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
          <Typography variant="h4">流程管理</Typography>
          <Typography variant="body2" color="text.secondary">
            创建和管理自动化流程
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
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

      {/* Search */}
      <TextField
        placeholder="搜索流程..."
        size="small"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon color="action" />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 3, width: 320 }}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={2.5}>
          {workflows.map((wf) => {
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
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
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
                            bgcolor: '#eef2ff',
                            p: 0.8,
                            borderRadius: 2,
                            display: 'flex',
                          }}
                        >
                          <TreeIcon sx={{ color: '#6366f1', fontSize: 20 }} />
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
                    </Box>
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 2 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
                      更新于 {dayjs(wf.updated_at).format('YYYY-MM-DD HH:mm')}
                    </Typography>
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
          {workflows.length === 0 && (
            <Grid item xs={12}>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <TreeIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">
                  暂无流程
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  点击上方按钮创建你的第一个自动化流程
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setCreateDialog(true)}
                >
                  新建流程
                </Button>
              </Box>
            </Grid>
          )}
        </Grid>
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
