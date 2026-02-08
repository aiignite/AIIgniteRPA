import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  LinearProgress,
  CircularProgress,
  Button,
  IconButton,
  Tooltip,
  Alert,
} from '@mui/material';
import { useTheme, alpha } from '@mui/material/styles';
import {
  AccountTree as WorkflowIcon,
  PlayCircleOutline as InstanceIcon,
  Schedule as ScheduleIcon,
  Error as ErrorIcon,
  CheckCircle as SuccessIcon,
  TrendingUp as TrendingIcon,
  Dns as AgentIcon,
  Add as AddIcon,
  ArrowForward as ArrowIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { dashboardApi } from '../api';
import dayjs from 'dayjs';

interface DashboardStats {
  workflows: { total: number; active: number };
  instances: { total: number; running: number; today: number; success_rate: number };
  schedules: { total: number; active: number };
  agents?: { total: number; online: number };
  errors_today: number;
  daily_stats: Array<{ date: string; total: number; success: number; failed: number }>;
}

interface RecentInstance {
  id: string;
  workflow_name: string;
  status: string;
  progress: number;
  triggered_by: string;
  started_at: string | null;
  finished_at: string | null;
}

interface RecentLog {
  id: string;
  message: string;
  level: string;
  timestamp: string;
  node_name?: string;
}

const statusColors: Record<string, 'success' | 'error' | 'warning' | 'info' | 'default'> = {
  completed: 'success',
  running: 'info',
  failed: 'error',
  pending: 'warning',
  cancelled: 'default',
};

const statusLabels: Record<string, string> = {
  completed: '已完成',
  running: '运行中',
  failed: '失败',
  pending: '等待中',
  cancelled: '已取消',
};

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentInstances, setRecentInstances] = useState<RecentInstance[]>([]);
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const theme = useTheme();

  useEffect(() => {
    loadData();
  }, []);

  // 当有运行中实例时，每 5 秒自动刷新仪表盘
  useEffect(() => {
    const hasRunning = (stats?.instances.running ?? 0) > 0;
    if (!hasRunning) return;
    const timer = setInterval(() => { loadData(); }, 5000);
    return () => clearInterval(timer);
  }, [stats?.instances.running]);

  const loadData = async () => {
    setError(null);
    try {
      const [statsRes, instancesRes, logsRes] = await Promise.all([
        dashboardApi.stats(),
        dashboardApi.recentInstances(8),
        dashboardApi.recentLogs(10),
      ]);
      setStats(statsRes.data);
      setRecentInstances(instancesRes.data);
      setRecentLogs(logsRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
      setError('加载仪表盘数据失败，请检查网络后重试');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  const statCards = [
    {
      title: '流程总数',
      value: stats?.workflows.total ?? 0,
      subtitle: `${stats?.workflows.active ?? 0} 个活跃`,
      icon: <WorkflowIcon />,
      color: theme.palette.primary.main,
      bg: alpha(theme.palette.primary.main, 0.08),
      link: '/workflows',
    },
    {
      title: '执行实例',
      value: stats?.instances.total ?? 0,
      subtitle: `今日 ${stats?.instances.today ?? 0} 次`,
      icon: <InstanceIcon />,
      color: theme.palette.success.main,
      bg: alpha(theme.palette.success.main, 0.08),
      link: '/instances',
    },
    {
      title: '成功率',
      value: `${stats?.instances.success_rate ?? 0}%`,
      subtitle: `${stats?.instances.running ?? 0} 个运行中`,
      icon: <TrendingIcon />,
      color: theme.palette.warning.main,
      bg: alpha(theme.palette.warning.main, 0.08),
      link: '/instances',
    },
    {
      title: '在线节点',
      value: stats?.agents?.online ?? 0,
      subtitle: `共 ${stats?.agents?.total ?? 0} 个`,
      icon: <AgentIcon />,
      color: theme.palette.info.main,
      bg: alpha(theme.palette.info.main, 0.08),
      link: '/agents',
    },
    {
      title: '今日错误',
      value: stats?.errors_today ?? 0,
      subtitle: `${stats?.schedules.active ?? 0} 个活跃计划`,
      icon: <ErrorIcon />,
      color: theme.palette.error.main,
      bg: alpha(theme.palette.error.main, 0.08),
      link: '/logs',
    },
  ];

  return (
    <Box>
      {/* 错误提示 */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} action={
          <Button color="inherit" size="small" onClick={loadData}>重试</Button>
        }>
          {error}
        </Alert>
      )}

      {/* Header with Quick Actions */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            仪表盘
          </Typography>
          <Typography variant="body2" color="text.secondary">
            RPA 系统运行概览
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Tooltip title="刷新数据">
            <IconButton onClick={loadData} size="small">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/workflows/new')}
            size="small"
          >
            新建流程
          </Button>
        </Box>
      </Box>

      {/* Stat Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {statCards.map((card) => (
          <Grid item xs={12} sm={6} md={2.4} key={card.title}>
            <Card
              sx={{
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
              }}
              onClick={() => navigate(card.link)}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                      {card.title}
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 700 }}>
                      {card.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {card.subtitle}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      bgcolor: card.bg,
                      color: card.color,
                      p: 1,
                      borderRadius: 2,
                      display: 'flex',
                    }}
                  >
                    {card.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Quick Actions */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Chip
              icon={<AddIcon />}
              label="新建流程"
              onClick={() => navigate('/workflows/new')}
              color="primary"
              variant="outlined"
              clickable
              sx={{ fontWeight: 500 }}
            />
            <Chip
              icon={<ScheduleIcon />}
              label="创建定时任务"
              onClick={() => navigate('/schedules')}
              variant="outlined"
              clickable
              sx={{ fontWeight: 500 }}
            />
            <Chip
              icon={<InstanceIcon />}
              label="查看运行实例"
              onClick={() => navigate('/instances')}
              variant="outlined"
              clickable
              sx={{ fontWeight: 500 }}
            />
            <Chip
              icon={<ErrorIcon />}
              label="查看错误日志"
              onClick={() => navigate('/logs')}
              variant="outlined"
              clickable
              sx={{ fontWeight: 500 }}
            />
            <Chip
              icon={<AgentIcon />}
              label="管理执行节点"
              onClick={() => navigate('/agents')}
              variant="outlined"
              clickable
              sx={{ fontWeight: 500 }}
            />
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={2.5}>
        {/* Chart */}
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                近 7 天执行趋势
              </Typography>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={stats?.daily_stats ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: theme.palette.text.secondary }} />
                  <YAxis tick={{ fontSize: 12, fill: theme.palette.text.secondary }} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      borderColor: theme.palette.divider,
                      color: theme.palette.text.primary,
                    }}
                  />
                  <Legend />
                  <Bar dataKey="success" name="成功" fill={theme.palette.success.main} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="failed" name="失败" fill={theme.palette.error.main} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Logs */}
        <Grid item xs={12} md={5}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  最近日志
                </Typography>
                <Button size="small" endIcon={<ArrowIcon />} onClick={() => navigate('/logs')}>
                  查看全部
                </Button>
              </Box>
              <Box sx={{ maxHeight: 280, overflow: 'auto' }}>
                {recentLogs.map((log, idx) => (
                  <Box
                    key={log.id || idx}
                    sx={{
                      py: 1,
                      px: 1.5,
                      mb: 0.5,
                      borderRadius: 1.5,
                      bgcolor: log.level === 'error'
                        ? alpha(theme.palette.error.main, 0.08)
                        : log.level === 'warning'
                          ? alpha(theme.palette.warning.main, 0.08)
                          : alpha(theme.palette.primary.main, 0.05),
                      borderLeft: 3,
                      borderColor:
                        log.level === 'error' ? 'error.main' :
                        log.level === 'warning' ? 'warning.main' : 'primary.main',
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                      {log.message}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {log.timestamp ? dayjs(log.timestamp).format('HH:mm:ss') : '-'}
                      {log.node_name && ` • ${log.node_name}`}
                    </Typography>
                  </Box>
                ))}
                {recentLogs.length === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                    暂无日志记录
                  </Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Instances Table */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  最近执行
                </Typography>
                <Button size="small" endIcon={<ArrowIcon />} onClick={() => navigate('/instances')}>
                  查看全部
                </Button>
              </Box>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>流程名称</TableCell>
                      <TableCell>状态</TableCell>
                      <TableCell>进度</TableCell>
                      <TableCell>触发方式</TableCell>
                      <TableCell>开始时间</TableCell>
                      <TableCell>结束时间</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentInstances.map((inst) => (
                      <TableRow
                        key={inst.id}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/logs?instance_id=${inst.id}`)}
                      >
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>
                            {inst.workflow_name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={statusLabels[inst.status] || inst.status}
                            color={statusColors[inst.status] || 'default'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell sx={{ minWidth: 120 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <LinearProgress
                              variant="determinate"
                              value={inst.progress}
                              sx={{ flex: 1, borderRadius: 5, height: 6 }}
                            />
                            <Typography variant="caption">{inst.progress}%</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={inst.triggered_by === 'manual' ? '手动' : inst.triggered_by === 'schedule' ? '计划' : 'API'}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {inst.started_at ? dayjs(inst.started_at).format('MM-DD HH:mm:ss') : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {inst.finished_at ? dayjs(inst.finished_at).format('MM-DD HH:mm:ss') : '-'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                    {recentInstances.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <Typography color="text.secondary">暂无执行记录</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
