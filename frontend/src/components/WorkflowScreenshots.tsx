/**
 * 流程截图管理组件
 * 用于管理流程相关的截图（增删改查），可在流程编辑器中作为对话框使用
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Dialog, DialogTitle, DialogContent, Box, Typography, Grid, Card,
  CardMedia, CardContent, CardActions, IconButton, Button, TextField,
  Tooltip, Chip, Alert, CircularProgress, Menu, MenuItem, ListItemIcon,
  ListItemText, InputAdornment, Divider,
} from '@mui/material';
import {
  Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon,
  Close as CloseIcon, Search as SearchIcon, CloudUpload as UploadIcon,
  Download as DownloadIcon, MoreVert as MoreIcon, Image as ImageIcon,
  ContentCopy as CopyIcon, CheckCircle as CheckIcon,
} from '@mui/icons-material';
import { screenApi } from '../api';

interface WorkflowScreenshot {
  id: string;
  name: string;
  element_type: string;
  image_path: string;
  thumbnail_path: string;
  width: number;
  height: number;
  created_at: string;
}

interface WorkflowScreenshotsProps {
  open: boolean;
  onClose: () => void;
  workflowId?: string;
  workflowName?: string;
}

export default function WorkflowScreenshots({
  open,
  onClose,
  workflowId,
  workflowName,
}: WorkflowScreenshotsProps) {
  const [screenshots, setScreenshots] = useState<WorkflowScreenshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuTargetId, setMenuTargetId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  // 加载截图列表
  const loadScreenshots = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await screenApi.listElements();
      // 过滤出截图类型的元素
      const items = (res.data || []).filter(
        (el: WorkflowScreenshot) => el.element_type === 'screenshot' || el.element_type === 'image'
      );
      setScreenshots(items);
    } catch (err: any) {
      setError('加载截图失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadScreenshots();
    }
  }, [open, loadScreenshots]);

  // 上传截图
  const handleUpload = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;

      setUploading(true);
      try {
        for (const file of Array.from(files)) {
          const reader = new FileReader();
          const base64 = await new Promise<string>((resolve) => {
            reader.onload = () => resolve((reader.result as string).split(',')[1]);
            reader.readAsDataURL(file);
          });

          await screenApi.saveCropped({
            image_data: base64,
            name: file.name.replace(/\.[^.]+$/, ''),
            element_type: 'screenshot',
            x: 0, y: 0,
            width: 0, height: 0,
          });
        }
        loadScreenshots();
      } catch (err: any) {
        setError('上传失败: ' + (err.response?.data?.detail || err.message));
      } finally {
        setUploading(false);
      }
    };
    input.click();
  };

  // 删除截图
  const handleDelete = async (id: string) => {
    try {
      await screenApi.deleteElement(id);
      setScreenshots((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError('删除失败');
    }
    setMenuAnchor(null);
    setMenuTargetId(null);
  };

  // 重命名截图
  const handleRename = async (id: string) => {
    if (!editName.trim()) return;
    try {
      await screenApi.updateElement(id, { name: editName.trim() });
      setScreenshots((prev) =>
        prev.map((s) => (s.id === id ? { ...s, name: editName.trim() } : s))
      );
      setEditingId(null);
    } catch {
      setError('重命名失败');
    }
  };

  // 过滤截图
  const filteredScreenshots = screenshots.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ImageIcon color="primary" />
          <Typography variant="h6" fontWeight={600}>
            截图管理
          </Typography>
          {workflowName && (
            <Chip label={workflowName} size="small" variant="outlined" />
          )}
          <Chip label={`${screenshots.length} 张`} size="small" color="primary" />
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* 工具栏 */}
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2, alignItems: 'center' }}>
          <TextField
            placeholder="搜索截图..."
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{ flex: 1, maxWidth: 300 }}
          />
          <Button
            variant="contained"
            startIcon={uploading ? <CircularProgress size={16} /> : <UploadIcon />}
            onClick={handleUpload}
            disabled={uploading}
            size="small"
          >
            上传截图
          </Button>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* 截图网格 */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : filteredScreenshots.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
            <ImageIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
            <Typography variant="h6">暂无截图</Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              点击"上传截图"添加流程相关的截图
            </Typography>
            <Button variant="outlined" startIcon={<UploadIcon />} onClick={handleUpload}>
              上传截图
            </Button>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {filteredScreenshots.map((item) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={item.id}>
                <Card
                  sx={{
                    borderRadius: 2,
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'divider',
                    transition: 'all 0.2s',
                    '&:hover': {
                      boxShadow: 4,
                      borderColor: 'primary.main',
                    },
                  }}
                >
                  <CardMedia
                    component="img"
                    height={160}
                    image={`/api/screen/image/${item.thumbnail_path || item.image_path}`}
                    alt={item.name}
                    sx={{ objectFit: 'cover', bgcolor: 'action.hover' }}
                    onError={(e: any) => {
                      e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE2MCIgZmlsbD0iI2YxZjVmOSIvPjx0ZXh0IHg9IjEwMCIgeT0iODAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk0YTNiOCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+5Zu+54mH5Yqg6L295aSx6LSlPC90ZXh0Pjwvc3ZnPg==';
                    }}
                  />
                  <CardContent sx={{ py: 1, px: 1.5 }}>
                    {editingId === item.id ? (
                      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                        <TextField
                          size="small"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRename(item.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          fullWidth
                          sx={{ '& .MuiInputBase-input': { fontSize: 13, py: 0.5 } }}
                        />
                        <IconButton size="small" onClick={() => handleRename(item.id)} color="primary">
                          <CheckIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    ) : (
                      <Typography variant="body2" fontWeight={500} noWrap>
                        {item.name}
                      </Typography>
                    )}
                    <Typography variant="caption" color="text.secondary">
                      {item.width > 0 ? `${item.width}×${item.height}` : '截图'} · {new Date(item.created_at).toLocaleDateString()}
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ pt: 0, px: 1, pb: 1 }}>
                    <Tooltip title="重命名">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditName(item.name);
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="删除">
                      <IconButton size="small" color="error" onClick={() => handleDelete(item.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </DialogContent>
    </Dialog>
  );
}
