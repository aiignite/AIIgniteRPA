#!/usr/bin/env python3
import base64, os

# Base64-encoded Logs.tsx content
DATA = (
"aW1wb3J0IHsgdXNlU3RhdGUsIHVzZUVmZmVjdCwgdXNlQ2FsbGJhY2ssIHVzZVJlZiB9"
"IGZyb20gJ3JlYWN0JzsKaW1wb3J0IHsKICBCb3gsCiAgR3JpZCwKICBDYXJkLAogIENh"
"cmRDb250ZW50LAogIFR5cG9ncmFwaHksCiAgVGFibGUsCiAgVGFibGVCb2R5LAogIFRh"
"YmxlQ2VsbCwKICBUYWJsZUNvbnRhaW5lciwKICBUYWJsZUhlYWQsCiAgVGFibGVSb3cs"
"CiAgUGFwZXIsCiAgQ2lyY3VsYXJQcm9ncmVzcywKICBUZXh0RmllbGQsCiAgTWVudUl0"
"ZW0sCiAgU2VsZWN0LAogIEZvcm1Db250cm9sLAogIElucHV0TGFiZWwsCiAgQ2hpcCwK"































































































































































































































































































































































































































    main()if __name__ == '__main__':    print(f'Written {size} bytes, {lines} lines to {target}')    lines = open(target).read().count('\n')    size = os.path.getsize(target)            f.write(rest)        f.write(imports)    with open(target, 'w', encoding='utf-8') as f:    '''}  );    </Box>      )}        </TableContainer>          </Table>            </TableBody>              ))}                <LogRow key={log.id} log={log} />              {logs.map((log) => (            <TableBody>            </TableHead>              </TableRow>                <TableCell sx={{ fontWeight: 600 }}>{'\u65f6\u95f4'}</TableCell>                <TableCell sx={{ fontWeight: 600 }}>{'\u8017\u65f6'}</TableCell>                <TableCell sx={{ fontWeight: 600 }}>{'\u52a8\u4f5c\u7c7b\u578b'}</TableCell>                <TableCell sx={{ fontWeight: 600 }}>{'\u8282\u70b9'}</TableCell>                <TableCell sx={{ fontWeight: 600 }}>{'\u6d88\u606f'}</TableCell>                <TableCell sx={{ fontWeight: 600 }}>{'\u7ea7\u522b'}</TableCell>                <TableCell padding="checkbox" sx={{ width: 48 }} />              <TableRow>            <TableHead>          <Table size="small">        <TableContainer component={Paper} variant="outlined">      ) : (        </Paper>          <Typography color="text.secondary">{'\u6682\u65e0\u65e5\u5fd7\u8bb0\u5f55'}</Typography>          <EmptyIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1 }} />        >          }}            py: 8,            alignItems: 'center',            flexDirection: 'column',            display: 'flex',          sx={{          variant="outlined"        <Paper      ) : logs.length === 0 ? (        </Box>          <CircularProgress />        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>      {loading ? (      {/* Table / empty / loading */}      </Paper>        />          label={<Typography variant="body2">{'\u81ea\u52a8\u5237\u65b0 (5s)'}</Typography>}          }            />              size="small"              onChange={(e) => setAutoRefresh(e.target.checked)}              checked={autoRefresh}            <Checkbox          control={        <FormControlLabel        </FormControl>          </Select>            ))}              </MenuItem>                {opt.label}              <MenuItem key={opt.value} value={opt.value}>            {LEVEL_OPTIONS.map((opt) => (          <Select value={level} label={'\u65e5\u5fd7\u7ea7\u522b'} onChange={handleLevelChange}>          <InputLabel>{'\u65e5\u5fd7\u7ea7\u522b'}</InputLabel>        <FormControl size="small" sx={{ minWidth: 150 }}>        />          }}            ),              </InputAdornment>                <SearchIcon fontSize="small" color="action" />              <InputAdornment position="start">            startAdornment: (          InputProps={{          sx={{ minWidth: 240 }}          onChange={(e) => setSearch(e.target.value)}          value={search}          placeholder={'\u641c\u7d22\u65e5\u5fd7...'}          size="small"        <TextField      >        }}          alignItems: 'center',          flexWrap: 'wrap',          gap: 2,          display: 'flex',          mb: 3,          p: 2,        sx={{        variant="outlined"      <Paper      {/* Filters */}      </Grid>        ))}          </Grid>            </Card>              </CardContent>                </Typography>                  {stats[c.key]}                >                  sx={{ color: c.color }}                  fontWeight={700}                  variant="h4"                <Typography                </Typography>                  {c.label}                <Typography variant="body2" color="text.secondary" gutterBottom>              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>            >              sx={{ bgcolor: c.bg, borderColor: 'transparent' }}              variant="outlined"            <Card          <Grid item xs={6} sm={3} key={c.key}>        {STAT_CARDS.map((c) => (      <Grid container spacing={2} sx={{ mb: 3 }}>      {/* Stat cards */}      </Box>        </Tooltip>          </IconButton>            <RefreshIcon />          <IconButton onClick={handleRefresh} color="primary">        <Tooltip title={'\u5237\u65b0'}>        </Box>          </Typography>            {'\u67e5\u770b\u6d41\u7a0b\u6267\u884c\u7684\u8be6\u7ec6\u65e5\u5fd7\u8bb0\u5f55'}          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>          </Typography>            {'\u6267\u884c\u65e5\u5fd7'}          <Typography variant="h4" fontWeight={700}>        <Box>      >        }}          mb: 3,          justifyContent: 'space-between',          alignItems: 'center',          display: 'flex',        sx={{      <Box      {/* Header */}    <Box sx={{ p: 3 }}>  return (  };    setLevel(e.target.value);  const handleLevelChange = (e: SelectChangeEvent) => {  };    fetchData();    setLoading(true);  const handleRefresh = () => {  }, [autoRefresh, fetchData]);    };      }        timerRef.current = null;        clearInterval(timerRef.current);      if (timerRef.current) {    return () => {    }      timerRef.current = setInterval(fetchData, 5000);    if (autoRefresh) {  useEffect(() => {  }, [fetchData]);    fetchData();    setLoading(true);  useEffect(() => {  }, [search, level]);    }      setLoading(false);    } finally {      console.error('Failed to fetch logs', err);    } catch (err) {      setStats(statsRes.data as LogStats);      setLogs(logsRes.data as LogEntry[]);      ]);        logApi.stats(),        logApi.list(params),      const [logsRes, statsRes] = await Promise.all([      if (level) params.level = level;      if (search.trim()) params.search = search.trim();      const params: Record<string, string> = {};    try {  const fetchData = useCallback(async () => {  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);  const [autoRefresh, setAutoRefresh] = useState(false);  const [level, setLevel] = useState('');  const [search, setSearch] = useState('');  const [loading, setLoading] = useState(true);  });    errors: 0,    warnings: 0,    info: 0,    total: 0,  const [stats, setStats] = useState<LogStats>({  const [logs, setLogs] = useState<LogEntry[]>([]);export default function Logs() {/* ------------------------------------------------------------------ *//*  Main component                                                     *//* ------------------------------------------------------------------ */}  );    </>      )}        </TableRow>          </TableCell>            </Collapse>              </Box>                </Paper>                  {JSON.stringify(log.details, null, 2)}                >                  }}                    wordBreak: 'break-all',                    whiteSpace: 'pre-wrap',                    fontSize: 13,                    fontFamily: 'monospace',                    overflow: 'auto',                    maxHeight: 300,                    bgcolor: 'background.default',                    p: 2,                  sx={{                  variant="outlined"                <Paper                </Typography>                  {'\u8be6\u7ec6\u6570\u636e'}                <Typography variant="subtitle2" gutterBottom>              <Box sx={{ m: 2 }}>            <Collapse in={open} timeout="auto" unmountOnExit>          <TableCell colSpan={7} sx={{ py: 0 }}>        <TableRow>      {hasDetails && (      </TableRow>        </TableCell>          {dayjs(log.timestamp).format('YYYY-MM-DD HH:mm:ss')}        <TableCell sx={{ whiteSpace: 'nowrap' }}>        </TableCell>          {log.duration_ms > 0 ? log.duration_ms + ' ms' : '-'}        <TableCell>        </TableCell>          )}            '-'          ) : (            />              sx={{ fontWeight: 500 }}              color="primary"              variant="filled"              size="small"              label={log.action_type}            <Chip          {log.action_type ? (        <TableCell>        <TableCell>{log.node_name || '-'}</TableCell>        </TableCell>          {log.message}        >          }}            whiteSpace: 'nowrap',            textOverflow: 'ellipsis',            overflow: 'hidden',            maxWidth: 360,          sx={{        <TableCell        </TableCell>          />            sx={{ fontWeight: 600 }}            variant="outlined"            size="small"            color={cfg.color}            label={cfg.label}            icon={cfg.icon}          <Chip        <TableCell>        </TableCell>          )}            </IconButton>              {open ? <CollapseIcon /> : <ExpandIcon />}            <IconButton size="small">          {hasDetails && (        <TableCell padding="checkbox" sx={{ width: 48 }}>      >        }}          if (hasDetails) setOpen((p) => !p);        onClick={() => {        }}          '& > *': { borderBottom: open ? 'unset' : undefined },          cursor: hasDetails ? 'pointer' : 'default',        sx={{        hover      <TableRow    <>  return (  const hasDetails = Boolean(log.details && Object.keys(log.details).length > 0);  const cfg = LEVEL_CFG[log.level] || LEVEL_CFG.info;  const [open, setOpen] = useState(false);function LogRow({ log }: { log: LogEntry }) {/* ------------------------------------------------------------------ *//*  LogRow                                                             *//* ------------------------------------------------------------------ */];  { key: 'errors', label: '\u9519\u8bef', color: '#ef4444', bg: 'rgba(239,68,68,0.08)' },  { key: 'warnings', label: '\u8b66\u544a', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },  { key: 'info', label: '\u4fe1\u606f', color: '#2196f3', bg: 'rgba(33,150,243,0.08)' },  { key: 'total', label: '\u603b\u65e5\u5fd7', color: '#6366f1', bg: 'rgba(99,102,241,0.08)' },const STAT_CARDS: StatCard[] = [}  bg: string;  color: string;  label: string;  key: keyof LogStats;interface StatCard {};  debug: { color: 'default', icon: <DebugIcon fontSize="small" />, label: '\u8c03\u8bd5' },  error: { color: 'error', icon: <ErrorIcon fontSize="small" />, label: '\u9519\u8bef' },  warning: { color: 'warning', icon: <WarningIcon fontSize="small" />, label: '\u8b66\u544a' },  info: { color: 'info', icon: <InfoIcon fontSize="small" />, label: '\u4fe1\u606f' },const LEVEL_CFG: Record<string, LevelCfg> = {}  label: string;  icon: React.ReactElement;  color: ChipColor;interface LevelCfg {type ChipColor = 'info' | 'warning' | 'error' | 'default';];  { value: 'debug', label: '\u8c03\u8bd5' },  { value: 'error', label: '\u9519\u8bef' },  { value: 'warning', label: '\u8b66\u544a' },  { value: 'info', label: '\u4fe1\u606f' },  { value: '', label: '\u5168\u90e8\u7ea7\u522b' },const LEVEL_OPTIONS = [/* ------------------------------------------------------------------ *//*  Constants                                                          *//* ------------------------------------------------------------------ */}  errors: number;  warnings: number;  info: number;  total: number;interface LogStats {}  timestamp: string;  duration_ms: number;  screenshot_path: string | null;  details: Record<string, unknown>;  message: string;  level: string;  action_type: string | null;  node_name: string | null;  node_id: string | null;  instance_id: string;  id: string;interface LogEntry {/* ------------------------------------------------------------------ *//*  Types                                                              *//* ------------------------------------------------------------------ */    rest = '''    # Build the rest of the file with plain strings        imports = base64.b64decode(DATA).decode('utf-8')    # Decode the imports section        target = '/Users/wyh/Documents/GitCode/RPA/rpa_copilot/frontend/src/pages/Logs.tsx'def main():)"bG9nQXBpIH0gZnJvbSAnLi4vYXBpJzsKaW1wb3J0IGRheWpzIGZyb20gJ2RheWpzJzsK""IEVtcHR5SWNvbiwKfSBmcm9tICdAbXVpL2ljb25zLW1hdGVyaWFsJzsKaW1wb3J0IHsg""S2V5Ym9hcmRBcnJvd1VwIGFzIENvbGxhcHNlSWNvbiwKICBJbmJveE91dGxpbmVkIGFz""YXMgRGVidWdJY29uLAogIEtleWJvYXJkQXJyb3dEb3duIGFzIEV4cGFuZEljb24sCiAg""IGFzIFdhcm5pbmdJY29uLAogIEVycm9yIGFzIEVycm9ySWNvbiwKICBCdWdSZXBvcnQg""U2VhcmNoIGFzIFNlYXJjaEljb24sCiAgSW5mbyBhcyBJbmZvSWNvbiwKICBXYXJuaW5n""dWkvbWF0ZXJpYWwnOwppbXBvcnQgewogIFJlZnJlc2ggYXMgUmVmcmVzaEljb24sCiAg""dGVyaWFsJzsKaW1wb3J0IHR5cGUgeyBTZWxlY3RDaGFuZ2VFdmVudCB9IGZyb20gJ0Bt""Rm9ybUNvbnRyb2xMYWJlbCwKICBJbnB1dEFkb3JubWVudCwKfSBmcm9tICdAbXVpL21h""ICBJY29uQnV0dG9uLAogIFRvb2x0aXAsCiAgQ29sbGFwc2UsCiAgQ2hlY2tib3gsCiAg"  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Tooltip,
  Collapse,
  Checkbox,
  FormControlLabel,
  InputAdornment,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import {
  Refresh as RefreshIcon,
  Search as SearchIcon,
  Info as InfoIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  BugReport as DebugIcon,
  KeyboardArrowDown as ExpandIcon,
  KeyboardArrowUp as CollapseIcon,
  InboxOutlined as EmptyIcon,
} from '@mui/icons-material';
import { logApi } from '../api';
import dayjs from 'dayjs';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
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
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const LEVEL_OPTIONS = [
  { value: '', label: '\\u5168\\u90e8\\u7ea7\\u522b' },
  { value: 'info', label: '\\u4fe1\\u606f' },
  { value: 'warning', label: '\\u8b66\\u544a' },
  { value: 'error', label: '\\u9519\\u8bef' },
  { value: 'debug', label: '\\u8c03\\u8bd5' },
];

type ChipColor = 'info' | 'warning' | 'error' | 'default';

interface LevelCfg {
  color: ChipColor;
  icon: React.ReactElement;
  label: string;
}

const LEVEL_CFG: Record<string, LevelCfg> = {
  info: { color: 'info', icon: <InfoIcon fontSize="small" />, label: '\\u4fe1\\u606f' },
  warning: { color: 'warning', icon: <WarningIcon fontSize="small" />, label: '\\u8b66\\u544a' },
  error: { color: 'error', icon: <ErrorIcon fontSize="small" />, label: '\\u9519\\u8bef' },
  debug: { color: 'default', icon: <DebugIcon fontSize="small" />, label: '\\u8c03\\u8bd5' },
};

interface StatCard {
  key: keyof LogStats;
  label: string;
  color: string;
  bg: string;
}

const STAT_CARDS: StatCard[] = [
  { key: 'total', label: '\\u603b\\u65e5\\u5fd7', color: '#6366f1', bg: 'rgba(99,102,241,0.08)' },
  { key: 'info', label: '\\u4fe1\\u606f', color: '#2196f3', bg: 'rgba(33,150,243,0.08)' },
  { key: 'warnings', label: '\\u8b66\\u544a', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
  { key: 'errors', label: '\\u9519\\u8bef', color: '#ef4444', bg: 'rgba(239,68,68,0.08)' },
];

/* ------------------------------------------------------------------ */
/*  LogRow                                                             */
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
          if (hasDetails) setOpen((p) => !p);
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
          {log.duration_ms > 0 ? log.duration_ms + ' ms' : '-'}
        </TableCell>

        <TableCell sx={{ whiteSpace: 'nowrap' }}>
          {dayjs(log.timestamp).format('YYYY-MM-DD HH:mm:ss')}
        </TableCell>
      </TableRow>

      {hasDetails && (
        <TableRow>
          <TableCell colSpan={7} sx={{ py: 0 }}>
            <Collapse in={open} timeout="auto" unmountOnExit>
              <Box sx={{ m: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  {'\\u8be6\\u7ec6\\u6570\\u636e'}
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
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function Logs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<LogStats>({
    total: 0,
    info: 0,
    warnings: 0,
    errors: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (level) params.level = level;

      const [logsRes, statsRes] = await Promise.all([
        logApi.list(params),
        logApi.stats(),
      ]);

      setLogs(logsRes.data as LogEntry[]);
      setStats(statsRes.data as LogStats);
    } catch (err) {
      console.error('Failed to fetch logs', err);
    } finally {
      setLoading(false);
    }
  }, [search, level]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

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

  const handleLevelChange = (e: SelectChangeEvent) => {
    setLevel(e.target.value);
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            {'\\u6267\\u884c\\u65e5\\u5fd7'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {'\\u67e5\\u770b\\u6d41\\u7a0b\\u6267\\u884c\\u7684\\u8be6\\u7ec6\\u65e5\\u5fd7\\u8bb0\\u5f55'}
          </Typography>
        </Box>
        <Tooltip title={'\\u5237\\u65b0'}>
          <IconButton onClick={handleRefresh} color="primary">
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Stat cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {STAT_CARDS.map((c) => (
          <Grid item xs={6} sm={3} key={c.key}>
            <Card
              variant="outlined"
              sx={{ bgcolor: c.bg, borderColor: 'transparent' }}
            >
              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {c.label}
                </Typography>
                <Typography
                  variant="h4"
                  fontWeight={700}
                  sx={{ color: c.color }}
                >
                  {stats[c.key]}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Filters */}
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
          placeholder={'\\u641c\\u7d22\\u65e5\\u5fd7...'}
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
          <InputLabel>{'\\u65e5\\u5fd7\\u7ea7\\u522b'}</InputLabel>
          <Select value={level} label={'\\u65e5\\u5fd7\\u7ea7\\u522b'} onChange={handleLevelChange}>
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
          label={<Typography variant="body2">{'\\u81ea\\u52a8\\u5237\\u65b0 (5s)'}</Typography>}
        />
      </Paper>

      {/* Table / empty / loading */}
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
          <Typography color="text.secondary">{'\\u6682\\u65e0\\u65e5\\u5fd7\\u8bb0\\u5f55'}</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox" sx={{ width: 48 }} />
                <TableCell sx={{ fontWeight: 600 }}>{'\\u7ea7\\u522b'}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{'\\u6d88\\u606f'}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{'\\u8282\\u70b9'}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{'\\u52a8\\u4f5c\\u7c7b\\u578b'}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{'\\u8017\\u65f6'}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{'\\u65f6\\u95f4'}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.map((log) => (
                <LogRow key={log.id} log={log} />
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
"""

with open(TARGET, 'w', encoding='utf-8') as f:
    f.write(CONTENT.lstrip('\\n'))

print(f"OK - wrote {os.path.getsize(TARGET)} bytes to {TARGET}")
