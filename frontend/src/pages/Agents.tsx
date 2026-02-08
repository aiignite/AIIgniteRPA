import { useEffect, useState, useCallback, useContext } from 'react';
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
  Button,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  NetworkCheck as CheckIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { agentApi, Agent } from '../api';
import { AuthContext } from '../App';

const STATUS_LABELS: Record<string, { label: string; color: 'success' | 'warning' | 'default' }> = {
  online: { label: '在线', color: 'success' },
  offline: { label: '离线', color: 'warning' },
  pending: { label: '待审批', color: 'default' },
};

export default function Agents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({ open: false, message: '', severity: 'success' });
  const { user } = useContext(AuthContext);

  // 删除确认
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingAgent, setDeletingAgent] = useState<Agent | null>(null);

  const fetchAgents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await agentApi.list();
      setAgents(res.data || []);
    } catch {
      setAgents([]);
      setError('加载执行节点失败，请检查网络连接');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
    // 自动刷新（30秒）
    const timer = setInterval(fetchAgents, 30000);
    return () => clearInterval(timer);
  }, [fetchAgents]);

  const handleCheck = async (agent: Agent) => {
    try {
      const res = await agentApi.check(agent.id);
      if (res.data?.reachable) {
        setSnackbar({ open: true, message: `${agent.name} 连通正常`, severity: 'success' });
      } else {
        setSnackbar({ open: true, message: `${agent.name} 不可达: ${res.data?.error || '未知错误'}`, severity: 'error' });
      }
      fetchAgents();
    } catch {
      setSnackbar({ open: true, message: '连通性检测失败', severity: 'error' });
    }
  };

  const handleDelete = async () => {
    if (!deletingAgent) return;
    try {
      await agentApi.delete(deletingAgent.id);
      setSnackbar({ open: true, message: `${deletingAgent.name} 已删除`, severity: 'success' });
      setDeleteOpen(false);
      setDeletingAgent(null);
      fetchAgents();
    } catch {
      setSnackbar({ open: true, message: '删除失败', severity: 'error' });
    }
  };

  return (
    <Box>
      {loading && <LinearProgress sx={{ mb: 1 }} />}

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            执行节点
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            监控局域网内可用的 RPA 执行节点（Agent 注册后需管理员审批）
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<DownloadIcon />}
            href={agentApi.downloadPackageUrl}
            download
          >
            下载 Agent 安装包
          </Button>
          <Tooltip title="刷新">
            <IconButton onClick={fetchAgents} color="primary">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>名称</TableCell>
              <TableCell>地址</TableCell>
              <TableCell>标签</TableCell>
              <TableCell>状态</TableCell>
              <TableCell>上次心跳</TableCell>
              <TableCell>是否启用</TableCell>
              <TableCell align="right">操作</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!loading && agents.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  暂无执行节点 — Agent 客户端启动后将自动注册
                </TableCell>
              </TableRow>
            )}

            {agents.map((agent) => {
              const statusCfg = STATUS_LABELS[agent.status] || STATUS_LABELS.offline;
              const canApprove = !agent.is_active && user?.is_admin;
              const isAdmin = user?.is_admin;
              return (
                <TableRow key={agent.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{agent.name}</Typography>
                    {agent.description && (
                      <Typography variant="caption" color="text.secondary">{agent.description}</Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{`${agent.host}:${agent.port}`}</TableCell>
                  <TableCell>
                    {(agent.tags || []).map((tag) => (
                      <Chip key={tag} label={tag} size="small" sx={{ mr: 0.5 }} />
                    ))}
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {agent.status === 'online' && (
                        <Box
                          sx={{
                            width: 8, height: 8, borderRadius: '50%',
                            bgcolor: 'success.main',
                            animation: 'pulse 2s infinite',
                            '@keyframes pulse': {
                              '0%': { boxShadow: '0 0 0 0 rgba(76,175,80,0.4)' },
                              '70%': { boxShadow: '0 0 0 6px rgba(76,175,80,0)' },
                              '100%': { boxShadow: '0 0 0 0 rgba(76,175,80,0)' },
                            },
                          }}
                        />
                      )}
                      <Chip size="small" color={statusCfg.color} label={statusCfg.label} />
                    </Box>
                  </TableCell>
                  <TableCell>
                    {agent.last_heartbeat ? (
                      <Tooltip title={dayjs(agent.last_heartbeat).format('YYYY-MM-DD HH:mm:ss')} placement="top">
                        <span>{dayjs(agent.last_heartbeat).fromNow()}</span>
                      </Tooltip>
                    ) : '—'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={agent.is_active ? 'success' : 'default'}
                      label={agent.is_active ? '启用' : '禁用'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    {canApprove && (
                      <Button
                        size="small"
                        variant="contained"
                        sx={{ mr: 1 }}
                        onClick={async () => {
                          try {
                            await agentApi.approve(agent.id);
                            setSnackbar({ open: true, message: `${agent.name} 已批准`, severity: 'success' });
                            fetchAgents();
                          } catch {
                            fetchAgents();
                          }
                        }}
                      >
                        批准
                      </Button>
                    )}
                    {agent.is_active && (
                      <Tooltip title="连通性检测">
                        <IconButton size="small" onClick={() => handleCheck(agent)}>
                          <CheckIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {isAdmin && (
                      <Tooltip title="删除">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => { setDeletingAgent(agent); setDeleteOpen(true); }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* 删除确认 */}
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent>
          <Typography>
            确定要删除执行节点 <strong>{deletingAgent?.name}</strong> 吗？关联的执行实例记录不会被删除。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>取消</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>删除</Button>
        </DialogActions>
      </Dialog>

      {/* 通知 */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} variant="filled" onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
