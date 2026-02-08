import { useState, useContext, useRef, useCallback, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  IconButton,
  Avatar,
  Divider,
  Chip,
  useTheme,
  Tooltip,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  AccountTree as WorkflowIcon,
  PlayCircleOutline as InstanceIcon,
  Schedule as ScheduleIcon,
  Description as LogIcon,
  CropFree as ElementIcon,
  Hub as AgentIcon,
  Menu as MenuIcon,
  SmartToy as RobotIcon,
  Settings as SettingsIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  Logout as LogoutIcon,
  Person as PersonIcon,
  VideoFile as VideoAnalyzerIcon,
} from '@mui/icons-material';
import { ThemeModeContext, AuthContext } from '../App';
import CommandPalette from './CommandPalette';
import ShortcutHelp from './ShortcutHelp';

const DEFAULT_DRAWER_WIDTH = 260;
const MIN_DRAWER_WIDTH = 200;
const MAX_DRAWER_WIDTH = 360;
const COMPACT_DRAWER_WIDTH = 68;

const menuItems = [
  { text: '仪表盘', icon: <DashboardIcon />, path: '/dashboard' },
  { text: '流程管理', icon: <WorkflowIcon />, path: '/workflows' },
  { text: '运行实例', icon: <InstanceIcon />, path: '/instances' },
  { text: '执行节点', icon: <AgentIcon />, path: '/agents' },
  { text: '计划任务', icon: <ScheduleIcon />, path: '/schedules' },
  { text: '执行日志', icon: <LogIcon />, path: '/logs' },
  { text: '元素库', icon: <ElementIcon />, path: '/elements' },
  { text: '录屏解析', icon: <VideoAnalyzerIcon />, path: '/video-analyzer' },
  { text: '系统设置', icon: <SettingsIcon />, path: '/settings' },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [compact, setCompact] = useState(() => localStorage.getItem('rpa-sidebar-compact') === 'true');
  const [drawerWidth, setDrawerWidth] = useState(() =>
    localStorage.getItem('rpa-sidebar-compact') === 'true' ? COMPACT_DRAWER_WIDTH : DEFAULT_DRAWER_WIDTH
  );
  const isDragging = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const { mode, toggleTheme } = useContext(ThemeModeContext);
  const { user, logout } = useContext(AuthContext);

  // 监听 localStorage 变化（Settings 页面修改紧凑侧边栏设置时同步）
  useEffect(() => {
    const checkCompact = () => {
      const val = localStorage.getItem('rpa-sidebar-compact') === 'true';
      setCompact(val);
      setDrawerWidth(val ? COMPACT_DRAWER_WIDTH : DEFAULT_DRAWER_WIDTH);
    };
    // 同页面内 storage 不触发 storage 事件，需要轮询或使用自定义事件
    window.addEventListener('storage', checkCompact);
    // 使用自定义事件让同页面内的 Settings 变更也能触发
    window.addEventListener('rpa-sidebar-compact-change', checkCompact);
    return () => {
      window.removeEventListener('storage', checkCompact);
      window.removeEventListener('rpa-sidebar-compact-change', checkCompact);
    };
  }, []);

  // 全局快捷键 Ctrl+K / Cmd+K 打开命令面板，? 打开快捷键帮助
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
      // 按 ? 键（非输入框内）打开快捷键帮助
      if (e.key === '?' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        setShortcutOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const effectiveWidth = compact ? COMPACT_DRAWER_WIDTH : drawerWidth;

  // 拖拽调整左侧边栏宽度
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    const startX = e.clientX;
    const startWidth = drawerWidth;

    const onMouseMove = (ev: MouseEvent) => {
      if (!isDragging.current) return;
      const newWidth = Math.max(MIN_DRAWER_WIDTH, Math.min(MAX_DRAWER_WIDTH, startWidth + (ev.clientX - startX)));
      setDrawerWidth(newWidth);
    };

    const onMouseUp = () => {
      isDragging.current = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [drawerWidth]);

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Logo Area */}
      <Box sx={{ p: compact ? 1.5 : 2.5, display: 'flex', alignItems: 'center', gap: 1.5, justifyContent: compact ? 'center' : 'flex-start' }}>
        <Avatar
          sx={{
            bgcolor: theme.palette.primary.main,
            width: 40,
            height: 40,
            borderRadius: 2.5,
          }}
        >
          <RobotIcon />
        </Avatar>
        {!compact && (
          <Box>
            <Typography variant="h6" sx={{ fontSize: '1.1rem', lineHeight: 1.2 }}>
              RPA Copilot
            </Typography>
            <Typography variant="caption" color="text.secondary">
              智能流程自动化
            </Typography>
          </Box>
        )}
      </Box>

      <Divider sx={{ mx: 2 }} />

      {/* Navigation */}
      <List sx={{ flex: 1, px: compact ? 1 : 1.5, pt: 1 }}>
        {menuItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.3 }}>
              <Tooltip title={compact ? item.text : ''} placement="right" arrow>
                <ListItemButton
                  onClick={() => navigate(item.path)}
                  sx={{
                    borderRadius: 2.5,
                    py: 1.2,
                    px: compact ? 1.5 : 2,
                    justifyContent: compact ? 'center' : 'flex-start',
                    bgcolor: isActive ? 'primary.main' : 'transparent',
                    color: isActive ? 'white' : 'text.primary',
                    '&:hover': {
                      bgcolor: isActive ? 'primary.dark' : 'action.hover',
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: compact ? 0 : 40,
                      color: isActive ? 'white' : 'text.secondary',
                      justifyContent: 'center',
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  {!compact && (
                    <ListItemText
                      primary={item.text}
                      primaryTypographyProps={{
                        fontWeight: isActive ? 600 : 400,
                        fontSize: '0.9rem',
                      }}
                    />
                  )}
                </ListItemButton>
              </Tooltip>
            </ListItem>
          );
        })}
      </List>

      {/* Bottom - User + Theme Toggle + Version */}
      <Divider sx={{ mx: 2 }} />
      {user && (
        <Box
          sx={{
            px: compact ? 1 : 2,
            py: 1,
            display: 'flex',
            alignItems: 'center',
            gap: compact ? 0 : 1,
            cursor: 'pointer',
            '&:hover': { bgcolor: 'action.hover' },
            borderRadius: 2,
            mx: 1,
            justifyContent: compact ? 'center' : 'flex-start',
          }}
          onClick={(e) => setUserMenuAnchor(e.currentTarget)}
        >
          <Tooltip title={compact ? (user.display_name || user.username) : ''} placement="right" arrow>
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}>
              {(user.display_name || user.username || '').charAt(0).toUpperCase()}
            </Avatar>
          </Tooltip>
          {!compact && (
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap>
                {user.display_name || user.username}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {user.email}
              </Typography>
            </Box>
          )}
        </Box>
      )}
      <Box sx={{ p: compact ? 1 : 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: compact ? 0 : 1.5, flexDirection: compact ? 'column' : 'row' }}>
        <Tooltip title={mode === 'light' ? '切换深色模式' : '切换浅色模式'}>
          <IconButton onClick={toggleTheme} size="small" sx={{ color: 'text.secondary' }}>
            {mode === 'light' ? <DarkModeIcon fontSize="small" /> : <LightModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
        {!compact && (
          <Chip
            label="v1.0.0"
            size="small"
            variant="outlined"
            sx={{ fontSize: '0.75rem' }}
          />
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Sidebar */}
      <Box
        component="nav"
        sx={{ width: { md: effectiveWidth }, flexShrink: { md: 0 }, transition: 'width 0.2s ease' }}
      >
        {/* Mobile drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: effectiveWidth,
              border: 'none',
            },
          }}
        >
          {drawer}
        </Drawer>
        {/* Desktop drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: effectiveWidth,
              border: 'none',
              bgcolor: 'background.paper',
              boxShadow: '1px 0 3px rgba(0,0,0,0.05)',
              transition: isDragging.current ? 'none' : 'width 0.2s ease',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      {/* 拖拽调整宽度手柄（紧凑模式下隐藏） */}
      {!compact && (
        <Box
          onMouseDown={handleResizeStart}
        sx={{
          display: { xs: 'none', md: 'block' },
          width: 4,
          cursor: 'col-resize',
          bgcolor: 'transparent',
          flexShrink: 0,
          position: 'relative',
          zIndex: 1200,
          '&:hover': { bgcolor: 'primary.main', opacity: 0.3 },
          '&:active': { bgcolor: 'primary.main', opacity: 0.5 },
          transition: 'background-color 0.2s',
        }}
      />
      )}

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${effectiveWidth + (compact ? 0 : 4)}px)` },
          minHeight: '100vh',
        }}
      >
        {/* Top Bar - Mobile only */}
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            display: { md: 'none' },
            bgcolor: 'background.paper',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Toolbar>
            <IconButton
              color="inherit"
              edge="start"
              onClick={() => setMobileOpen(true)}
              sx={{ color: 'text.primary' }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" color="text.primary" sx={{ ml: 1 }}>
              RPA Copilot
            </Typography>
          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Outlet />
        </Box>
      </Box>

      {/* User Menu */}
      <Menu
        anchorEl={userMenuAnchor}
        open={Boolean(userMenuAnchor)}
        onClose={() => setUserMenuAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <MenuItem onClick={() => { setUserMenuAnchor(null); navigate('/settings'); }}>
          <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
          <ListItemText>个人设置</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => { setUserMenuAnchor(null); logout(); }} sx={{ color: 'error.main' }}>
          <ListItemIcon><LogoutIcon fontSize="small" color="error" /></ListItemIcon>
          <ListItemText>退出登录</ListItemText>
        </MenuItem>
      </Menu>

      {/* 命令面板 Ctrl+K / Cmd+K */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* 快捷键帮助 ? */}
      <ShortcutHelp open={shortcutOpen} onClose={() => setShortcutOpen(false)} />
    </Box>
  );
}
