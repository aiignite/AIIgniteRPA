import { useState, useEffect } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  CircularProgress,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  Search as SearchIcon,
  ImageSearch as ImageSearchIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import { screenApi } from '../api';

interface ElementItem {
  id: string;
  name: string;
  element_type: string;
  thumbnail: string | null;
  width: number;
  height: number;
  created_at: string;
}

interface ImageBrowserProps {
  open: boolean;
  onSelect: (element: { id: string; name: string; thumbnail: string | null }) => void;
  onClose: () => void;
}

/**
 * 图片元素浏览选择器
 * 用于在流程编辑器中选择已保存的截图元素
 */
export default function ImageBrowser({ open, onSelect, onClose }: ImageBrowserProps) {
  const [elements, setElements] = useState<ElementItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setSelectedId(null);
    setSearch('');
    screenApi.listElements()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.data ?? [];
        setElements(list);
      })
      .catch(() => setElements([]))
      .finally(() => setLoading(false));
  }, [open]);

  const filtered = elements.filter((el) =>
    !search || el.name.toLowerCase().includes(search.toLowerCase()) || el.element_type.includes(search)
  );

  const handleConfirm = () => {
    const el = elements.find((e) => e.id === selectedId);
    if (el) {
      onSelect({ id: el.id, name: el.name, thumbnail: el.thumbnail });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ImageSearchIcon color="primary" />
        选择图片元素
      </DialogTitle>
      <DialogContent dividers>
        {/* 搜索栏 */}
        <TextField
          fullWidth
          size="small"
          placeholder="搜索元素名称..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ mb: 2 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />

        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {!loading && filtered.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
            <ImageSearchIcon sx={{ fontSize: 48, mb: 1, opacity: 0.4 }} />
            <Typography>暂无图片元素</Typography>
            <Typography variant="caption">请先在元素库中截图保存元素</Typography>
          </Box>
        )}

        {!loading && filtered.length > 0 && (
          <Grid container spacing={1.5}>
            {filtered.map((el) => {
              const isSelected = selectedId === el.id;
              return (
                <Grid item xs={6} sm={4} md={3} key={el.id}>
                  <Card
                    variant="outlined"
                    sx={{
                      cursor: 'pointer',
                      border: isSelected ? '2px solid' : '1px solid',
                      borderColor: isSelected ? 'primary.main' : 'divider',
                      bgcolor: isSelected ? 'primary.50' : 'transparent',
                      transition: 'all 0.15s',
                      '&:hover': { boxShadow: 3 },
                      position: 'relative',
                    }}
                    onClick={() => setSelectedId(el.id)}
                    onDoubleClick={() => {
                      onSelect({ id: el.id, name: el.name, thumbnail: el.thumbnail });
                    }}
                  >
                    {isSelected && (
                      <CheckIcon
                        color="primary"
                        sx={{ position: 'absolute', top: 4, right: 4, fontSize: 20 }}
                      />
                    )}
                    <Box
                      sx={{
                        height: 100,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: 'action.hover',
                        overflow: 'hidden',
                      }}
                    >
                      {el.thumbnail ? (
                        <Box
                          component="img"
                          src={`data:image/png;base64,${el.thumbnail}`}
                          alt={el.name}
                          sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <ImageSearchIcon sx={{ fontSize: 32, color: 'text.disabled' }} />
                      )}
                    </Box>
                    <CardContent sx={{ py: 1, px: 1.5, '&:last-child': { pb: 1 } }}>
                      <Typography variant="caption" noWrap fontWeight={600}>
                        {el.name}
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                        <Chip label={el.element_type} size="small" variant="outlined" sx={{ height: 18, fontSize: 10 }} />
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
                          {el.width}×{el.height}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
          {filtered.length} 个元素 {selectedId ? '· 已选择 1 个' : '· 双击快速选择'}
        </Typography>
        <Button onClick={onClose}>取消</Button>
        <Button variant="contained" onClick={handleConfirm} disabled={!selectedId}>
          选择
        </Button>
      </DialogActions>
    </Dialog>
  );
}
