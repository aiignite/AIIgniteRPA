/**
 * 键盘快捷键帮助面板 — 按 ? 键打开
 */
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
  Box,
  Chip,
  Divider,
  useTheme,
  alpha,
  IconButton,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

interface ShortcutHelpProps {
  open: boolean;
  onClose: () => void;
}

interface ShortcutItem {
  keys: string[];
  description: string;
}

interface ShortcutGroup {
  title: string;
  shortcuts: ShortcutItem[];
}

const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
const modKey = isMac ? '⌘' : 'Ctrl';

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: '全局',
    shortcuts: [
      { keys: [modKey, 'K'], description: '打开命令面板' },
      { keys: ['?'], description: '显示快捷键帮助' },
    ],
  },
  {
    title: '命令面板',
    shortcuts: [
      { keys: ['↑', '↓'], description: '上下导航' },
      { keys: ['Enter'], description: '执行选中项' },
      { keys: ['ESC'], description: '关闭面板' },
    ],
  },
  {
    title: '列表页面',
    shortcuts: [
      { keys: ['R'], description: '刷新数据（支持实例、日志页）' },
    ],
  },
];

export default function ShortcutHelp({ open, onClose }: ShortcutHelpProps) {
  const theme = useTheme();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          bgcolor: 'background.paper',
          backgroundImage: 'none',
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box component="span" sx={{ fontWeight: 700, fontSize: '1.25rem' }}>
          键盘快捷键
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: 0 }}>
        {SHORTCUT_GROUPS.map((group, gi) => (
          <Box key={group.title} sx={{ mb: gi < SHORTCUT_GROUPS.length - 1 ? 2 : 0 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, mb: 0.5, display: 'block' }}
            >
              {group.title}
            </Typography>
            <Table size="small">
              <TableBody>
                {group.shortcuts.map((sc) => (
                  <TableRow key={sc.description} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                    <TableCell sx={{ pl: 0, width: 120, border: 'none', py: 0.5 }}>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        {sc.keys.map((k) => (
                          <Chip
                            key={k}
                            label={k}
                            size="small"
                            sx={{
                              height: 24,
                              minWidth: 28,
                              fontFamily: 'monospace',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              bgcolor: alpha(theme.palette.text.primary, 0.08),
                              borderRadius: 1,
                            }}
                          />
                        ))}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ border: 'none', py: 0.5 }}>
                      <Typography variant="body2">{sc.description}</Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {gi < SHORTCUT_GROUPS.length - 1 && <Divider sx={{ mt: 1 }} />}
          </Box>
        ))}
      </DialogContent>
    </Dialog>
  );
}
