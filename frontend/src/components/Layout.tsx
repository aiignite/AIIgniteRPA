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
        <Box sx={{ width: 40, height: 40, flexShrink: 0 }}>
          <svg width="100%" height="100%" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="rpa-bg-grad" x1="100" y1="0" x2="100" y2="200" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#6366f1"/>
                <stop offset="100%" stopColor="#4f46e5"/>
              </linearGradient>
              
              <mask id="rpa-fire-mask">
                <path d="M100 142 C 78 142, 70 115, 88 92 C 98 80, 115 65, 105 40 C 128 65, 138 100, 122 128 C 115 140, 110 142, 100 142Z" fill="white" />
                <path d="M101 142 C 94 130, 92 115, 96 100 C 100 85, 108 75, 106 40 H 102 C 104 75, 96 85, 92 100 C 88 115, 90 130, 97 142 Z" fill="black" />
              </mask>
            </defs>
            
            {/* 圆角矩形背景 */}
            <rect width="200" height="200" rx="40" fill="url(#rpa-bg-grad)"/>
            
            {/* 火焰装饰 */}
            <path d="M100 148 C 65 148, 55 115, 80 85 C 95 65, 125 55, 105 25 C 135 55, 150 95, 130 125 C 120 142, 115 148, 100 148Z" fill="white" opacity="0.15" />
            <path d="M100 142 C 78 142, 70 115, 88 92 C 98 80, 115 65, 105 40 C 128 65, 138 100, 122 128 C 115 140, 110 142, 100 142Z" fill="white" mask="url(#rpa-fire-mask)" />
            <circle cx="100.5" cy="138" r="3" fill="white" />
            
            {/* RPA 图标 */}
            <g transform="translate(100, 168) scale(1.2)">
              {/* 左侧：机器人 */}
              <g transform="translate(-24, 0)">
                <path d="M -2.5 -6.5 C -2.5 -8.5, 2.5 -8.5, 2.5 -6.5" stroke="#FFEDD5" strokeWidth="1.2" fill="none"/>
                <rect x="-6" y="-6.5" width="12" height="9.5" rx="2" stroke="#FFEDD5" strokeWidth="1.2" fill="none"/>
                <rect x="-8" y="-4" width="2" height="4.5" rx="1" fill="#FFEDD5"/>
                <rect x="6" y="-4" width="2" height="4.5" rx="1" fill="#FFEDD5"/>
                <circle cx="-2.2" cy="-3" r="1" fill="#FFEDD5"/>
                <circle cx="2.2" cy="-3" r="1" fill="#FFEDD5"/>
                <rect x="-2.5" y="-0.2" width="5" height="1.2" rx="0.5" fill="#FFEDD5"/>
              </g>
              
              {/* 中间：箭头椭圆 */}
              <g transform="translate(0, -1)">
                <ellipse cx="0" cy="0" rx="8" ry="4.5" stroke="#FFEDD5" strokeWidth="1.0" fill="none"/>
                <path d="M -4.5 0 L 2.5 0 L 0.5 -1.5 M 2.5 0 L 0.5 1.5" stroke="#FFEDD5" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round"/>
              </g>
              
              {/* 右侧：显示器 */}
              <g transform="translate(24, -1)">
                <rect x="-7" y="-5.5" width="14" height="7.5" rx="1" stroke="#FFEDD5" strokeWidth="1.2" fill="none"/>
                <path d="M -3 5 H 3 M 0 2 V 5" stroke="#FFEDD5" strokeWidth="1.2"/>
                <rect x="-5" y="-3.5" width="3" height="1" fill="#FFEDD5" opacity="0.5"/>
              </g>
            </g>
          </svg>
        </Box>
        {!compact && (
          <Box>
            <Typography variant="h6" sx={{ fontSize: '1.1rem', lineHeight: 1.2 }}>
              AI Ignite RPA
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
              AI Ignite RPA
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
