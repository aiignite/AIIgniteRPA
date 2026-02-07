#!/usr/bin/env python3
"""Write the 4 TSX page files."""
import os

PAGES_DIR = os.path.join(os.path.dirname(__file__), 'frontend', 'src', 'pages')
os.makedirs(PAGES_DIR, exist_ok=True)

# FILE 1: Instances.tsx
instances_tsx = r"""import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Card, Chip, IconButton, Button,
  LinearProgress, FormControl, InputLabel, Select, MenuItem,
  Tooltip, Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import {
  Stop as StopIcon, Delete as DeleteIcon, Refresh as RefreshIcon,
  Visibility as ViewIcon, PlayCircleOutline as PlayIcon,
} from '@mui/icons-material';
import { instanceApi } from '../api';
import dayjs from 'dayjs';

const statusConfig: Record<string, { color: 'success' | 'error' | 'warning' | 'info' | 'default'; label: string }> = {
  completed: { color: 'success', label: '已完成' },
  running: { color: 'info', label: '运行中' },
  failed: { color: 'error', label: '失败' },
  pending: { color: 'warning', label: '等待中' },
  cancelled: { color: 'default', label: '已取消' },
};

export default function Instances() {
  const navigate = useNavigate();
  const [instances, setInstances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);

  useEffect(() => { loadInstances(); }, [statusFilter]);

  const loadInstances = async () => {
    setLoading(true);
    try {
      const res = await instanceApi.list({ status: statusFilter || undefined });
      setInstances(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleStop = async (id: string) => {






























































































































































































































































































































































































































































































































































































































































print("Done!")    print(f"  {name}: {size} bytes")    size = os.path.getsize(path)        f.write(content.lstrip('\n'))    with open(path, 'w', encoding='utf-8') as f:    path = os.path.join(PAGES_DIR, name)for name, content in files.items():}    'Elements.tsx': elements_tsx,    'Logs.tsx': logs_tsx,    'Schedules.tsx': schedules_tsx,    'Instances.tsx': instances_tsx,files = {"""}  );    </Box>      </Dialog>        </DialogActions>          <Button onClick={handleDelete} color="error" variant="contained">删除</Button>          <Button onClick={() => setDeleteDialog(null)}>取消</Button>        <DialogActions>        <DialogContent><Typography>确认删除该界面元素？</Typography></DialogContent>        <DialogTitle>确认删除</DialogTitle>      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>      </Dialog>        </DialogActions>          <Button onClick={handleCapture} variant="contained" startIcon={<CaptureIcon />}>开始截取</Button>          <Button onClick={() => setCaptureDialog(false)}>取消</Button>        <DialogActions>        </DialogContent>          </Box>            <Typography color="text.secondary">准备截取屏幕区域</Typography>            <CaptureIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />          <Box sx={{ p: 3, border: '2px dashed', borderColor: 'divider', borderRadius: 2, textAlign: 'center', bgcolor: 'grey.50' }}>          </Typography>            点击"开始截取"后，将打开屏幕选区工具。请框选要识别的界面元素区域。          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>        <DialogContent>        <DialogTitle>屏幕截取</DialogTitle>      <Dialog open={captureDialog} onClose={() => setCaptureDialog(false)} maxWidth="sm" fullWidth>      </Dialog>        </DialogActions>          <Button onClick={handleSave} variant="contained">{editId ? '保存' : '添加'}</Button>          <Button onClick={() => setDialogOpen(false)}>取消</Button>        <DialogActions>        </DialogContent>          </Box>              min={0.5} max={1} step={0.05} valueLabelDisplay="auto" valueLabelFormat={(v) => `${(v * 100).toFixed(0)}%`} />            <Slider value={form.match_threshold} onChange={(_, v) => setForm({...form, match_threshold: v as number})}            <Typography variant="body2" gutterBottom>匹配阈值: {(form.match_threshold * 100).toFixed(0)}%</Typography>          <Box>          <TextField label="描述" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} fullWidth size="small" multiline rows={2} />          <TextField label="元素名称" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} fullWidth size="small" />        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>        <DialogTitle>{editId ? '编辑元素' : '添加元素'}</DialogTitle>      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>      </Grid>        )}          </Grid>            </Card>              </Button>                开始截取              <Button sx={{ mt: 2 }} variant="outlined" startIcon={<CaptureIcon />} onClick={() => setCaptureDialog(true)}>              </Typography>                通过屏幕截取或手动添加开始管理元素              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>              <Typography color="text.secondary">暂无界面元素</Typography>              <ImageIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />            <Card sx={{ py: 6, textAlign: 'center' }}>          <Grid item xs={12}>        {!loading && elements.length === 0 && (        ))}          </Grid>            </Card>              </CardActions>                </Tooltip>                  </IconButton>                    <DeleteIcon fontSize="small" />                  <IconButton size="small" color="error" onClick={() => setDeleteDialog(el.id)}>                <Tooltip title="删除">                </Tooltip>                  </IconButton>                    <EditIcon fontSize="small" />                  <IconButton size="small" onClick={() => { setEditId(el.id); setForm({ name: el.name, description: el.description || '', match_threshold: el.match_threshold }); setDialogOpen(true); }}>                <Tooltip title="编辑">              <CardActions sx={{ justifyContent: 'flex-end' }}>              </CardContent>                </Box>                  {el.coordinates && <Chip label={`${el.coordinates.x},${el.coordinates.y}`} size="small" variant="outlined" />}                  <Chip label={`阈值: ${(el.match_threshold * 100).toFixed(0)}%`} size="small" variant="outlined" />                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>                </Typography>                  {el.description || '无描述'}                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>                <Typography variant="subtitle1" fontWeight={600} gutterBottom>{el.name}</Typography>              <CardContent sx={{ flexGrow: 1, pb: 0 }}>              )}                </Box>                  <ImageIcon sx={{ fontSize: 48, color: 'text.disabled' }} />                <Box sx={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'grey.100' }}>              ) : (                  alt={el.name} sx={{ objectFit: 'contain', bgcolor: 'grey.100', p: 1 }} />                <CardMedia component="img" height={140} image={'/uploads/' + el.template_path}              {el.template_path ? (            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>          <Grid item xs={12} sm={6} md={4} lg={3} key={el.id}>        {elements.map((el) => (      <Grid container spacing={2}>      </Box>        </Box>          </Button>            添加元素          <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm({ name: '', description: '', match_threshold: 0.8 }); setDialogOpen(true); }}>          </Button>            屏幕截取          <Button variant="outlined" startIcon={<CaptureIcon />} onClick={() => setCaptureDialog(true)}>        <Box sx={{ display: 'flex', gap: 1 }}>        </Box>          <Typography variant="body2" color="text.secondary">管理用于图像识别的界面元素模板</Typography>          <Typography variant="h4" fontWeight={700}>界面元素</Typography>        <Box>      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>    <Box>  return (  };    } catch (err) { console.error(err); }      loadElements();      setCaptureDialog(false);      await screenApi.captureScreen({});    try {  const handleCapture = async () => {  };    catch (err) { console.error(err); }    try { await screenApi.deleteElement(deleteDialog); setDeleteDialog(null); loadElements(); }    if (!deleteDialog) return;  const handleDelete = async () => {  };    } catch (err) { console.error(err); }      loadElements();      setForm({ name: '', description: '', match_threshold: 0.8 });      setDialogOpen(false); setEditId(null);      else { await screenApi.createElement(form); }      if (editId) { await screenApi.updateElement(editId, form); }    try {  const handleSave = async () => {  };    finally { setLoading(false); }    catch (err) { console.error(err); }    try { const res = await screenApi.listElements(); setElements(res.data); }    setLoading(true);  const loadElements = async () => {  useEffect(() => { loadElements(); }, []);  const [captureDialog, setCaptureDialog] = useState(false);  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);  const [form, setForm] = useState({ name: '', description: '', match_threshold: 0.8 });  const [editId, setEditId] = useState<string | null>(null);  const [dialogOpen, setDialogOpen] = useState(false);  const [loading, setLoading] = useState(true);  const [elements, setElements] = useState<any[]>([]);export default function Elements() {import { screenApi } from '../api';} from '@mui/icons-material';  Refresh as RefreshIcon,  CropFree as CaptureIcon, Image as ImageIcon,  Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon,import {} from '@mui/material';  TextField, Tooltip, Chip, Slider, CardActions,  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,  Box, Typography, Card, CardContent, CardMedia, Grid, Button,import {elements_tsx = r"""import { useState, useEffect } from 'react';# FILE 4: Elements.tsx"""}  );    </Box>      </Card>        </TableContainer>          </Table>            </TableBody>              )}                </TableRow>                  </TableCell>                    <Typography color="text.secondary">暂无日志记录</Typography>                    <FilterIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>                <TableRow>              {!loading && logs.length === 0 && (              })}                );                  </>                    )}                      </TableRow>                        </TableCell>                          </Collapse>                            </Box>                              </Typography>                                {typeof log.details === 'string' ? log.details : JSON.stringify(log.details, null, 2)}                              <Typography variant="body2" component="pre" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', whiteSpace: 'pre-wrap', m: 0 }}>                            <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, my: 1 }}>                          <Collapse in={isExpanded}>                        <TableCell colSpan={6} sx={{ py: 0 }}>                      <TableRow key={log.id + '-detail'}>                    {log.details && (                    </TableRow>                      </TableCell>                        </Typography>                          {log.duration_ms != null ? `${log.duration_ms}ms` : '-'}                        <Typography variant="body2" color="text.secondary">                      <TableCell>                      </TableCell>                        <Typography variant="body2" noWrap sx={{ maxWidth: 400 }}>{log.message}</Typography>                      <TableCell>                      </TableCell>                        <Typography variant="body2" color="text.secondary">{log.node_id || '-'}</Typography>                      <TableCell>                      </TableCell>                        <Chip icon={<Icon style={{ fontSize: 14 }} />} label={cfg.label} color={cfg.color} size="small" variant="outlined" />                      <TableCell>                      </TableCell>                        </Typography>                          {dayjs(log.created_at).format('HH:mm:ss.SSS')}                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>                      <TableCell>                      </TableCell>                        {log.details && (isExpanded ? <CollapseIcon fontSize="small" /> : <ExpandIcon fontSize="small" />)}                      <TableCell>                      onClick={() => log.details && setExpandedRow(isExpanded ? null : log.id)}>                    <TableRow key={log.id} hover sx={{ cursor: log.details ? 'pointer' : 'default' }}                  <>                return (                const isExpanded = expandedRow === log.id;                const Icon = cfg.icon;                const cfg = levelConfig[log.level] || levelConfig.INFO;              {logs.map((log) => {            <TableBody>            </TableHead>              </TableRow>                <TableCell>耗时</TableCell>                <TableCell>消息</TableCell>                <TableCell>节点</TableCell>                <TableCell>级别</TableCell>                <TableCell>时间</TableCell>                <TableCell width={40}></TableCell>              <TableRow>            <TableHead>          <Table size="small">          {loading && <LinearProgress />}        <TableContainer>      <Card>      </Box>          onChange={(e) => setInstanceFilter(e.target.value)} sx={{ minWidth: 200 }} />        <TextField size="small" label="实例 ID" value={instanceFilter}        </FormControl>          </Select>            <MenuItem value="DEBUG">调试</MenuItem>            <MenuItem value="INFO">信息</MenuItem>            <MenuItem value="WARNING">警告</MenuItem>            <MenuItem value="ERROR">错误</MenuItem>            <MenuItem value="">全部</MenuItem>          <Select value={levelFilter} label="日志级别" onChange={(e) => setLevelFilter(e.target.value)}>          <InputLabel>日志级别</InputLabel>        <FormControl size="small" sx={{ minWidth: 130 }}>      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>      </Grid>        ))}          </Grid>            </Card>              <Typography variant="body2" color="text.secondary">{s.label}</Typography>              <Typography variant="h5" fontWeight={700}>{s.value}</Typography>            <Card sx={{ p: 2, textAlign: 'center', borderTop: `3px solid ${s.color}` }}>          <Grid item xs={6} sm={3} key={s.label}>        ].map((s) => (          { label: '信息', value: stats.info, color: '#22c55e' },          { label: '警告', value: stats.warnings, color: '#f59e0b' },          { label: '错误', value: stats.errors, color: '#ef4444' },          { label: '总计', value: stats.total, color: '#6366f1' },        {[      <Grid container spacing={2} sx={{ mb: 3 }}>      </Box>        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadLogs}>刷新</Button>        </Box>          <Typography variant="body2" color="text.secondary">查看流程执行的详细日志记录</Typography>          <Typography variant="h4" fontWeight={700}>执行日志</Typography>        <Box>      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>    <Box>  return (  };    info: logs.filter(l => l.level === 'INFO' || l.level === 'SUCCESS').length,    warnings: logs.filter(l => l.level === 'WARNING').length,    errors: logs.filter(l => l.level === 'ERROR').length,    total: logs.length,  const stats = {  };    finally { setLoading(false); }    } catch (err) { console.error(err); }      setLogs(res.data);      const res = await logApi.list(params);      if (instanceFilter) params.instance_id = instanceFilter;      if (levelFilter) params.level = levelFilter;      const params: any = {};    try {    setLoading(true);  const loadLogs = async () => {  useEffect(() => { loadLogs(); }, [levelFilter, instanceFilter]);  const [instanceFilter, setInstanceFilter] = useState(searchParams.get('instance_id') || '');  const [expandedRow, setExpandedRow] = useState<string | null>(null);  const [levelFilter, setLevelFilter] = useState('');  const [loading, setLoading] = useState(true);  const [logs, setLogs] = useState<any[]>([]);  const [searchParams] = useSearchParams();export default function Logs() {};  DEBUG: { color: 'default', icon: InfoIcon, label: 'DEBUG' },  SUCCESS: { color: 'success', icon: SuccessIcon, label: 'OK' },  ERROR: { color: 'error', icon: ErrorIcon, label: 'ERROR' },  WARNING: { color: 'warning', icon: WarnIcon, label: 'WARN' },  INFO: { color: 'info', icon: InfoIcon, label: 'INFO' },const levelConfig: Record<string, { color: 'success' | 'error' | 'warning' | 'info' | 'default'; icon: any; label: string }> = {import dayjs from 'dayjs';import { logApi } from '../api';} from '@mui/icons-material';  CheckCircle as SuccessIcon,  Info as InfoIcon, Warning as WarnIcon, Error as ErrorIcon,  Refresh as RefreshIcon, FilterList as FilterIcon,  ExpandMore as ExpandIcon, ExpandLess as CollapseIcon,import {} from '@mui/material';  Collapse, TextField, Grid,  LinearProgress, FormControl, InputLabel, Select, MenuItem,  TableHead, TableRow, Card, Chip, IconButton, Button,  Box, Typography, Table, TableBody, TableCell, TableContainer,import {import { useSearchParams } from 'react-router-dom';logs_tsx = r"""import { useState, useEffect } from 'react';# FILE 3: Logs.tsx"""}  );    </Box>      </Dialog>        </DialogActions>          <Button onClick={handleDelete} color="error" variant="contained">删除</Button>          <Button onClick={() => setDeleteDialog(null)}>取消</Button>        <DialogActions>        <DialogContent><Typography>确认删除该计划任务？</Typography></DialogContent>        <DialogTitle>确认删除</DialogTitle>      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>      </Dialog>        </DialogActions>          <Button onClick={handleSave} variant="contained">{editId ? '保存' : '创建'}</Button>          <Button onClick={() => setDialogOpen(false)}>取消</Button>        <DialogActions>        </DialogContent>          <FormControlLabel control={<Switch checked={form.is_active} onChange={(e) => setForm({...form, is_active: e.target.checked})} />} label="启用计划" />          </Box>            </Box>              ))}                  color={form.cron_expression === p.value ? 'primary' : 'default'} />                  onClick={() => setForm({...form, cron_expression: p.value})}                <Chip key={p.value} label={p.label} size="small" variant="outlined" clickable              {cronPresets.map((p) => (            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>快捷预设:</Typography>          <Box>            helperText="格式: 分 时 日 月 周 (例: 0 9 * * 1-5)" />          <TextField label="Cron 表达式" value={form.cron_expression} onChange={(e) => setForm({...form, cron_expression: e.target.value})} fullWidth size="small"          <TextField label="流程 ID" value={form.workflow_id} onChange={(e) => setForm({...form, workflow_id: e.target.value})} fullWidth size="small" />        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>        <DialogTitle>{editId ? '编辑计划' : '新建计划'}</DialogTitle>      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>      </Grid>        )}          </Grid>            </Card>              <Button sx={{ mt: 2 }} variant="outlined" onClick={() => setDialogOpen(true)}>创建第一个计划</Button>              <Typography color="text.secondary">暂无计划任务</Typography>              <ScheduleIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />            <Card sx={{ py: 6, textAlign: 'center' }}>          <Grid item xs={12}>        {!loading && schedules.length === 0 && (        ))}          </Grid>            </Card>              </CardContent>                </Box>                  <Tooltip title="删除"><IconButton size="small" color="error" onClick={() => setDeleteDialog(s.id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>                  <Tooltip title="编辑"><IconButton size="small" onClick={() => openEdit(s)}><EditIcon fontSize="small" /></IconButton></Tooltip>                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5, mt: 1 }}>                </Typography>                  上次执行: {s.last_run ? dayjs(s.last_run).format('MM-DD HH:mm') : '从未执行'}                <Typography variant="caption" color="text.secondary">                </Typography>                  下次执行: {s.next_run ? dayjs(s.next_run).format('MM-DD HH:mm') : '未计算'}                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>                <Chip label={s.cron_expression} size="small" variant="outlined" sx={{ mb: 1, fontFamily: 'monospace' }} />                </Box>                  <Switch size="small" checked={s.is_active} onChange={() => handleToggle(s.id, s.is_active)} />                  </Box>                    <Typography variant="h6" fontWeight={600}>{s.workflow_name || '未知流程'}</Typography>                    <ScheduleIcon color={s.is_active ? 'primary' : 'disabled'} />                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>              <CardContent>            <Card sx={{ position: 'relative', opacity: s.is_active ? 1 : 0.6, transition: 'opacity 0.3s' }}>          <Grid item xs={12} sm={6} md={4} key={s.id}>        {schedules.map((s) => (      <Grid container spacing={2}>      </Box>        </Button>          新建计划        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm({ workflow_id: '', cron_expression: '', is_active: true }); setDialogOpen(true); }}>        </Box>          <Typography variant="body2" color="text.secondary">管理流程的定时执行计划</Typography>          <Typography variant="h4" fontWeight={700}>计划任务</Typography>        <Box>      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>    <Box>  return (  };    setDialogOpen(true);    setForm({ workflow_id: schedule.workflow_id, cron_expression: schedule.cron_expression, is_active: schedule.is_active });    setEditId(schedule.id);  const openEdit = (schedule: any) => {  };    catch (err) { console.error(err); }    try { await scheduleApi.delete(deleteDialog); setDeleteDialog(null); loadSchedules(); }    if (!deleteDialog) return;  const handleDelete = async () => {  };    catch (err) { console.error(err); }    try { await scheduleApi.update(id, { is_active: !isActive }); loadSchedules(); }  const handleToggle = async (id: string, isActive: boolean) => {  };    } catch (err) { console.error(err); }      loadSchedules();      setForm({ workflow_id: '', cron_expression: '', is_active: true });      setDialogOpen(false); setEditId(null);      else { await scheduleApi.create(form); }      if (editId) { await scheduleApi.update(editId, form); }    try {  const handleSave = async () => {  };    finally { setLoading(false); }    catch (err) { console.error(err); }    try { const res = await scheduleApi.list(); setSchedules(res.data); }    setLoading(true);  const loadSchedules = async () => {  useEffect(() => { loadSchedules(); }, []);  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);  const [form, setForm] = useState({ workflow_id: '', cron_expression: '', is_active: true });  const [editId, setEditId] = useState<string | null>(null);  const [dialogOpen, setDialogOpen] = useState(false);  const [loading, setLoading] = useState(true);  const [schedules, setSchedules] = useState<any[]>([]);export default function Schedules() {];  { label: '每月1号 9:00', value: '0 9 1 * *' },  { label: '每周一 9:00', value: '0 9 * * 1' },  { label: '工作日 9:00', value: '0 9 * * 1-5' },  { label: '每天 18:00', value: '0 18 * * *' },  { label: '每天 9:00', value: '0 9 * * *' },  { label: '每小时', value: '0 * * * *' },const cronPresets = [import dayjs from 'dayjs';import { scheduleApi } from '../api';} from '@mui/icons-material';  Schedule as ScheduleIcon, PlayArrow as PlayIcon,  Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon,import {} from '@mui/material';  FormControl, InputLabel,  Switch, Chip, Tooltip, FormControlLabel, MenuItem, Select,  Dialog, DialogTitle, DialogContent, DialogActions, TextField,  Box, Typography, Card, CardContent, Grid, Button, IconButton,import {schedules_tsx = r"""import { useState, useEffect } from 'react';# FILE 2: Schedules.tsx"""}  );    </Box>      </Dialog>        </DialogActions>          <Button onClick={handleDelete} color="error" variant="contained">删除</Button>          <Button onClick={() => setDeleteDialog(null)}>取消</Button>        <DialogActions>        <DialogContent><Typography>确认删除该执行实例及其所有日志？</Typography></DialogContent>        <DialogTitle>确认删除</DialogTitle>      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>      </Card>        </TableContainer>          </Table>            </TableBody>              )}                </TableRow>                  </TableCell>                    <Typography color="text.secondary">暂无执行实例</Typography>                    <PlayIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>                <TableRow>              {!loading && instances.length === 0 && (              })}                );                  </TableRow>                    </TableCell>                      </Tooltip>                        </IconButton>                          <DeleteIcon fontSize="small" />                        <IconButton size="small" color="error" onClick={() => setDeleteDialog(inst.id)}>                      <Tooltip title="删除">                      )}                        </Tooltip>                          </IconButton>                            <StopIcon fontSize="small" />                          <IconButton size="small" color="warning" onClick={() => handleStop(inst.id)}>                        <Tooltip title="停止">                      {inst.status === 'running' && (                      </Tooltip>                        </IconButton>                          <ViewIcon fontSize="small" />                        <IconButton size="small" onClick={() => navigate('/logs?instance_id=' + inst.id)}>                      <Tooltip title="查看日志">                    <TableCell align="right">                    </TableCell>                      </Typography>                        {inst.finished_at ? dayjs(inst.finished_at).format('MM-DD HH:mm:ss') : '-'}                      <Typography variant="body2" color="text.secondary">                    <TableCell>                    </TableCell>                      </Typography>                        {inst.started_at ? dayjs(inst.started_at).format('MM-DD HH:mm:ss') : '-'}                      <Typography variant="body2" color="text.secondary">                    <TableCell>                    </TableCell>                      <Chip label={inst.triggered_by === 'manual' ? '手动' : '计划'} size="small" variant="outlined" />                    <TableCell>                    </TableCell>                      </Box>                        <Typography variant="caption">{inst.progress}%</Typography>                        <LinearProgress variant="determinate" value={inst.progress} sx={{ flex: 1, borderRadius: 5, height: 6 }} />                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>                    <TableCell sx={{ minWidth: 140 }}>                    <TableCell><Chip label={cfg.label} color={cfg.color} size="small" /></TableCell>                    </TableCell>                      <Typography variant="body2" fontWeight={500}>{inst.workflow_name || 'Unknown'}</Typography>                    <TableCell>                  <TableRow key={inst.id} hover>                return (                const cfg = statusConfig[inst.status] || statusConfig.pending;              {instances.map((inst) => {            <TableBody>            </TableHead>              </TableRow>                <TableCell align="right">操作</TableCell>                <TableCell>结束时间</TableCell>                <TableCell>开始时间</TableCell>                <TableCell>触发方式</TableCell>                <TableCell>进度</TableCell>                <TableCell>状态</TableCell>                <TableCell>流程名称</TableCell>              <TableRow>            <TableHead>          <Table>          {loading && <LinearProgress />}        <TableContainer>      <Card>      </Box>        </FormControl>          </Select>            <MenuItem value="pending">等待中</MenuItem>            <MenuItem value="failed">失败</MenuItem>            <MenuItem value="completed">已完成</MenuItem>            <MenuItem value="running">运行中</MenuItem>            <MenuItem value="">全部</MenuItem>          <Select value={statusFilter} label="状态筛选" onChange={(e) => setStatusFilter(e.target.value)}>          <InputLabel>状态筛选</InputLabel>        <FormControl size="small" sx={{ minWidth: 150 }}>      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>      </Box>        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadInstances}>刷新</Button>        </Box>          <Typography variant="body2" color="text.secondary">查看和管理流程执行实例</Typography>          <Typography variant="h4" fontWeight={700}>运行实例</Typography>        <Box>      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>    <Box>  return (  };    catch (err) { console.error(err); }    try { await instanceApi.delete(deleteDialog); setDeleteDialog(null); loadInstances(); }    if (!deleteDialog) return;  const handleDelete = async () => {  };    try { await instanceApi.stop(id); loadInstances(); } catch (err) { console.error(err); }  const handleStop = async (id: string) => {
    try { await instanceApi.stop(id); loadInstances(); } catch (err) { console.error(err); }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    try { await instanceApi.delete(deleteDialog); setDeleteDialog(null); loadInstances(); }
    catch (err) { console.error(err); }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4">运行实例</Typography>
          <Typography variant="body2" color="text.secondary">查看和管理流程执行实例</Typography>
        </Box>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadInstances}>刷新</Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>状态筛选</InputLabel>
          <Select value={statusFilter} label="状态筛选" onChange={(e) => setStatusFilter(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            <MenuItem value="running">运行中</MenuItem>
            <MenuItem value="completed">已完成</MenuItem>
            <MenuItem value="failed">失败</MenuItem>
            <MenuItem value="pending">等待中</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
        {['running', 'completed', 'failed', 'pending'].map((status) => {
          const count = instances.filter((i) => i.status === status).length;
          const cfg = statusConfig[status];
          return (
            <Chip key={status} label={`${cfg.label}: ${count}`} color={cfg.color}
              variant={statusFilter === status ? 'filled' : 'outlined'}
              onClick={() => setStatusFilter(statusFilter === status ? '' : status)}
              sx={{ cursor: 'pointer' }} />
          );
        })}
      </Box>

      <Card>
        <TableContainer>
          {loading && <LinearProgress />}
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>流程名称</TableCell>
                <TableCell>状态</TableCell>
                <TableCell>进度</TableCell>
                <TableCell>触发方式</TableCell>
                <TableCell>开始时间</TableCell>
                <TableCell>结束时间</TableCell>
                <TableCell align="right">操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {instances.map((inst) => {
                const cfg = statusConfig[inst.status] || statusConfig.pending;
                return (
                  <TableRow key={inst.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{inst.workflow_name || 'Unknown'}</Typography>
                      <Typography variant="caption" color="text.secondary">{inst.id.slice(0, 8)}...</Typography>
                    </TableCell>
                    <TableCell><Chip label={cfg.label} color={cfg.color} size="small" /></TableCell>
                    <TableCell sx={{ minWidth: 140 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LinearProgress variant="determinate" value={inst.progress}
                          sx={{ flex: 1, borderRadius: 5, height: 6 }}
                          color={inst.status === 'failed' ? 'error' : 'primary'} />
                        <Typography variant="caption" sx={{ minWidth: 35 }}>{inst.progress}%</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={inst.triggered_by === 'manual' ? '手动' : inst.triggered_by === 'schedule' ? '计划' : 'API'}
                        size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {inst.started_at ? dayjs(inst.started_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {inst.finished_at ? dayjs(inst.finished_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="查看日志">
                        <IconButton size="small" onClick={() => navigate(`/logs?instance_id=${inst.id}`)}>
                          <ViewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {(inst.status === 'running' || inst.status === 'pending') && (
                        <Tooltip title="停止">
                          <IconButton size="small" color="warning" onClick={() => handleStop(inst.id)}>
                            <StopIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="删除">
                        <IconButton size="small" color="error" onClick={() => setDeleteDialog(inst.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!loading && instances.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <PlayIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                    <Typography color="text.secondary">暂无执行实例</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent><Typography>确认删除该执行实例及其所有日志？</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(null)}>取消</Button>
          <Button onClick={handleDelete} color="error" variant="contained">删除</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
"""

# ============= Schedules.tsx =============
SCHEDULES = r"""import { useState, useEffect } from 'react';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Card, Chip, IconButton, Button, Switch,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  FormControl, InputLabel, Select, MenuItem, CircularProgress, Tooltip,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon,
  Schedule as ScheduleIcon, Refresh as RefreshIcon,
} from '@mui/icons-material';
import { scheduleApi, workflowApi } from '../api';
import dayjs from 'dayjs';

export default function Schedules() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', workflow_id: '', cron_expression: '0 9 * * *', is_active: true });
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [schedRes, wfRes] = await Promise.all([scheduleApi.list(), workflowApi.list()]);
      setSchedules(schedRes.data);
      setWorkflows(wfRes.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleOpenCreate = () => {
    setEditId(null);
    setForm({ name: '', workflow_id: '', cron_expression: '0 9 * * *', is_active: true });
    setDialogOpen(true);
  };

  const handleOpenEdit = (s: any) => {
    setEditId(s.id);
    setForm({ name: s.name, workflow_id: s.workflow_id, cron_expression: s.cron_expression, is_active: s.is_active });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editId) { await scheduleApi.update(editId, { name: form.name, cron_expression: form.cron_expression, is_active: form.is_active }); }
      else { await scheduleApi.create(form); }
      setDialogOpen(false);
      loadData();
    } catch (err) { console.error(err); }
  };

  const handleToggle = async (id: string) => {
    try { await scheduleApi.toggle(id); loadData(); } catch (err) { console.error(err); }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    try { await scheduleApi.delete(deleteDialog); setDeleteDialog(null); loadData(); }
    catch (err) { console.error(err); }
  };

  const cronPresets = [
    { label: '每5分钟', value: '*/5 * * * *' },
    { label: '每小时', value: '0 * * * *' },
    { label: '每天 9:00', value: '0 9 * * *' },
    { label: '每天 18:00', value: '0 18 * * *' },
    { label: '每周一 9:00', value: '0 9 * * 1' },
    { label: '每月1日', value: '0 0 1 * *' },
  ];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4">计划任务</Typography>
          <Typography variant="body2" color="text.secondary">设置定时执行的自动化任务</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadData}>刷新</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>新建计划</Button>
        </Box>
      </Box>

      <Card>
        <TableContainer>
          {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
          {!loading && (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>计划名称</TableCell>
                  <TableCell>关联流程</TableCell>
                  <TableCell>Cron 表达式</TableCell>
                  <TableCell>状态</TableCell>
                  <TableCell>上次执行</TableCell>
                  <TableCell>执行次数</TableCell>
                  <TableCell align="right">操作</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {schedules.map((sch) => (
                  <TableRow key={sch.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={500}>{sch.name}</Typography></TableCell>
                    <TableCell><Chip label={sch.workflow_name || 'Unknown'} size="small" variant="outlined" /></TableCell>
                    <TableCell><Typography variant="body2" sx={{ fontFamily: 'monospace' }}>{sch.cron_expression}</Typography></TableCell>
                    <TableCell>
                      <Switch checked={sch.is_active} onChange={() => handleToggle(sch.id)} size="small" color="success" />
                      <Typography variant="caption" color={sch.is_active ? 'success.main' : 'text.secondary'}>
                        {sch.is_active ? '启用' : '停用'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {sch.last_run ? dayjs(sch.last_run).format('MM-DD HH:mm') : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>{sch.run_count}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="编辑"><IconButton size="small" onClick={() => handleOpenEdit(sch)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="删除"><IconButton size="small" color="error" onClick={() => setDeleteDialog(sch.id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
                {schedules.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                      <ScheduleIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                      <Typography color="text.secondary">暂无计划任务</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </TableContainer>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? '编辑计划' : '新建计划'}</DialogTitle>
        <DialogContent>
          <TextField autoFocus margin="dense" label="计划名称" fullWidth value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} sx={{ mb: 2 }} />
          {!editId && (
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>关联流程</InputLabel>
              <Select value={form.workflow_id} label="关联流程" onChange={(e) => setForm({ ...form, workflow_id: e.target.value })}>
                {workflows.map((wf) => (<MenuItem key={wf.id} value={wf.id}>{wf.name}</MenuItem>))}
              </Select>
            </FormControl>
          )}
          <TextField margin="dense" label="Cron 表达式" fullWidth value={form.cron_expression}
            onChange={(e) => setForm({ ...form, cron_expression: e.target.value })}
            helperText="格式: 分 时 日 月 周 (如 0 9 * * * 表示每天9点)" sx={{ mb: 2 }} />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {cronPresets.map((p) => (
              <Chip key={p.value} label={p.label} size="small"
                variant={form.cron_expression === p.value ? 'filled' : 'outlined'}
                color={form.cron_expression === p.value ? 'primary' : 'default'}
                onClick={() => setForm({ ...form, cron_expression: p.value })} sx={{ cursor: 'pointer' }} />
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>取消</Button>
          <Button onClick={handleSave} variant="contained" disabled={!form.name || (!editId && !form.workflow_id)}>
            {editId ? '更新' : '创建'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent><Typography>确认删除该计划任务吗？</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(null)}>取消</Button>
          <Button onClick={handleDelete} color="error" variant="contained">删除</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
"""

# ============= Logs.tsx =============
LOGS = r"""import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Card, CardContent, Chip, Button, TextField,
  InputAdornment, FormControl, InputLabel, Select, MenuItem,
  LinearProgress, IconButton, Collapse, Grid,
} from '@mui/material';
import {
  Search as SearchIcon, Refresh as RefreshIcon,
  ExpandMore as ExpandIcon, ExpandLess as CollapseIcon,
  Description as LogIcon, Error as ErrorIcon,
  Warning as WarningIcon, Info as InfoIcon, BugReport as DebugIcon,
} from '@mui/icons-material';
import { logApi } from '../api';
import dayjs from 'dayjs';

const levelConfig: Record<string, { icon: any; color: string; chipColor: 'error' | 'warning' | 'info' | 'default' }> = {
  error: { icon: <ErrorIcon sx={{ fontSize: 16 }} />, color: '#ef4444', chipColor: 'error' },
  warning: { icon: <WarningIcon sx={{ fontSize: 16 }} />, color: '#f59e0b', chipColor: 'warning' },
  info: { icon: <InfoIcon sx={{ fontSize: 16 }} />, color: '#3b82f6', chipColor: 'info' },
  debug: { icon: <DebugIcon sx={{ fontSize: 16 }} />, color: '#6b7280', chipColor: 'default' },
};

export default function Logs() {
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState('');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const instanceId = searchParams.get('instance_id') || '';

  useEffect(() => { loadLogs(); loadStats(); }, [level, instanceId]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await logApi.list({ instance_id: instanceId || undefined, level: level || undefined, search: search || undefined });
      setLogs(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const loadStats = async () => {
    try { const res = await logApi.stats(instanceId || undefined); setStats(res.data); }
    catch (err) { console.error(err); }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4">执行日志</Typography>
          <Typography variant="body2" color="text.secondary">
            查看流程执行的详细日志记录{instanceId && ` · 实例 ${instanceId.slice(0, 8)}...`}
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadLogs}>刷新</Button>
      </Box>

      {stats && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            { label: '总日志', value: stats.total, color: '#6366f1' },
            { label: '信息', value: stats.info, color: '#3b82f6' },
            { label: '警告', value: stats.warnings, color: '#f59e0b' },
            { label: '错误', value: stats.errors, color: '#ef4444' },
          ].map((item) => (
            <Grid item xs={6} sm={3} key={item.label}>
              <Card>
                <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                  <Typography variant="caption" color="text.secondary">{item.label}</Typography>
                  <Typography variant="h5" fontWeight={700} sx={{ color: item.color }}>{item.value}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField placeholder="搜索日志..." size="small" value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadLogs()}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon color="action" /></InputAdornment> }}
          sx={{ minWidth: 280 }} />
        <FormControl size="small" sx={{ minWidth: 130 }}>
          <InputLabel>日志级别</InputLabel>
          <Select value={level} label="日志级别" onChange={(e) => setLevel(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            <MenuItem value="error">错误</MenuItem>
            <MenuItem value="warning">警告</MenuItem>
            <MenuItem value="info">信息</MenuItem>
            <MenuItem value="debug">调试</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Card>
        <TableContainer>
          {loading && <LinearProgress />}
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell width={40}></TableCell>
                <TableCell>级别</TableCell>
                <TableCell>消息</TableCell>
                <TableCell>节点</TableCell>
                <TableCell>动作类型</TableCell>
                <TableCell>耗时</TableCell>
                <TableCell>时间</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.map((log) => {
                const cfg = levelConfig[log.level] || levelConfig.info;
                const isExpanded = expandedId === log.id;
                return (
                  <>
                    <TableRow key={log.id} hover sx={{ cursor: 'pointer', bgcolor: log.level === 'error' ? 'rgba(239,68,68,0.03)' : 'inherit' }}
                      onClick={() => setExpandedId(isExpanded ? null : log.id)}>
                      <TableCell>
                        <IconButton size="small">
                          {isExpanded ? <CollapseIcon fontSize="small" /> : <ExpandIcon fontSize="small" />}
                        </IconButton>
                      </TableCell>
                      <TableCell><Chip icon={cfg.icon} label={log.level} color={cfg.chipColor} size="small" variant="outlined" /></TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {log.message}
                        </Typography>
                      </TableCell>
                      <TableCell><Typography variant="body2" color="text.secondary">{log.node_name || '-'}</Typography></TableCell>
                      <TableCell>{log.action_type && <Chip label={log.action_type} size="small" variant="outlined" />}</TableCell>
                      <TableCell>{log.duration_ms > 0 && <Typography variant="body2" color="text.secondary">{log.duration_ms}ms</Typography>}</TableCell>
                      <TableCell><Typography variant="body2" color="text.secondary">{dayjs(log.timestamp).format('HH:mm:ss.SSS')}</Typography></TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow key={`${log.id}-detail`}>
                        <TableCell colSpan={7} sx={{ py: 0 }}>
                          <Collapse in={isExpanded}>
                            <Box sx={{ py: 2, px: 2 }}>
                              <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>详细信息</Typography>
                              <Box sx={{ bgcolor: '#f8fafc', p: 2, borderRadius: 1, fontFamily: 'monospace', fontSize: 12, whiteSpace: 'pre-wrap', maxHeight: 200, overflow: 'auto' }}>
                                {JSON.stringify(log.details, null, 2) || '无详细信息'}
                              </Box>
                              {log.screenshot_path && (
                                <Box sx={{ mt: 1 }}><Typography variant="caption" color="text.secondary">截图: {log.screenshot_path}</Typography></Box>
                              )}
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                );
              })}
              {!loading && logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <LogIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                    <Typography color="text.secondary">暂无日志记录</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
"""

# ============= Elements.tsx =============
ELEMENTS = r"""import { useState, useEffect } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, CardActions, Button,
  IconButton, Chip, Dialog, DialogTitle, DialogContent, DialogActions as DActions,
  TextField, FormControl, InputLabel, Select, MenuItem, CircularProgress, Tooltip,
} from '@mui/material';
import {
  Delete as DeleteIcon, CropFree as CaptureIcon, Search as SearchIcon,
  Refresh as RefreshIcon, TouchApp, TextFields, Image as ImageIcon,
  CheckBox, Link, ArrowDropDown, Help,
} from '@mui/icons-material';
import { screenApi } from '../api';

const elementTypeConfig: Record<string, { label: string; icon: any; color: string }> = {
  button: { label: '按钮', icon: <TouchApp />, color: '#6366f1' },
  input: { label: '输入框', icon: <TextFields />, color: '#8b5cf6' },
  text: { label: '文本', icon: <TextFields />, color: '#06b6d4' },
  image: { label: '图片', icon: <ImageIcon />, color: '#ec4899' },
  checkbox: { label: '复选框', icon: <CheckBox />, color: '#10b981' },
  link: { label: '链接', icon: <Link />, color: '#3b82f6' },
  dropdown: { label: '下拉框', icon: <ArrowDropDown />, color: '#f59e0b' },
  custom: { label: '自定义', icon: <Help />, color: '#6b7280' },
};

export default function Elements() {
  const [elements, setElements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [captureDialog, setCaptureDialog] = useState(false);
  const [captureForm, setCaptureForm] = useState({ element_name: '', element_type: 'button', x: 0, y: 0, width: 200, height: 60 });
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => { loadElements(); }, [typeFilter]);

  const loadElements = async () => {
    setLoading(true);
    try { const res = await screenApi.listElements({ element_type: typeFilter || undefined }); setElements(res.data); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleCapture = async () => {
    try { const res = await screenApi.captureRegion(captureForm); if (res.data.success) { setCaptureDialog(false); loadElements(); } }
    catch (err) { console.error(err); }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    try { await screenApi.deleteElement(deleteDialog); setDeleteDialog(null); loadElements(); }
    catch (err) { console.error(err); }
  };

  const handleTestFind = async (elementId: string) => {
    try {
      const res = await screenApi.findElement({ template_id: elementId });
      if (res.data.success) { alert(`找到元素！位置: (${res.data.match.center_x}, ${res.data.match.center_y}), 置信度: ${(res.data.match.confidence * 100).toFixed(1)}%`); }
      else { alert('未在当前屏幕上找到该元素'); }
    } catch (err) { console.error(err); alert('查找失败'); }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4">元素库</Typography>
          <Typography variant="body2" color="text.secondary">管理捕获的 UI 元素，用于图像识别匹配</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadElements}>刷新</Button>
          <Button variant="contained" startIcon={<CaptureIcon />} onClick={() => setCaptureDialog(true)}>捕获元素</Button>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>元素类型</InputLabel>
          <Select value={typeFilter} label="元素类型" onChange={(e) => setTypeFilter(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            {Object.entries(elementTypeConfig).map(([key, cfg]) => (<MenuItem key={key} value={key}>{cfg.label}</MenuItem>))}
          </Select>
        </FormControl>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
      ) : (
        <Grid container spacing={2.5}>
          {elements.map((el) => {
            const typeCfg = elementTypeConfig[el.element_type] || elementTypeConfig.custom;
            return (
              <Grid item xs={12} sm={6} md={4} lg={3} key={el.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', transition: 'all 0.2s',
                  '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.1)', transform: 'translateY(-2px)' } }}>
                  <Box sx={{ height: 120, bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: el.thumbnail ? 'pointer' : 'default', overflow: 'hidden' }}
                    onClick={() => el.thumbnail && setPreviewImage(el.thumbnail)}>
                    {el.thumbnail ? (
                      <img src={`data:image/png;base64,${el.thumbnail}`} alt={el.name}
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                    ) : (<Box sx={{ color: typeCfg.color, opacity: 0.5 }}>{typeCfg.icon}</Box>)}
                  </Box>
                  <CardContent sx={{ flex: 1, pb: 1 }}>
                    <Typography variant="subtitle2" fontWeight={600} noWrap sx={{ mb: 0.5 }}>{el.name}</Typography>
                    <Chip icon={typeCfg.icon} label={typeCfg.label} size="small"
                      sx={{ bgcolor: `${typeCfg.color}15`, color: typeCfg.color, mb: 1 }} />
                    {el.width && el.height && (
                      <Typography variant="caption" display="block" color="text.secondary">
                        位置: ({Math.round(el.x)}, {Math.round(el.y)}) | 大小: {Math.round(el.width)}x{Math.round(el.height)}
                      </Typography>
                    )}
                    <Typography variant="caption" display="block" color="text.secondary">阈值: {el.match_threshold}</Typography>
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 1.5 }}>
                    <Tooltip title="在屏幕上查找">
                      <Button size="small" startIcon={<SearchIcon />} onClick={() => handleTestFind(el.id)}>查找</Button>
                    </Tooltip>
                    <Box sx={{ flex: 1 }} />
                    <Tooltip title="删除">
                      <IconButton size="small" color="error" onClick={() => setDeleteDialog(el.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
          {elements.length === 0 && (
            <Grid item xs={12}>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <CaptureIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                <Typography variant="h6" color="text.secondary">暂无捕获的元素</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  点击"捕获元素"按钮开始截取屏幕上的 UI 元素
                </Typography>
                <Button variant="contained" startIcon={<CaptureIcon />} onClick={() => setCaptureDialog(true)}>捕获元素</Button>
              </Box>
            </Grid>
          )}
        </Grid>
      )}

      <Dialog open={captureDialog} onClose={() => setCaptureDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>捕获屏幕元素</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            输入要截取的屏幕区域坐标。你也可以使用系统截图工具确定坐标位置。
          </Typography>
          <TextField margin="dense" label="元素名称" fullWidth value={captureForm.element_name}
            onChange={(e) => setCaptureForm({ ...captureForm, element_name: e.target.value })} sx={{ mb: 2 }} />
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>元素类型</InputLabel>
            <Select value={captureForm.element_type} label="元素类型"
              onChange={(e) => setCaptureForm({ ...captureForm, element_type: e.target.value })}>
              {Object.entries(elementTypeConfig).map(([key, cfg]) => (<MenuItem key={key} value={key}>{cfg.label}</MenuItem>))}
            </Select>
          </FormControl>
          <Grid container spacing={2}>
            <Grid item xs={6}><TextField label="X 坐标" type="number" fullWidth size="small" value={captureForm.x}
              onChange={(e) => setCaptureForm({ ...captureForm, x: parseInt(e.target.value) || 0 })} /></Grid>
            <Grid item xs={6}><TextField label="Y 坐标" type="number" fullWidth size="small" value={captureForm.y}
              onChange={(e) => setCaptureForm({ ...captureForm, y: parseInt(e.target.value) || 0 })} /></Grid>
            <Grid item xs={6}><TextField label="宽度" type="number" fullWidth size="small" value={captureForm.width}
              onChange={(e) => setCaptureForm({ ...captureForm, width: parseInt(e.target.value) || 0 })} /></Grid>
            <Grid item xs={6}><TextField label="高度" type="number" fullWidth size="small" value={captureForm.height}
              onChange={(e) => setCaptureForm({ ...captureForm, height: parseInt(e.target.value) || 0 })} /></Grid>
          </Grid>
        </DialogContent>
        <DActions>
          <Button onClick={() => setCaptureDialog(false)}>取消</Button>
          <Button onClick={handleCapture} variant="contained" disabled={!captureForm.element_name} startIcon={<CaptureIcon />}>捕获</Button>
        </DActions>
      </Dialog>

      <Dialog open={!!previewImage} onClose={() => setPreviewImage(null)} maxWidth="md">
        <DialogContent>
          {previewImage && <img src={`data:image/png;base64,${previewImage}`} alt="Preview" style={{ maxWidth: '100%' }} />}
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent><Typography>确认删除该元素及其模板图片？</Typography></DialogContent>
        <DActions>
          <Button onClick={() => setDeleteDialog(null)}>取消</Button>
          <Button onClick={handleDelete} color="error" variant="contained">删除</Button>
        </DActions>
      </Dialog>
    </Box>
  );
}
"""

files = {
    'Instances.tsx': INSTANCES,
    'Schedules.tsx': SCHEDULES,
    'Logs.tsx': LOGS,
    'Elements.tsx': ELEMENTS,
}

for name, content in files.items():
    path = os.path.join(PAGES_DIR, name)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f'{name}: {os.path.getsize(path)} bytes')

print('Done!')
