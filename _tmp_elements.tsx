import { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, CardMedia,
  CardActions, IconButton, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, Chip, Tooltip, Alert, Snackbar, CircularProgress,
} from '@mui/material';
import {
  CameraAlt as CameraIcon, Delete as DeleteIcon,
  Image as ImageIcon, Refresh as RefreshIcon, ZoomIn as ZoomInIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { screenApi } from '../api';

interface Element {
  id: string;
  name: string;
  element_type: string;
  description: string;
  workflow_id: string | null;
  screenshot_path: string | null;
  template_path: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  match_threshold: number;
  extra_data: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

const elementTypeConfig: Record<string, { label: string; color: 'primary' | 'secondary' | 'success' | 'warning' | 'info' }> = {
  button: { label: '\u6309\u94ae', color: 'primary' },
  image: { label: '\u56fe\u7247', color: 'secondary' },
  text: { label: '\u6587\u672c', color: 'success' },
  icon: { label: '\u56fe\u6807', color: 'warning' },
  input: { label: '\u8f93\u5165\u6846', color: 'info' },
};

export default function Elements() {
  const [elements, setElements] = useState<Element[]>([]);
  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState('');
  const [snackbar, setSnackbar] = useState<{
    open: boolean; message: string; severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  useEffect(() => { loadElements(); }, []);

  const loadElements = async () => {
    setLoading(true);
    try {
      const res = await screenApi.listElements();
      setElements(res.data);
    } catch (err) {
      console.error(err);
      showSnackbar('\u52a0\u8f7d\u5143\u7d20\u5931\u8d25', 'error');
    } finally { setLoading(false); }
  };

  const showSnackbar = (message: string, severity: 'success' | 'error') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCapture = async () => {
    setCapturing(true);
    try {
      await screenApi.capture();
      showSnackbar('\u622a\u56fe\u6210\u529f', 'success');
      loadElements();
    } catch (err) { console.error(err); showSnackbar('\u622a\u56fe\u5931\u8d25', 'error'); }
    finally { setCapturing(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await screenApi.deleteElement(deleteId);
      showSnackbar('\u5143\u7d20\u5df2\u5220\u9664', 'success');
      setDeleteDialogOpen(false); setDeleteId(null); loadElements();
    } catch (err) { console.error(err); showSnackbar('\u5220\u9664\u5931\u8d25', 'error'); }
  };

  const handlePreview = (src: string) => { setPreviewSrc(src); setPreviewOpen(true); };

  const totalCount = elements.length;
  const buttonCount = elements.filter((e) => e.element_type === 'button').length;
  const imageCount = elements.filter((e) => e.element_type === 'image').length;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ImageIcon sx={{ fontSize: 28 }} />
          <Typography variant="h5" fontWeight="bold">{'\u5143\u7d20\u5e93'}</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<RefreshIcon />} onClick={loadElements} variant="outlined">{'\u5237\u65b0'}</Button>
          <Button startIcon={capturing ? <CircularProgress size={18} /> : <CameraIcon />} onClick={handleCapture} variant="contained" disabled={capturing}>
            {capturing ? '\u622a\u56fe\u4e2d...' : '\u622a\u53d6\u5c4f\u5e55'}
          </Button>
        </Box>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="primary">{totalCount}</Typography>
            <Typography variant="body2" color="text.secondary">{'\u5143\u7d20\u603b\u6570'}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="secondary">{buttonCount}</Typography>
            <Typography variant="body2" color="text.secondary">{'\u6309\u94ae\u5143\u7d20'}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="success.main">{imageCount}</Typography>
            <Typography variant="body2" color="text.secondary">{'\u56fe\u7247\u5143\u7d20'}</Typography>
          </Paper>
        </Grid>
      </Grid>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      ) : elements.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}>
          <ImageIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>{'\u6682\u65e0\u5143\u7d20'}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{'\u70b9\u51fb\u201c\u622a\u53d6\u5c4f\u5e55\u201d\u5f00\u59cb\u6355\u83b7\u5c4f\u5e55\u5143\u7d20'}</Typography>
          <Button variant="contained" startIcon={<CameraIcon />} onClick={handleCapture}>{'\u5f00\u59cb\u622a\u56fe'}</Button>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {elements.map((el) => {
            const typeConf = elementTypeConfig[el.element_type] || { label: el.element_type, color: 'primary' as const };
            return (
              <Grid item xs={12} sm={6} md={4} lg={3} key={el.id}>
                <Card variant="outlined">
                  {el.template_path ? (
                    <CardMedia component="img" height="140" image={el.template_path} alt={el.name}
                      sx={{ objectFit: 'contain', bgcolor: 'grey.100', cursor: 'pointer' }}
                      onClick={() => handlePreview(el.template_path!)} />
                  ) : (
                    <Box sx={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'grey.100' }}>
                      <ImageIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                    </Box>
                  )}
                  <CardContent sx={{ pb: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Typography variant="subtitle2" noWrap sx={{ flex: 1 }}>{el.name}</Typography>
                      <Chip label={typeConf.label} size="small" color={typeConf.color} variant="outlined" />
                    </Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {'\u4f4d\u7f6e'}: ({el.x}, {el.y}) | {'\u5c3a\u5bf8'}: {el.width}x{el.height}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {'\u5339\u914d\u9608\u503c'}: {el.match_threshold}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {dayjs(el.created_at).format('YYYY-MM-DD HH:mm')}
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'flex-end', pt: 0 }}>
                    {el.template_path && (
                      <Tooltip title={'\u9884\u89c8'}>
                        <IconButton size="small" onClick={() => handlePreview(el.template_path!)}><ZoomInIcon fontSize="small" /></IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title={'\u5220\u9664'}>
                      <IconButton size="small" color="error" onClick={() => { setDeleteId(el.id); setDeleteDialogOpen(true); }}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} maxWidth="md">
        <DialogContent sx={{ p: 0 }}>
          <img src={previewSrc} alt="preview" style={{ width: '100%', display: 'block' }} />
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>{'\u786e\u8ba4\u5220\u9664'}</DialogTitle>
        <DialogContent>
          <Alert severity="warning">{'\u5220\u9664\u540e\u5c06\u65e0\u6cd5\u6062\u590d\uff0c\u786e\u5b9a\u8981\u5220\u9664\u8be5\u5143\u7d20\u5417\uff1f'}</Alert>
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
