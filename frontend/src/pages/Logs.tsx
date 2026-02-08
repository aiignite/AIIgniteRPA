import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box, Grid, Card, CardContent, Typography, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Paper,
  CircularProgress, TextField, MenuItem, Select, FormControl,
  InputLabel, Chip, IconButton, Tooltip, Collapse, Checkbox,
  FormControlLabel, InputAdornment, TablePagination, Alert,
} from '@mui/material';
import { useTheme, alpha } from '@mui/material/styles';
import type { SelectChangeEvent } from '@mui/material';
import {
  Refresh as RefreshIcon, Search as SearchIcon,
  Info as InfoIcon, Warning as WarningIcon,
  Error as ErrorIcon, BugReport as DebugIcon,
  KeyboardArrowDown as ExpandIcon,
  KeyboardArrowUp as CollapseIcon,
  InboxOutlined as EmptyIcon,
  FileDownload as DownloadIcon,
} from '@mui/icons-material';
import { logApi } from '../api';
import dayjs from 'dayjs';

/* ------------------------------------------------------------------ */
/*  类型定义                                                           */
/* ------------------------------------------------------------------ */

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

interface LogStats {
  total: number;
  info: number;
  warnings: number;
  errors: number;
}

/* ------------------------------------------------------------------ */
/*  常量                                                               */
/* ------------------------------------------------------------------ */

const LEVEL_OPTIONS = [
  { value: '', label: '全部级别' },
  { value: 'info', label: '信息' },
  { value: 'warning', label: '警告' },
  { value: 'error', label: '错误' },
  { value: 'debug', label: '调试' },
];

type ChipColor = 'info' | 'warning' | 'error' | 'default';

interface LevelCfg {
  color: ChipColor;
  icon: React.ReactElement;
  label: string;
}

const LEVEL_CFG: Record<string, LevelCfg> = {
  info: { color: 'info', icon: <InfoIcon fontSize="small" />, label: '信息' },
  warning: { color: 'warning', icon: <WarningIcon fontSize="small" />, label: '警告' },
  error: { color: 'error', icon: <ErrorIcon fontSize="small" />, label: '错误' },
  debug: { color: 'default', icon: <DebugIcon fontSize="small" />, label: '调试' },
};

interface StatCard {
  key: keyof LogStats;
  label: string;
  paletteKey: 'primary' | 'info' | 'warning' | 'error';
}

const STAT_CARDS: StatCard[] = [
  { key: 'total', label: '总日志', paletteKey: 'primary' },
  { key: 'info', label: '信息', paletteKey: 'info' },
  { key: 'warnings', label: '警告', paletteKey: 'warning' },
  { key: 'errors', label: '错误', paletteKey: 'error' },
];

/* ------------------------------------------------------------------ */
/*  LogRow 子组件 — 可展开行                                            */
/* ------------------------------------------------------------------ */

function LogRow({ log }: { log: LogEntry }) {
  const [open, setOpen] = useState(false);
  const cfg = LEVEL_CFG[log.level] || LEVEL_CFG.info;
  const hasDetails = Boolean(log.details && Object.keys(log.details).length > 0);

  return (
    <>
      <TableRow
        hover
        sx={{
          cursor: hasDetails ? 'pointer' : 'default',
          '& > *': { borderBottom: open ? 'unset' : undefined },
        }}
        onClick={() => {
          if (hasDetails) setOpen((prev) => !prev);
        }}
      >
        <TableCell padding="checkbox" sx={{ width: 48 }}>
          {hasDetails && (
            <IconButton size="small">
              {open ? <CollapseIcon /> : <ExpandIcon />}
            </IconButton>
          )}
        </TableCell>
        <TableCell>
          <Chip
            icon={cfg.icon}
            label={cfg.label}
            color={cfg.color}
            size="small"
            variant="outlined"
            sx={{ fontWeight: 600 }}
          />
        </TableCell>
        <TableCell
          sx={{
            maxWidth: 360,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {log.message}
        </TableCell>
        <TableCell>{log.node_name || '-'}</TableCell>
        <TableCell>
          {log.action_type ? (
            <Chip
              label={log.action_type}
              size="small"
              variant="filled"
              color="primary"
              sx={{ fontWeight: 500 }}
            />
          ) : (
            '-'
          )}
        </TableCell>
        <TableCell>
          {log.duration_ms > 0 ? `${log.duration_ms} ms` : '-'}
        </TableCell>
        <TableCell sx={{ whiteSpace: 'nowrap' }}>
          <Tooltip title={dayjs(log.timestamp).format('YYYY-MM-DD HH:mm:ss')} placement="top">
            <span>{dayjs(log.timestamp).fromNow()}</span>
          </Tooltip>
        </TableCell>
      </TableRow>

      {hasDetails && (
        <TableRow>
          <TableCell colSpan={7} sx={{ py: 0 }}>
            <Collapse in={open} timeout="auto" unmountOnExit>
              <Box sx={{ m: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  详细数据
                </Typography>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    bgcolor: 'background.default',
                    maxHeight: 300,
                    overflow: 'auto',
                    fontFamily: 'monospace',
                    fontSize: 13,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                  }}
                >
                  {JSON.stringify(log.details, null, 2)}
                </Paper>
              </Box>
            </Collapse>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  主组件                                                             */
/* ------------------------------------------------------------------ */

export default function Logs() {
  const theme = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const instanceIdParam = searchParams.get('instance_id') || '';

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<LogStats>({
    total: 0, info: 0, warnings: 0, errors: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* ---------- 数据获取 ---------- */

  const fetchData = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (instanceIdParam) params.instance_id = instanceIdParam;
      if (search.trim()) params.search = search.trim();
      if (level) params.level = level;
      const [logsRes, statsRes] = await Promise.all([
        logApi.list(params),
        logApi.stats(instanceIdParam || undefined),
      ]);
      setLogs(logsRes.data as LogEntry[]);
      setStats(statsRes.data as LogStats);
    } catch (err) {
      console.error('Failed to fetch logs', err);
    } finally {
      setLoading(false);
    }
  }, [search, level, instanceIdParam]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  /* ---------- 自动刷新 ---------- */

  useEffect(() => {
    if (autoRefresh) {
      timerRef.current = setInterval(fetchData, 5000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [autoRefresh, fetchData]);

  const handleRefresh = () => {
    setLoading(true);
    fetchData();
  };

  /** 导出当前筛选后的日志为 CSV */
  const handleExportCsv = () => {
    if (logs.length === 0) return;
    const header = ['时间', '级别', '消息', '节点', '动作类型', '耗时(ms)', '实例ID'];
    const escape = (s: string) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const rows = logs.map((l) => [
      dayjs(l.timestamp).format('YYYY-MM-DD HH:mm:ss'),
      l.level,
      escape(l.message),
      l.node_name || '',
      l.action_type || '',
      l.duration_ms > 0 ? String(l.duration_ms) : '',
      l.instance_id,
    ].join(','));
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rpa-logs-${dayjs().format('YYYYMMDD-HHmmss')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLevelChange = (e: SelectChangeEvent) => {
    setLevel(e.target.value);
  };

  /* ---------- 渲染 ---------- */

  return (
    <Box>
      {/* 页面标题 */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 3,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="h4" fontWeight={700}>
              执行日志
            </Typography>
            {stats.total > 0 && (
              <Chip label={`${stats.total} 条`} size="small" color="primary" variant="outlined" />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            查看流程执行的详细日志记录
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Tooltip title="导出 CSV">
            <span>
              <IconButton
                onClick={handleExportCsv}
                color="primary"
                disabled={logs.length === 0}
              >
                <DownloadIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="刷新">
            <IconButton onClick={handleRefresh} color="primary">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* 统计卡片 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {STAT_CARDS.map((c) => {
          const paletteColor = theme.palette[c.paletteKey].main;
          return (
            <Grid item xs={6} sm={3} key={c.key}>
              <Card
                variant="outlined"
                sx={{ bgcolor: alpha(paletteColor, 0.08), borderColor: 'transparent' }}
              >
                <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {c.label}
                  </Typography>
                  <Typography
                    variant="h4"
                    fontWeight={700}
                    sx={{ color: paletteColor }}
                  >
                    {stats[c.key]}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* 实例筛选提示 */}
      {instanceIdParam && (
        <Alert
          severity="info"
          sx={{ mb: 2 }}
          onClose={() => {
            searchParams.delete('instance_id');
            setSearchParams(searchParams);
          }}
        >
          当前仅显示实例 <strong>{instanceIdParam.slice(0, 8)}…</strong> 的日志，点击关闭查看全部
        </Alert>
      )}

      {/* 过滤栏 */}
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          mb: 3,
          display: 'flex',
          gap: 2,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <TextField
          size="small"
          placeholder="搜索日志..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 240 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>日志级别</InputLabel>
          <Select
            value={level}
            label="日志级别"
            onChange={handleLevelChange}
          >
            {LEVEL_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControlLabel
          control={
            <Checkbox
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              size="small"
            />
          }
          label={<Typography variant="body2">自动刷新 (5s)</Typography>}
        />
      </Paper>

      {/* 内容区域 */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : logs.length === 0 ? (
        <Paper
          variant="outlined"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            py: 8,
          }}
        >
          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />
          <Typography color="text.secondary">暂无日志记录</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox" sx={{ width: 48 }} />
                <TableCell sx={{ fontWeight: 600 }}>级别</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>消息</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>节点</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>动作类型</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>耗时</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>时间</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((log) => (
                <LogRow key={log.id} log={log} />
              ))}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={logs.length}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[25, 50, 100]}
            labelRowsPerPage="每页行数"
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} / 共 ${count}`}
          />
        </TableContainer>
      )}
    </Box>
  );
}
