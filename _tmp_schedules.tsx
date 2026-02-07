import { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Switch, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, FormControl, InputLabel,
  MenuItem, Chip, Tooltip, Alert, Snackbar, Select, Card, CardActionArea,
  CardContent, Grid, SelectChangeEvent,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Schedule as ScheduleIcon, Refresh as RefreshIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { scheduleApi, workflowApi } from '../api';

interface Schedule {
  id: string;
  name: string;
  workflow_id: string;
  workflow_name?: string;
  cron_expression: string;
  is_active: boolean;
  last_run: string | null;
  run_count: string;
  next_run: string | null;
  created_at: string;
  updated_at: string;
}

interface Workflow {
  id: string;
  name: string;
}

const cronPresets = [
  { label: '\u6bcf5\u5206\u949f', value: '*/5 * * * *' },
  { label: '\u6bcf\u5c0f\u65f6', value: '0 * * * *' },
  { label: '\u6bcf\u5929 9:00', value: '0 9 * * *' },
  { label: '\u6bcf\u5929 18:00', value: '0 18 * * *' },
  { label: '\u5468\u4e00\u81f3\u5468\u4e94 9:00', value: '0 9 * * 1-5' },
  { label: '\u6bcf\u67081\u53f7 0:00', value: '0 0 1 * *' },
];

export default function Schedules() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formWorkflowId, setFormWorkflowId] = useState('');
  const [formCron, setFormCron] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [snackbar, setSnackbar] = useState<{
    open: boolean; message: string; severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [schedRes, wfRes] = await Promise.all([
        scheduleApi.list(), workflowApi.list(),
      ]);
      setSchedules(schedRes.data);
      setWorkflows(wfRes.data);
    } catch (err) {
      console.error(err);
      showSnackbar('\u52a0\u8f7d\u6570\u636e\u5931\u8d25', 'error');
    } finally { setLoading(false); }
  };

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleOpenCreate = () => {
    setEditingId(null); setFormName(''); setFormWorkflowId('');
    setFormCron(''); setFormDescription(''); setDialogOpen(true);
  };

  const handleOpenEdit = (schedule: Schedule) => {
    setEditingId(schedule.id); setFormName(schedule.name);
    setFormWorkflowId(schedule.workflow_id);
    setFormCron(schedule.cron_expression);
    setFormDescription(''); setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formWorkflowId || !formCron.trim()) {
      showSnackbar('\u8bf7\u586b\u5199\u5b8c\u6574\u4fe1\u606f', 'error'); return;
    }
    try {
      const data = { name: formName, workflow_id: formWorkflowId, cron_expression: formCron };
      if (editingId) {
        await scheduleApi.update(editingId, data);
        showSnackbar('\u5b9a\u65f6\u4efb\u52a1\u5df2\u66f4\u65b0', 'success');
      } else {
        await scheduleApi.create(data);
        showSnackbar('\u5b9a\u65f6\u4efb\u52a1\u5df2\u521b\u5efa', 'success');
      }
      setDialogOpen(false); loadData();
    } catch (err) { console.error(err); showSnackbar('\u4fdd\u5b58\u5931\u8d25', 'error'); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await scheduleApi.delete(deleteId);
      showSnackbar('\u5b9a\u65f6\u4efb\u52a1\u5df2\u5220\u9664', 'success');
      setDeleteDialogOpen(false); setDeleteId(null); loadData();
    } catch (err) { console.error(err); showSnackbar('\u5220\u9664\u5931\u8d25', 'error'); }
  };

  const handleToggle = async (id: string) => {
    try { await scheduleApi.toggle(id); loadData(); }
    catch (err) { console.error(err); showSnackbar('\u5207\u6362\u72b6\u6001\u5931\u8d25', 'error'); }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ScheduleIcon sx={{ fontSize: 28 }} />
          <Typography variant="h5" fontWeight="bold">{'\u5b9a\u65f6\u4efb\u52a1'}</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<RefreshIcon />} onClick={loadData} variant="outlined">{'\u5237\u65b0'}</Button>
          <Button startIcon={<AddIcon />} onClick={handleOpenCreate} variant="contained">{'\u65b0\u5efa\u5b9a\u65f6\u4efb\u52a1'}</Button>
        </Box>
      </Box>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>{'\u4efb\u52a1\u540d\u79f0'}</TableCell>
              <TableCell>{'\u5173\u8054\u5de5\u4f5c\u6d41'}</TableCell>
              <TableCell>{'Cron \u8868\u8fbe\u5f0f'}</TableCell>
              <TableCell align="center">{'\u542f\u7528'}</TableCell>
              <TableCell>{'\u4e0a\u6b21\u8fd0\u884c'}</TableCell>
              <TableCell align="center">{'\u8fd0\u884c\u6b21\u6570'}</TableCell>
              <TableCell align="center">{'\u64cd\u4f5c'}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {schedules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  <ScheduleIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography color="text.secondary">{'\u6682\u65e0\u5b9a\u65f6\u4efb\u52a1'}</Typography>
                </TableCell>
              </TableRow>
            ) : schedules.map((s) => (
              <TableRow key={s.id} hover>
                <TableCell><Typography fontWeight={500}>{s.name}</Typography></TableCell>
                <TableCell><Chip label={s.workflow_name || '\u672a\u77e5'} size="small" variant="outlined" /></TableCell>
                <TableCell><Chip label={s.cron_expression} size="small" sx={{ fontFamily: 'monospace' }} /></TableCell>
                <TableCell align="center">
                  <Switch checked={s.is_active} onChange={() => handleToggle(s.id)} size="small" />
                </TableCell>
                <TableCell>{s.last_run ? dayjs(s.last_run).format('MM-DD HH:mm:ss') : '-'}</TableCell>
                <TableCell align="center">{s.run_count}</TableCell>
                <TableCell align="center">
                  <Tooltip title={'\u7f16\u8f91'}>
                    <IconButton size="small" onClick={() => handleOpenEdit(s)}><EditIcon fontSize="small" /></IconButton>
                  </Tooltip>
                  <Tooltip title={'\u5220\u9664'}>
                    <IconButton size="small" color="error" onClick={() => { setDeleteId(s.id); setDeleteDialogOpen(true); }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? '\u7f16\u8f91\u5b9a\u65f6\u4efb\u52a1' : '\u65b0\u5efa\u5b9a\u65f6\u4efb\u52a1'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField label={'\u4efb\u52a1\u540d\u79f0'} value={formName} onChange={(e) => setFormName(e.target.value)} fullWidth required />
            <FormControl fullWidth required>
              <InputLabel>{'\u5173\u8054\u5de5\u4f5c\u6d41'}</InputLabel>
              <Select value={formWorkflowId} label={'\u5173\u8054\u5de5\u4f5c\u6d41'} onChange={(e: SelectChangeEvent) => setFormWorkflowId(e.target.value)}>
                {workflows.map((w) => (<MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>))}
              </Select>
            </FormControl>
            <TextField label={'Cron \u8868\u8fbe\u5f0f'} value={formCron} onChange={(e) => setFormCron(e.target.value)} fullWidth required placeholder="* * * * *" helperText={'\u5206 \u65f6 \u65e5 \u6708 \u5468'} />
            <Typography variant="subtitle2" color="text.secondary">{'\u5feb\u6377\u9009\u62e9\uff1a'}</Typography>
            <Grid container spacing={1}>
              {cronPresets.map((preset) => (
                <Grid item xs={4} key={preset.value}>
                  <Card variant="outlined" sx={{ border: formCron === preset.value ? 2 : 1, borderColor: formCron === preset.value ? 'primary.main' : 'divider' }}>
                    <CardActionArea onClick={() => setFormCron(preset.value)}>
                      <CardContent sx={{ py: 1, px: 1.5, '&:last-child': { pb: 1 } }}>
                        <Typography variant="body2" align="center">{preset.label}</Typography>
                        <Typography variant="caption" align="center" display="block" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{preset.value}</Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>
            <TextField label={'\u63cf\u8ff0'} value={formDescription} onChange={(e) => setFormDescription(e.target.value)} fullWidth multiline rows={2} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>{'\u53d6\u6d88'}</Button>
          <Button onClick={handleSave} variant="contained">{'\u4fdd\u5b58'}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>{'\u786e\u8ba4\u5220\u9664'}</DialogTitle>
        <DialogContent>
          <Alert severity="warning">{'\u5220\u9664\u540e\u5c06\u65e0\u6cd5\u6062\u590d\uff0c\u786e\u5b9a\u8981\u5220\u9664\u8be5\u5b9a\u65f6\u4efb\u52a1\u5417\uff1f'}</Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>{'\u53d6\u6d88'}</Button>
          <Button onClick={handleDelete} color="error" variant="contained">{'\u5220\u9664'}</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbar.severity} variant="filled">{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  );
}
