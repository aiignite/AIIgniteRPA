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
} from '@mui/material';
import { Refresh as RefreshIcon } from '@mui/icons-material';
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
  const { user } = useContext(AuthContext);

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
  }, [fetchAgents]);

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
            监控局域网内可用的 RPA 执行节点
          </Typography>
        </Box>
        <Tooltip title="刷新">
          <IconButton onClick={fetchAgents} color="primary">
            <RefreshIcon />
          </IconButton>
        </Tooltip>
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
              <TableCell>状态</TableCell>
              <TableCell>上次心跳</TableCell>
              <TableCell>是否启用</TableCell>
              <TableCell align="right">操作</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!loading && agents.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                  暂无执行节点
                </TableCell>
              </TableRow>
            )}

            {agents.map((agent) => {
              const statusCfg = STATUS_LABELS[agent.status] || STATUS_LABELS.offline;
              const canApprove = !agent.is_active && user?.is_admin;
              return (
                <TableRow key={agent.id} hover>
                  <TableCell>{agent.name}</TableCell>
                  <TableCell>{`${agent.host}:${agent.port}`}</TableCell>
                  <TableCell>
                    <Chip size="small" color={statusCfg.color} label={statusCfg.label} />
                  </TableCell>
                  <TableCell>
                    {agent.last_heartbeat ? dayjs(agent.last_heartbeat).format('YYYY-MM-DD HH:mm:ss') : '—'}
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
                        onClick={async () => {
                          try {
                            await agentApi.approve(agent.id);
                            fetchAgents();
                          } catch {
                            fetchAgents();
                          }
                        }}
                      >
                        批准
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
