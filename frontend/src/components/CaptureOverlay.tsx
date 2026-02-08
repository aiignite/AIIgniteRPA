import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
  Alert,
} from '@mui/material';
import { CropFree as CropIcon } from '@mui/icons-material';

interface CaptureOverlayProps {
  open: boolean;
  screenshotDataUrl: string; // base64 全屏截图
  onCapture: (data: {
    name: string;
    element_type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    croppedDataUrl: string;
  }) => void;
  onClose: () => void;
}

/**
 * 截图区域选择覆盖层
 * 在全屏截图上，用户通过拖拽选择区域，然后命名保存
 */
export default function CaptureOverlay({ open, screenshotDataUrl, onCapture, onClose }: CaptureOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [endPos, setEndPos] = useState({ x: 0, y: 0 });
  const [selection, setSelection] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [elementName, setElementName] = useState('');
  const [elementType, setElementType] = useState('button');
  const [croppedPreview, setCroppedPreview] = useState('');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const scaleRef = useRef({ sx: 1, sy: 1 });

  // 加载截图到 canvas
  useEffect(() => {
    if (!open || !screenshotDataUrl || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      // 设置 canvas 大小为窗口大小
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      // 计算缩放比例（图片可能是高分辨率）
      scaleRef.current = {
        sx: img.naturalWidth / canvas.width,
        sy: img.naturalHeight / canvas.height,
      };
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = screenshotDataUrl;
    setSelection(null);
  }, [open, screenshotDataUrl]);

  // 绘制选区
  const drawSelection = useCallback((sx: number, sy: number, ex: number, ey: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const img = imgRef.current;
    if (!ctx || !canvas || !img) return;

    // 重绘背景
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // 蒙层
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 选区（清除蒙层以显示原图）
    const x = Math.min(sx, ex);
    const y = Math.min(sy, ey);
    const w = Math.abs(ex - sx);
    const h = Math.abs(ey - sy);

    if (w > 2 && h > 2) {
      ctx.clearRect(x, y, w, h);
      ctx.drawImage(img, x * scaleRef.current.sx, y * scaleRef.current.sy,
        w * scaleRef.current.sx, h * scaleRef.current.sy,
        x, y, w, h);

      // 选区边框
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 3]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);

      // 尺寸标签
      const realW = Math.round(w * scaleRef.current.sx);
      const realH = Math.round(h * scaleRef.current.sy);
      const label = `${realW} × ${realH}`;
      ctx.fillStyle = 'rgba(99, 102, 241, 0.9)';
      ctx.fillRect(x, y - 24, ctx.measureText(label).width + 16, 22);
      ctx.fillStyle = '#fff';
      ctx.font = '12px sans-serif';
      ctx.fillText(label, x + 8, y - 8);
    }
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setIsDrawing(true);
    setStartPos({ x, y });
    setEndPos({ x, y });
    setSelection(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setEndPos({ x, y });
    drawSelection(startPos.x, startPos.y, x, y);
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const x = Math.min(startPos.x, endPos.x);
    const y = Math.min(startPos.y, endPos.y);
    const w = Math.abs(endPos.x - startPos.x);
    const h = Math.abs(endPos.y - startPos.y);

    if (w < 10 || h < 10) {
      setSelection(null);
      return;
    }

    setSelection({ x, y, w, h });

    // 生成裁剪预览
    const cropCanvas = document.createElement('canvas');
    const realX = Math.round(x * scaleRef.current.sx);
    const realY = Math.round(y * scaleRef.current.sy);
    const realW = Math.round(w * scaleRef.current.sx);
    const realH = Math.round(h * scaleRef.current.sy);
    cropCanvas.width = realW;
    cropCanvas.height = realH;
    const cropCtx = cropCanvas.getContext('2d');
    if (cropCtx && imgRef.current) {
      cropCtx.drawImage(imgRef.current, realX, realY, realW, realH, 0, 0, realW, realH);
      setCroppedPreview(cropCanvas.toDataURL('image/png'));
    }

    // 打开命名对话框
    setElementName('');
    setElementType('button');
    setNameDialogOpen(true);
  };

  const handleSave = () => {
    if (!selection || !elementName.trim()) return;
    const realX = Math.round(selection.x * scaleRef.current.sx);
    const realY = Math.round(selection.y * scaleRef.current.sy);
    const realW = Math.round(selection.w * scaleRef.current.sx);
    const realH = Math.round(selection.h * scaleRef.current.sy);

    onCapture({
      name: elementName.trim(),
      element_type: elementType,
      x: realX,
      y: realY,
      width: realW,
      height: realH,
      croppedDataUrl: croppedPreview,
    });
    setNameDialogOpen(false);
    setSelection(null);
  };

  if (!open) return null;

  return (
    <>
      {/* 全屏截图覆盖层 */}
      <Box
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          cursor: isDrawing ? 'crosshair' : 'crosshair',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        />

        {/* 顶部提示条 */}
        <Box
          sx={{
            position: 'absolute',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            bgcolor: 'rgba(0,0,0,0.75)',
            color: '#fff',
            px: 3,
            py: 1,
            borderRadius: 2,
            display: 'flex',
            gap: 2,
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <CropIcon fontSize="small" />
          <Typography variant="body2">
            拖拽鼠标选择截图区域，松开后命名保存
          </Typography>
        </Box>

        {/* 取消按钮 */}
        <Button
          variant="contained"
          color="error"
          onClick={onClose}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 10000,
          }}
        >
          取消 (ESC)
        </Button>
      </Box>

      {/* 命名保存对话框 */}
      <Dialog
        open={nameDialogOpen}
        onClose={() => setNameDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        sx={{ zIndex: 10001 }}
      >
        <DialogTitle sx={{ fontWeight: 600 }}>保存截图元素</DialogTitle>
        <DialogContent>
          {croppedPreview && (
            <Box sx={{ mb: 2, textAlign: 'center', bgcolor: 'action.hover', borderRadius: 2, p: 1 }}>
              <img
                src={croppedPreview}
                alt="裁剪预览"
                style={{ maxWidth: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 8 }}
              />
            </Box>
          )}
          <TextField
            autoFocus
            label="元素名称"
            fullWidth
            value={elementName}
            onChange={(e) => setElementName(e.target.value)}
            placeholder="例如: 登录按钮、搜索框..."
            sx={{ mb: 2 }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
          />
          <FormControl fullWidth>
            <InputLabel>元素类型</InputLabel>
            <Select
              value={elementType}
              label="元素类型"
              onChange={(e) => setElementType(e.target.value)}
            >
              <MenuItem value="button">按钮</MenuItem>
              <MenuItem value="input">输入框</MenuItem>
              <MenuItem value="text">文本</MenuItem>
              <MenuItem value="image">图片</MenuItem>
              <MenuItem value="icon">图标</MenuItem>
              <MenuItem value="link">链接</MenuItem>
              <MenuItem value="checkbox">复选框</MenuItem>
              <MenuItem value="dropdown">下拉框</MenuItem>
              <MenuItem value="custom">自定义</MenuItem>
            </Select>
          </FormControl>
          {selection && (
            <Alert severity="info" sx={{ mt: 2 }}>
              选区: {Math.round(selection.x * scaleRef.current.sx)} × {Math.round(selection.y * scaleRef.current.sy)} → {Math.round(selection.w * scaleRef.current.sx)} × {Math.round(selection.h * scaleRef.current.sy)} px
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setNameDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSave} disabled={!elementName.trim()}>
            保存元素
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
