import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, CardMedia, Grid, Button,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Tooltip, Chip, CardActions, Paper, Alert, Snackbar,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  CropFree as CaptureIcon, Image as ImageIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { screenApi } from '../api';

interface ScreenElement {
  id: string;
  name: string;
  element_type: string;
  image_path: string;
  match_threshold: number;
  workflow_id: string | null;
  extra_data: Record<string, unknown>;
  created_at: string;
}

export default function Elements() {
  const [elements, setElements] = useState<ScreenElement[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await screenApi.listElements();
      setElements(Array.isArray(res.data) ? res.data : []);
    } catch {
      setSnackbar({ open: true, message: '获取元素失败', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCapture = async () => {
    try {
      await screenApi.capture();
      setSnackbar({ open: true, message: '截图成功', severity: 'success' });
      loadData();
    } catch {
      setSnackbar({ open: true, message: '截图失败', severity: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await screenApi.deleteElement(id);
      setSnackbar({ open: true, message: '删除成功', severity: 'success' });
      setDeleteDialog(null);
      loadData();
    } catch {
      setSnackbar({ open: true, message: '删除失败', severity: 'error' });
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">元素库</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadData}>
            刷新
          </Button>
          <Button variant="contained" startIcon={<CaptureIcon />} onClick={handleCapture}>
            屏幕截图
          </Button>
        </Box>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h3" color="primary">{elements.length}</Typography>
            <Typography color="text.secondary">元素总数</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h3" color="success.main">
              {elements.filter((e) => e.element_type === 'button').length}
            </Typography>
            <Typography color="text.secondary">按钮元紎</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h3" color="info.main">
              {elements.filter((e) => e.element_type === 'image').length}
            </Typography>
            <Typography color="text.secondary">图片元素</Typography>
          </Paper>
        </Grid>
      </Grid>

      {elements.length === 0 && !loading ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}>
          <ImageIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            暂无元素
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            使用屏幕截图功能捕获屏幕元素
          </Typography>
          <Button variant="contained" startIcon={<CaptureIcon />} onClick={handleCapture}>
            开始截图
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {elements.map((el) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={el.id}>
              <Card elevation={2} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                {el.image_path ? (
                  <CardMedia
                    component="img"
                    height="140"
                    image={'/api/uploads/' + el.image_path}
                    alt={el.name}
                    sx={{ objectFit: 'contain', bgcolor: 'action.hover', cursor: 'pointer' }}
                    onClick={() => setPreviewImage(el.image_path)}
                  />
                ) : (
                  <Box
                    sx={{
                      height: 140, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', bgcolor: 'action.hover',
                    }}
                  >
                    <ImageIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                  </Box>
                )}
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle1" fontWeight="bold" noWrap>
                    {el.name}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap' }}>
                    <Chip label={el.element_type} size="small" color="primary" variant="outlined" />
                    <Chip
                      label={'匹配 ' + (el.match_threshold * 100).toFixed(0) + '%'}
                      size="small"
                      color="secondary"
                      variant="outlined"
                    />
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    {el.created_at ? dayjs(el.created_at).format('YYYY-MM-DD HH:mm') : ''}
                  </Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: 'flex-end', pt: 0 }}>
                  <Tooltip title="删除">
                    <IconButton size="small" color="error" onClick={() => setDeleteDialog(el.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={!!previewImage} onClose={() => setPreviewImage(null)} maxWidth="md" fullWidth>
        <DialogTitle>图片预觊</DialogTitle>
        <DialogContent>
          {previewImage && (
            <Box sx={{ textAlign: 'center' }}>
              <img
                src={'/api/uploads/' + previewImage}
                alt="预览"
                style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewImage(null)}>关闭</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent>
          <Typography>确定要删除该元素吗？</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(null)}>取消</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => deleteDialog && handleDelete(deleteDialog)}
          >
            删除
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
