#!/usr/bin/env python3
"""Generate Schedules.tsx for the RPA Copilot frontend."""

import os

content = r"""import { useState, useEffect, useCallback } from 'react';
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
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  InboxOutlined as EmptyIcon,
} from '@mui/icons-material';
import { scheduleApi, workflowApi } from '../api';
import dayjs from 'dayjs';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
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
}

interface Workflow {
  id: string;
  name: string;
}

interface ScheduleFormData {
  name: string;
  description: string;
  workflow_id: string;
  cron_expression: string;
}

const EMPTY_FORM: ScheduleFormData = {
  name: '',
  description: '',
  workflow_id: '',
  cron_expression: '',
};

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function Schedules() {
  /* ---- state ---------------------------------------------------- */
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(false);

  // create / edit dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ScheduleFormData>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // delete confirm dialog
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingName, setDeletingName] = useState('');

  // snackbar
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info' | 'warning';
  }>({ open: false, message: '', severity: 'success' });

  /* ---- helpers -------------------------------------------------- */

  const showMsg = useCallback(
    (message: string, severity: 'success' | 'error' | 'info' | 'warning' = 'success') => {
      setSnackbar({ open: true, message, severity });
    },
    [],
  );

  const fmtTime = (v: string | null) => {
    if (!v) return '-';
    return dayjs(v).format('YYYY-MM-DD HH:mm:ss');
  };

  /* ---- data fetching -------------------------------------------- */

  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await scheduleApi.list();
      const raw = res.data;
      const list: Schedule[] = Array.isArray(raw) ? raw : (raw as any)?.data ?? [];
      setSchedules(list);
    } catch {
      showMsg('\u52a0\u8f7d\u5b9a\u65f6\u4efb\u52a1\u5931\u8d25', 'error');
    } finally {
      setLoading(false);
    }
  }, [showMsg]);

  const fetchWorkflows = useCallback(async () => {
    try {
      const res = await workflowApi.list();
      const raw = res.data;
      const list: Workflow[] = Array.isArray(raw) ? raw : (raw as any)?.data ?? [];
      setWorkflows(list);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
    fetchWorkflows();
  }, [fetchSchedules, fetchWorkflows]);

  /* ---- toggle --------------------------------------------------- */

  const handleToggle = async (id: string) => {
    try {
      await scheduleApi.toggle(id);
      setSchedules((prev) =>
        prev.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s)),
      );
      showMsg('\u72b6\u6001\u5df2\u66f4\u65b0');
    } catch {
      showMsg('\u5207\u6362\u72b6\u6001\u5931\u8d25', 'error');
    }
  };

  /* ---- create / edit -------------------------------------------- */

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (s: Schedule) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      description: s.description ?? '',
      workflow_id: s.workflow_id,
      cron_expression: s.cron_expression,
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
      showMsg('\u8bf7\u586b\u5199\u5fc5\u8981\u5b57\u6bb5', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      if (editingId) {
        await scheduleApi.update(editingId, form);
        showMsg('\u5b9a\u65f6\u4efb\u52a1\u5df2\u66f4\u65b0');
      } else {
        await scheduleApi.create(form);
        showMsg('\u5b9a\u65f6\u4efb\u52a1\u5df2\u521b\u5efa');
      }
      closeDialog();
      fetchSchedules();
    } catch {
      showMsg(editingId ? '\u66f4\u65b0\u5931\u8d25' : '\u521b\u5efa\u5931\u8d25', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  /* ---- delete --------------------------------------------------- */

  const openDelete = (id: string, name: string) => {
    setDeletingId(id);
    setDeletingName(name);
    setDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await scheduleApi.delete(deletingId);
      showMsg('\u5b9a\u65f6\u4efb\u52a1\u5df2\u5220\u9664');
      setDeleteOpen(false);
      setDeletingId(null);
      fetchSchedules();
    } catch {
      showMsg('\u5220\u9664\u5931\u8d25', 'error');
    }
  };

  /* ---- render --------------------------------------------------- */

  return (
    <Box sx={{ p: 3 }}>
      {loading && <LinearProgress sx={{ mb: 2 }} />}

      {/* header */}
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
            {'\u5b9a\u65f6\u4efb\u52a1'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {'\u7ba1\u7406\u6d41\u7a0b\u7684\u81ea\u52a8\u6267\u884c\u8ba1\u5212'}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          {'\u65b0\u5efa\u4efb\u52a1'}
        </Button>
      </Box>

      {/* table */}
      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>{'\u4efb\u52a1\u540d\u79f0'}</TableCell>
              <TableCell>{'\u5173\u8054\u6d41\u7a0b'}</TableCell>
              <TableCell>{'Cron \u8868\u8fbe\u5f0f'}</TableCell>
              <TableCell align="center">{'\u542f\u7528\u72b6\u6001'}</TableCell>
              <TableCell>{'\u4e0b\u6b21\u6267\u884c'}</TableCell>
              <TableCell>{'\u4e0a\u6b21\u6267\u884c'}</TableCell>
              <TableCell align="center">{'\u64cd\u4f5c'}</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {schedules.length === 0 && !loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                  <EmptyIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography color="text.secondary">
                    {'\u6682\u65e0\u5b9a\u65f6\u4efb\u52a1'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              schedules.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {row.name}
                    </Typography>
                    {row.description && (
                      <Typography variant="caption" color="text.secondary">
                        {row.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{row.workflow_name ?? '-'}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                      {row.cron_expression}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Switch
                      size="small"
                      checked={row.is_active}
                      onChange={() => handleToggle(row.id)}
                    />
                  </TableCell>
                  <TableCell>{fmtTime(row.next_run_at)}</TableCell>
                  <TableCell>{fmtTime(row.last_run_at)}</TableCell>
                  <TableCell align="center">
                    <Tooltip title={'\u7f16\u8f91'}>
                      <IconButton size="small" onClick={() => openEdit(row)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={'\u5220\u9664'}>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => openDelete(row.id, row.name)}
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

      {/* create / edit dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingId ? '\u7f16\u8f91\u5b9a\u65f6\u4efb\u52a1' : '\u65b0\u5efa\u5b9a\u65f6\u4efb\u52a1'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label={'\u4efb\u52a1\u540d\u79f0'}
              fullWidth
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <TextField
              label={'\u63cf\u8ff0'}
              fullWidth
              multiline
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <FormControl fullWidth required>
              <InputLabel id="schedule-wf-label">{'\u5173\u8054\u6d41\u7a0b'}</InputLabel>
              <Select
                labelId="schedule-wf-label"
                label={'\u5173\u8054\u6d41\u7a0b'}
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
            <TextField
              label={'Cron\u8868\u8fbe\u5f0f'}
              fullWidth
              required
              value={form.cron_expression}
              onChange={(e) =>
                setForm((f) => ({ ...f, cron_expression: e.target.value }))
              }
              helperText={'\u4f8b\u5982: 0 9 * * * (\u6bcf\u5929\u0039\u70b9)'}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog}>{'\u53d6\u6d88'}</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={submitting}>
            {submitting
              ? '\u63d0\u4ea4\u4e2d...'
              : editingId
                ? '\u4fdd\u5b58'
                : '\u521b\u5efa'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* delete confirm dialog */}
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>{'\u786e\u8ba4\u5220\u9664'}</DialogTitle>
        <DialogContent>
          <Typography>
            {'\u786e\u5b9a\u8981\u5220\u9664\u5b9a\u65f6\u4efb\u52a1 '}
            <strong>{deletingName}</strong>
            {' \u5417\uff1f\u6b64\u64cd\u4f5c\u4e0d\u53ef\u64a4\u9500\u3002'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>{'\u53d6\u6d88'}</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>
            {'\u5220\u9664'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* snackbar */}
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
"""

target = os.path.join(
    os.path.dirname(__file__),
    'frontend', 'src', 'pages', 'Schedules.tsx',
)

with open(target, 'w', encoding='utf-8') as f:
    f.write(content)

print(f"Written {len(content)} bytes to {target}")
lines = content.count('\n')
print(f"Lines: {lines}")
