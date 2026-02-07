import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box, Typography, Button, IconButton, Chip, List, ListItemButton, ListItemIcon,
  ListItemText, Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress,
  Snackbar, Alert, Tooltip, TextField, Grid, Card, CardContent, Divider,
  InputAdornment, Badge, Paper, Menu, MenuItem,
} from '@mui/material';
import {
  Refresh as RefreshIcon, CameraAlt as CameraIcon,
  Delete as DeleteIcon, Visibility as ViewIcon, Image as ImageIcon,
  Search as SearchIcon, AccountTree as WorkflowIcon, AllInbox as AllIcon,
  Edit as EditIcon, CloudUpload as UploadIcon,
  PhotoLibrary as GalleryIcon,
} from '@mui/icons-material';
import { screenApi, workflowApi } from '../api';
import CaptureOverlay from '../components/CaptureOverlay';
import dayjs from 'dayjs';

// ==================== 类型定义 ====================

interface ElementItem {
  id: string;
  name: string;
  element_type: string;
  thumbnail: string | null;
  description: string;
  workflow_id: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  match_threshold: number;
  has_template: boolean;
  created_at: string;
}

interface WorkflowItem {
  id: string;
  name: string;
}

interface SnackState {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'info' | 'warning';
}

// ==================== 常量 ====================

const typeLabel: Record<string, string> = {
  button: '按钮', image: '图片', text: '文本', input: '输入框',
  link: '链接', icon: '图标', checkbox: '复选框', dropdown: '下拉框', custom: '自定义',
};

const typeChipColor: Record<string, 'primary' | 'success' | 'warning' | 'info' | 'error' | 'default'> = {
  button: 'primary', image: 'success', text: 'info', input: 'warning',
  link: 'error', icon: 'default', checkbox: 'warning', dropdown: 'info', custom: 'default',
};

const SIDEBAR_WIDTH = 260;

// ==================== 主组件 ====================

export default function Elements() {
  // ---------- 流程列表状态 ----------
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);

  // ---------- 元素状态 ----------
  const [elements, setElements] = useState<ElementItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  // 截图流程
  const [capturing, setCapturing] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');

  // 详情弹窗
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailElement, setDetailElement] = useState<ElementItem | null>(null);

  // 删除确认弹窗
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ElementItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // 重命名
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<ElementItem | null>(null);
  const [renameName, setRenameName] = useState('');

  // 上传
  const [uploading, setUploading] = useState(false);

  // 右键菜单
  const [contextMenu, setContextMenu] = useState<{ mouseX: number; mouseY: number; element: ElementItem } | null>(null);

  // 通知
  const [snack, setSnack] = useState<SnackState>({ open: false, message: '', severity: 'success' });

  // 元素数量计算 (按流程分组)
  const [elementCounts, setElementCounts] = useState<Record<string, number>>({});

  // ---------- 数据加载 ----------

  const showSnack = useCallback((message: string, severity: SnackState['severity'] = 'success') => {
    setSnack({ open: true, message, severity });
  }, []);

  /** 获取流程列表 */
  const fetchWorkflows = useCallback(async () => {
    try {
      const res = await workflowApi.list();
      const list = Array.isArray(res.data) ? res.data : res.data?.items || [];
      setWorkflows(list.map((w: any) => ({ id: w.id, name: w.name })));
    } catch {
      // 静默失败
    }
  }, []);

  /** 获取元素列表 */
  const fetchElements = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (selectedWorkflowId && selectedWorkflowId !== '_none') {
        params.workflow_id = selectedWorkflowId;
      }
      const res = await screenApi.listElements(params);
      let data: ElementItem[] = Array.isArray(res.data) ? res.data : [];
      // 未分类筛选
      if (selectedWorkflowId === '_none') {
        data = data.filter(el => !el.workflow_id);
      }
      setElements(data);
    } catch {
      showSnack('加载元素列表失败', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedWorkflowId, showSnack]);

  /** 加载所有元素的计数 (按 workflow 分组) */
  const fetchAllCounts = useCallback(async () => {
    try {
      const res = await screenApi.listElements({});
      const all: ElementItem[] = Array.isArray(res.data) ? res.data : [];
      const counts: Record<string, number> = { _all: all.length, _none: 0 };
      for (const el of all) {
        if (el.workflow_id) {
          counts[el.workflow_id] = (counts[el.workflow_id] || 0) + 1;
        } else {
          counts._none = (counts._none || 0) + 1;
        }
      }
      setElementCounts(counts);
    } catch {
      // 静默
    }
  }, []);

  useEffect(() => {
    fetchWorkflows();
    fetchAllCounts();
  }, [fetchWorkflows, fetchAllCounts]);

  useEffect(() => {
    fetchElements();
  }, [fetchElements]);

  // ---------- 计算属性 ----------

  const filteredElements = useMemo(() => {
    if (!searchText.trim()) return elements;
    const kw = searchText.trim().toLowerCase();
    return elements.filter(el => el.name.toLowerCase().includes(kw));
  }, [elements, searchText]);

  // ---------- 操作 ----------

  const handleCapture = async () => {
    setCapturing(true);
    try {
      const res = await screenApi.capture();
      const base64 = res.data?.image || res.data?.data;
      if (!base64) {
        showSnack('截图返回数据为空', 'error');
        return;
      }
      setScreenshotDataUrl(`data:image/png;base64,${base64}`);
      setOverlayOpen(true);
    } catch {
      showSnack('获取屏幕截图失败', 'error');
    } finally {
      setCapturing(false);
    }
  };

  const handleOverlayCapture = async (data: {
    name: string;
    element_type: string;
    x: number; y: number; width: number; height: number;
    croppedDataUrl: string;
  }) => {
    try {
      const imageData = data.croppedDataUrl.includes(',')
        ? data.croppedDataUrl.split(',')[1]
        : data.croppedDataUrl;

      await screenApi.saveCropped({
        image_data: imageData,
        name: data.name,
        element_type: data.element_type,
        x: data.x, y: data.y, width: data.width, height: data.height,
        workflow_id: (selectedWorkflowId && selectedWorkflowId !== '_none') ? selectedWorkflowId : undefined,
      });
      showSnack(`元素 "${data.name}" 保存成功`);
      setOverlayOpen(false);
      fetchElements();
      fetchAllCounts();
    } catch {
      showSnack('保存元素失败', 'error');
    }
  };

  /** 上传图片文件 */
  const handleUploadFile = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = async () => {
      if (!input.files || input.files.length === 0) return;
      setUploading(true);
      let count = 0;
      for (const file of Array.from(input.files)) {
        try {
          const reader = new FileReader();
          const b64 = await new Promise<string>((resolve) => {
            reader.onload = () => resolve((reader.result as string).split(',')[1]);
            reader.readAsDataURL(file);
          });
          const name = file.name.replace(/\.[^.]+$/, '');
          await screenApi.saveCropped({
            image_data: b64,
            name,
            element_type: 'image',
            x: 0, y: 0, width: 0, height: 0,
            workflow_id: (selectedWorkflowId && selectedWorkflowId !== '_none') ? selectedWorkflowId : undefined,
          });
          count++;
        } catch {
          showSnack(`上传 ${file.name} 失败`, 'error');
        }
      }
      setUploading(false);
      if (count > 0) {
        showSnack(`成功上传 ${count} 个元素`);
        fetchElements();
        fetchAllCounts();
      }
    };
    input.click();
  };

  const handleViewDetail = (el: ElementItem) => {
    setDetailElement(el);
    setDetailOpen(true);
    setContextMenu(null);
  };

  const handleDeleteClick = (el: ElementItem) => {
    setDeleteTarget(el);
    setDeleteOpen(true);
    setContextMenu(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await screenApi.deleteElement(deleteTarget.id);
      showSnack(`已删除 "${deleteTarget.name}"`);
      setDeleteOpen(false);
      setDeleteTarget(null);
      fetchElements();
      fetchAllCounts();
    } catch {
      showSnack('删除失败', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleRenameClick = (el: ElementItem) => {
    setRenameTarget(el);
    setRenameName(el.name);
    setRenameOpen(true);
    setContextMenu(null);
  };

  const handleRenameConfirm = async () => {
    if (!renameTarget || !renameName.trim()) return;
    try {
      await screenApi.updateElement(renameTarget.id, { name: renameName.trim() });
      showSnack('重命名成功');
      setRenameOpen(false);
      fetchElements();
    } catch {
      showSnack('重命名失败', 'error');
    }
  };

  const handleContextMenu = (e: React.MouseEvent, el: ElementItem) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ mouseX: e.clientX, mouseY: e.clientY, element: el });
  };

  // ==================== 渲染 ====================

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 64px)' }}>
      {/* ========== 左侧流程侧边栏 ========== */}
      <Paper
        elevation={0}
        sx={{
          width: SIDEBAR_WIDTH,
          minWidth: SIDEBAR_WIDTH,
          borderRight: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <GalleryIcon color="primary" fontSize="small" />
            元素库
          </Typography>
          <Typography variant="caption" color="text.secondary">
            按流程管理图像元素
          </Typography>
        </Box>

        <Divider />

        <List sx={{ flex: 1, overflow: 'auto', py: 0.5 }}>
          <ListItemButton
            selected={selectedWorkflowId === null}
            onClick={() => setSelectedWorkflowId(null)}
            sx={{ py: 1, borderRadius: 1, mx: 0.5 }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              <AllIcon fontSize="small" color={selectedWorkflowId === null ? 'primary' : 'inherit'} />
            </ListItemIcon>
            <ListItemText
              primary="全部元素"
              primaryTypographyProps={{ fontSize: 14, fontWeight: selectedWorkflowId === null ? 600 : 400 }}
            />
            <Badge
              badgeContent={elementCounts._all || 0}
              color="primary"
              max={999}
              sx={{ '& .MuiBadge-badge': { fontSize: 11, minWidth: 20 } }}
            />
          </ListItemButton>

          <ListItemButton
            selected={selectedWorkflowId === '_none'}
            onClick={() => setSelectedWorkflowId('_none')}
            sx={{ py: 1, borderRadius: 1, mx: 0.5 }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              <ImageIcon fontSize="small" color={selectedWorkflowId === '_none' ? 'primary' : 'inherit'} />
            </ListItemIcon>
            <ListItemText
              primary="未分类"
              primaryTypographyProps={{ fontSize: 14, fontWeight: selectedWorkflowId === '_none' ? 600 : 400 }}
            />
            <Badge
              badgeContent={elementCounts._none || 0}
              color="default"
              max={999}
              sx={{ '& .MuiBadge-badge': { fontSize: 11, minWidth: 20 } }}
            />
          </ListItemButton>

          <Divider sx={{ my: 0.5 }} />

          {workflows.map(wf => (
            <ListItemButton
              key={wf.id}
              selected={selectedWorkflowId === wf.id}
              onClick={() => setSelectedWorkflowId(wf.id)}
              sx={{ py: 1, borderRadius: 1, mx: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <WorkflowIcon fontSize="small" color={selectedWorkflowId === wf.id ? 'primary' : 'inherit'} />
              </ListItemIcon>
              <ListItemText
                primary={wf.name}
                primaryTypographyProps={{
                  fontSize: 14,
                  fontWeight: selectedWorkflowId === wf.id ? 600 : 400,
                  noWrap: true,
                }}
              />
              {(elementCounts[wf.id] || 0) > 0 && (
                <Badge
                  badgeContent={elementCounts[wf.id]}
                  color="primary"
                  max={999}
                  sx={{ '& .MuiBadge-badge': { fontSize: 11, minWidth: 20 } }}
                />
              )}
            </ListItemButton>
          ))}

          {workflows.length === 0 && (
            <Box sx={{ px: 2, py: 3, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                暂无流程
              </Typography>
            </Box>
          )}
        </List>
      </Paper>

      {/* ========== 右侧元素区域 ========== */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* 顶部工具栏 */}
        <Box sx={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          px: 3, py: 1.5, borderBottom: '1px solid', borderColor: 'divider',
          flexWrap: 'wrap', gap: 1,
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="h6" fontWeight={700}>
              {selectedWorkflowId === null
                ? '全部元素'
                : selectedWorkflowId === '_none'
                  ? '未分类元素'
                  : workflows.find(w => w.id === selectedWorkflowId)?.name || '元素'}
            </Typography>
            <Chip
              label={`${filteredElements.length} 个`}
              size="small"
              color="primary"
              variant="outlined"
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TextField
              size="small"
              placeholder="搜索元素..."
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
              }}
              sx={{ width: 200 }}
            />
            <Tooltip title="刷新">
              <IconButton onClick={() => { fetchElements(); fetchAllCounts(); }} disabled={loading} size="small">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Button
              variant="outlined"
              startIcon={uploading ? <CircularProgress size={16} /> : <UploadIcon />}
              onClick={handleUploadFile}
              disabled={uploading}
              size="small"
            >
              上传图片
            </Button>
            <Button
              variant="contained"
              startIcon={capturing ? <CircularProgress size={16} color="inherit" /> : <CameraIcon />}
              onClick={handleCapture}
              disabled={capturing}
              size="small"
            >
              屏幕截图
            </Button>
          </Box>
        </Box>

        {/* 元素内容区 */}
        <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
              <CircularProgress />
            </Box>
          ) : filteredElements.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 10 }}>
              <ImageIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 1 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {searchText ? '没有找到匹配的元素' : '暂无元素'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {searchText ? '尝试其他关键词' : '点击「上传图片」添加元素，或使用「屏幕截图」从屏幕捕获'}
              </Typography>
              {!searchText && (
                <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                  <Button variant="outlined" startIcon={<UploadIcon />} onClick={handleUploadFile}>
                    上传图片
                  </Button>
                  <Button variant="contained" startIcon={<CameraIcon />} onClick={handleCapture}>
                    屏幕截图
                  </Button>
                </Box>
              )}
            </Box>
          ) : (
            <Grid container spacing={2}>
              {filteredElements.map(el => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={el.id}>
                  <Card
                    sx={{
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      '&:hover': { boxShadow: 6, transform: 'translateY(-2px)' },
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                    onClick={() => handleViewDetail(el)}
                    onContextMenu={(e) => handleContextMenu(e, el)}
                  >
                    <Box
                      sx={{
                        height: 140, bgcolor: 'grey.50',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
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
                        <ImageIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                      )}
                    </Box>

                    <CardContent sx={{ py: 1.5, px: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="subtitle2" fontWeight={600} noWrap sx={{ maxWidth: '65%' }}>
                          {el.name}
                        </Typography>
                        <Chip
                          label={typeLabel[el.element_type] || el.element_type}
                          color={typeChipColor[el.element_type] || 'default'}
                          size="small"
                          sx={{ height: 20, fontSize: 11 }}
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {dayjs(el.created_at).format('YYYY-MM-DD HH:mm')}
                        {el.width > 0 && el.height > 0 && ` · ${Math.round(el.width)}×${Math.round(el.height)}`}
                      </Typography>

                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 'auto', pt: 0.5, gap: 0.5 }}>
                        <Tooltip title="重命名">
                          <IconButton size="small" onClick={e => { e.stopPropagation(); handleRenameClick(el); }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="查看详情">
                          <IconButton size="small" onClick={e => { e.stopPropagation(); handleViewDetail(el); }}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="删除">
                          <IconButton size="small" color="error" onClick={e => { e.stopPropagation(); handleDeleteClick(el); }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      </Box>

      {/* ========== 右键菜单 ========== */}
      <Menu
        open={contextMenu !== null}
        onClose={() => setContextMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={contextMenu ? { top: contextMenu.mouseY, left: contextMenu.mouseX } : undefined}
      >
        <MenuItem onClick={() => contextMenu && handleViewDetail(contextMenu.element)}>
          <ViewIcon fontSize="small" sx={{ mr: 1 }} /> 查看详情
        </MenuItem>
        <MenuItem onClick={() => contextMenu && handleRenameClick(contextMenu.element)}>
          <EditIcon fontSize="small" sx={{ mr: 1 }} /> 重命名
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => contextMenu && handleDeleteClick(contextMenu.element)} sx={{ color: 'error.main' }}>
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} /> 删除
        </MenuItem>
      </Menu>

      {/* ========== CaptureOverlay ========== */}
      <CaptureOverlay
        open={overlayOpen}
        screenshotDataUrl={screenshotDataUrl}
        onCapture={handleOverlayCapture}
        onClose={() => setOverlayOpen(false)}
      />

      {/* ========== 详情对话框 ========== */}
      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth>
        {detailElement && (
          <>
            <DialogTitle sx={{ fontWeight: 700 }}>{detailElement.name}</DialogTitle>
            <DialogContent dividers>
              {detailElement.thumbnail && (
                <Box sx={{ textAlign: 'center', mb: 2, bgcolor: 'grey.50', borderRadius: 1, p: 2 }}>
                  <Box
                    component="img"
                    src={`data:image/png;base64,${detailElement.thumbnail}`}
                    alt={detailElement.name}
                    sx={{
                      maxWidth: '100%', maxHeight: 300, objectFit: 'contain',
                      borderRadius: 1, border: '1px solid', borderColor: 'divider',
                    }}
                  />
                </Box>
              )}
              <Grid container spacing={1.5}>
                {([
                  ['类型', typeLabel[detailElement.element_type] || detailElement.element_type],
                  ['坐标', `(${detailElement.x}, ${detailElement.y})`],
                  ['尺寸', detailElement.width > 0 ? `${Math.round(detailElement.width)} × ${Math.round(detailElement.height)}` : '未知'],
                  ['匹配阈值', `${detailElement.match_threshold}`],
                  ['所属流程', workflows.find(w => w.id === detailElement.workflow_id)?.name || '未分配'],
                  ['创建时间', dayjs(detailElement.created_at).format('YYYY-MM-DD HH:mm:ss')],
                  ['描述', detailElement.description || '无'],
                ] as [string, string][]).map(([k, v]) => (
                  <Grid item xs={6} key={k}>
                    <Typography variant="caption" color="text.secondary">{k}</Typography>
                    <Typography variant="body2">{v}</Typography>
                  </Grid>
                ))}
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDetailOpen(false)}>关闭</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* ========== 重命名对话框 ========== */}
      <Dialog open={renameOpen} onClose={() => setRenameOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>重命名元素</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            value={renameName}
            onChange={e => setRenameName(e.target.value)}
            label="元素名称"
            sx={{ mt: 1 }}
            onKeyDown={e => { if (e.key === 'Enter') handleRenameConfirm(); }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRenameOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleRenameConfirm} disabled={!renameName.trim()}>
            确认
          </Button>
        </DialogActions>
      </Dialog>

      {/* ========== 删除确认 ========== */}
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent>
          <Typography>
            确定要删除元素 <strong>{deleteTarget?.name}</strong> 吗？此操作不可撤销。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} disabled={deleting}>取消</Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {deleting ? '删除中...' : '删除'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ========== Snackbar ========== */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snack.severity}
          variant="filled"
          onClose={() => setSnack(prev => ({ ...prev, open: false }))}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
