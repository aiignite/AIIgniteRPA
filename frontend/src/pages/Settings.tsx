import { useState, useContext, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Grid,
  Switch,
  FormControlLabel,
  Slider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Alert,
  Snackbar,
  Paper,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  alpha,
  useTheme,
  InputAdornment,
} from '@mui/material';
import {
  Save as SaveIcon,
  RestartAlt as ResetIcon,
  Speed as SpeedIcon,
  BugReport as DebugIcon,
  Storage as StorageIcon,
  PhotoCamera as CameraIcon,
  Psychology as AIIcon,
  Palette as PaletteIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  Person as PersonIcon,
  Group as GroupIcon,
  Notifications as NotificationsIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  Search as SearchIcon,
  Lock as LockIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  AdminPanelSettings as AdminIcon,
  VpnKey as VpnKeyIcon,
} from '@mui/icons-material';
import { ThemeModeContext } from '../App';
import { authApi, adminApi } from '../api';
import type { AdminUser } from '../api';

// ---- 设置面板项类型 ----
interface SettingsSection {
  key: string;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const SECTIONS: SettingsSection[] = [
  { key: 'profile', label: '个人信息', icon: <PersonIcon /> },
  { key: 'users', label: '用户管理', icon: <GroupIcon />, adminOnly: true },
  { key: 'engine', label: '执行引擎', icon: <SpeedIcon /> },
  { key: 'recognition', label: '图像识别', icon: <CameraIcon /> },
  { key: 'notification', label: '通知设置', icon: <NotificationsIcon /> },
  { key: 'appearance', label: '外观设置', icon: <PaletteIcon /> },
  { key: 'system', label: '系统信息', icon: <StorageIcon /> },
];

// ---- 子类型 ----
interface EngineSettings {
  executionDelay: number;
  actionTimeout: number;
  retryCount: number;
  retryDelay: number;
  screenshotOnError: boolean;
  headlessMode: boolean;
  parallelTasks: number;
  logLevel: string;
}

interface RecognitionSettings {
  defaultThreshold: number;
  maxSearchTime: number;
  captureFormat: string;
  captureQuality: number;
  highlightElements: boolean;
  multiScaleSearch: boolean;
  grayscaleMatch: boolean;
}

interface NotificationSettings {
  emailOnSuccess: boolean;
  emailOnFailure: boolean;
  webhookUrl: string;
  webhookEnabled: boolean;
  soundEnabled: boolean;
}

interface UserProfile {
  id: string;
  username: string;
  email: string;
  display_name: string;
  avatar_url: string;
  is_admin: boolean;
  created_at: string;
  last_login_at: string | null;
}

// ---- 对话框类型 ----
interface UserFormData {
  username: string;
  email: string;
  password: string;
  display_name: string;
  is_active: boolean;
  is_admin: boolean;
}

const defaultUserForm: UserFormData = {
  username: '',
  email: '',
  password: '',
  display_name: '',
  is_active: true,
  is_admin: false,
};

// ============================================================
// 主组件
// ============================================================
export default function Settings() {
  const theme = useTheme();
  const { mode, toggleTheme } = useContext(ThemeModeContext);

  const [activeSection, setActiveSection] = useState('profile');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  // ---- 个人信息 ----
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileForm, setProfileForm] = useState({ display_name: '', email: '' });
  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [showPasswords, setShowPasswords] = useState(false);

  // ---- 用户管理 ----
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(0);
  const [usersPageSize, setUsersPageSize] = useState(10);
  const [usersSearch, setUsersSearch] = useState('');
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [userForm, setUserForm] = useState<UserFormData>(defaultUserForm);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [resetPwdDialogOpen, setResetPwdDialogOpen] = useState(false);
  const [resetPwdUser, setResetPwdUser] = useState<AdminUser | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');

  // ---- 引擎/识别/通知设置 ----
  const defaultEngine: EngineSettings = {
    executionDelay: 500, actionTimeout: 30, retryCount: 3, retryDelay: 2,
    screenshotOnError: true, headlessMode: false, parallelTasks: 1, logLevel: 'info',
  };
  const defaultRecognition: RecognitionSettings = {
    defaultThreshold: 0.8, maxSearchTime: 30, captureFormat: 'png', captureQuality: 90,
    highlightElements: true, multiScaleSearch: true, grayscaleMatch: false,
  };
  const defaultNotification: NotificationSettings = {
    emailOnSuccess: false, emailOnFailure: true, webhookUrl: '',
    webhookEnabled: false, soundEnabled: true,
  };

  const [engine, setEngine] = useState<EngineSettings>(() => {
    try { const s = localStorage.getItem('rpa_engine_settings'); return s ? { ...defaultEngine, ...JSON.parse(s) } : defaultEngine; } catch { return defaultEngine; }
  });
  const [recognition, setRecognition] = useState<RecognitionSettings>(() => {
    try { const s = localStorage.getItem('rpa_recognition_settings'); return s ? { ...defaultRecognition, ...JSON.parse(s) } : defaultRecognition; } catch { return defaultRecognition; }
  });
  const [notification, setNotification] = useState<NotificationSettings>(() => {
    try { const s = localStorage.getItem('rpa_notification_settings'); return s ? { ...defaultNotification, ...JSON.parse(s) } : defaultNotification; } catch { return defaultNotification; }
  });

  // ---- 外观设置 ----
  const [sidebarCompact, setSidebarCompact] = useState(() => localStorage.getItem('rpa-sidebar-compact') === 'true');
  const [animationsEnabled, setAnimationsEnabled] = useState(() => localStorage.getItem('rpa-animations') !== 'false');

  // ---- 加载个人信息 ----
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await authApi.getMe();
        const user = res.data as UserProfile;
        setProfile(user);
        setProfileForm({ display_name: user.display_name, email: user.email });
      } catch {
        // 未登录或 token 过期
      }
    };
    loadProfile();
  }, []);

  // ---- 加载用户列表 ----
  const loadUsers = useCallback(async () => {
    try {
      const res = await adminApi.listUsers({
        page: usersPage + 1,
        page_size: usersPageSize,
        search: usersSearch || undefined,
      });
      setUsers(res.data.items);
      setUsersTotal(res.data.total);
    } catch {
      // 非管理员或未登录
    }
  }, [usersPage, usersPageSize, usersSearch]);

  useEffect(() => {
    if (activeSection === 'users' && profile?.is_admin) {
      loadUsers();
    }
  }, [activeSection, profile?.is_admin, loadUsers]);

  // ---- 操作函数 ----
  const showMsg = (message: string, severity: 'success' | 'error' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const extractError = (err: unknown): string => {
    return (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || '操作失败';
  };

  const handleSaveProfile = async () => {
    try {
      const res = await authApi.updateMe({ display_name: profileForm.display_name, email: profileForm.email });
      setProfile(res.data as UserProfile);
      const stored = localStorage.getItem('rpa-user');
      if (stored) {
        localStorage.setItem('rpa-user', JSON.stringify({ ...JSON.parse(stored), ...res.data }));
      }
      showMsg('个人信息已更新');
    } catch (err: unknown) {
      showMsg(extractError(err), 'error');
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      showMsg('两次输入的密码不一致', 'error');
      return;
    }
    try {
      await authApi.changePassword({ old_password: passwordForm.old_password, new_password: passwordForm.new_password });
      setPasswordForm({ old_password: '', new_password: '', confirm_password: '' });
      showMsg('密码修改成功');
    } catch (err: unknown) {
      showMsg(extractError(err), 'error');
    }
  };

  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUserForm(defaultUserForm);
    setUserDialogOpen(true);
  };

  const handleOpenEditUser = (user: AdminUser) => {
    setEditingUser(user);
    setUserForm({
      username: user.username,
      email: user.email,
      password: '',
      display_name: user.display_name,
      is_active: user.is_active,
      is_admin: user.is_admin,
    });
    setUserDialogOpen(true);
  };

  const handleSaveUser = async () => {
    try {
      if (editingUser) {
        await adminApi.updateUser(editingUser.id, {
          display_name: userForm.display_name || undefined,
          email: userForm.email || undefined,
          is_active: userForm.is_active,
          is_admin: userForm.is_admin,
        });
        showMsg('用户已更新');
      } else {
        await adminApi.createUser({
          username: userForm.username,
          email: userForm.email,
          password: userForm.password,
          display_name: userForm.display_name || undefined,
          is_active: userForm.is_active,
          is_admin: userForm.is_admin,
        });
        showMsg('用户已创建');
      }
      setUserDialogOpen(false);
      loadUsers();
    } catch (err: unknown) {
      showMsg(extractError(err), 'error');
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await adminApi.deleteUser(userToDelete.id);
      showMsg(`用户 ${userToDelete.username} 已删除`);
      setDeleteDialogOpen(false);
      setUserToDelete(null);
      loadUsers();
    } catch (err: unknown) {
      showMsg(extractError(err), 'error');
    }
  };

  const handleResetPassword = async () => {
    if (!resetPwdUser || !resetPwdValue) return;
    try {
      await adminApi.resetPassword(resetPwdUser.id, { new_password: resetPwdValue });
      showMsg(`用户 ${resetPwdUser.username} 的密码已重置`);
      setResetPwdDialogOpen(false);
      setResetPwdUser(null);
      setResetPwdValue('');
    } catch (err: unknown) {
      showMsg(extractError(err), 'error');
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    try {
      await adminApi.toggleActive(user.id);
      loadUsers();
      showMsg(`用户 ${user.username} 已${user.is_active ? '禁用' : '启用'}`);
    } catch (err: unknown) {
      showMsg(extractError(err), 'error');
    }
  };

  const handleSaveSettings = () => {
    localStorage.setItem('rpa_engine_settings', JSON.stringify(engine));
    localStorage.setItem('rpa_recognition_settings', JSON.stringify(recognition));
    localStorage.setItem('rpa_notification_settings', JSON.stringify(notification));
    showMsg('设置已保存');
  };

  const handleResetSettings = () => {
    setEngine(defaultEngine);
    setRecognition(defaultRecognition);
    setNotification(defaultNotification);
    localStorage.removeItem('rpa_engine_settings');
    localStorage.removeItem('rpa_recognition_settings');
    localStorage.removeItem('rpa_notification_settings');
    showMsg('已恢复默认设置');
  };

  // ---- 根据权限过滤可见的设置项 ----
  const visibleSections = SECTIONS.filter((s) => !s.adminOnly || profile?.is_admin);

  // ============================================================
  // 渲染各面板
  // ============================================================
  const renderContent = () => {
    switch (activeSection) {
      case 'profile':    return renderProfile();
      case 'users':      return renderUserManagement();
      case 'engine':     return renderEngine();
      case 'recognition': return renderRecognition();
      case 'notification': return renderNotification();
      case 'appearance': return renderAppearance();
      case 'system':     return renderSystemInfo();
      default:           return null;
    }
  };

  // ---- 个人信息面板 ----
  const renderProfile = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3 }}>个人信息</Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonIcon color="primary" fontSize="small" />
                基本信息
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Avatar sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: 28 }}>
                  {profile?.display_name?.charAt(0) || profile?.username?.charAt(0) || 'U'}
                </Avatar>
                <Box>
                  <Typography variant="body1" fontWeight={600}>{profile?.username || '-'}</Typography>
                  <Chip
                    label={profile?.is_admin ? '管理员' : '普通用户'}
                    size="small"
                    color={profile?.is_admin ? 'warning' : 'default'}
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Box>
              <TextField label="显示名称" size="small" fullWidth value={profileForm.display_name} onChange={(e) => setProfileForm({ ...profileForm, display_name: e.target.value })} sx={{ mb: 2 }} />
              <TextField label="邮箱" size="small" fullWidth value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} sx={{ mb: 2 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  注册时间: {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}
                </Typography>
                <Button variant="contained" size="small" startIcon={<SaveIcon />} onClick={handleSaveProfile}>保存</Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LockIcon color="primary" fontSize="small" />
                修改密码
              </Typography>
              <TextField
                label="当前密码"
                type={showPasswords ? 'text' : 'password'}
                size="small"
                fullWidth
                value={passwordForm.old_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                sx={{ mb: 2 }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => setShowPasswords(!showPasswords)}>
                        {showPasswords ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <TextField label="新密码" type={showPasswords ? 'text' : 'password'} size="small" fullWidth value={passwordForm.new_password} onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })} sx={{ mb: 2 }} />
              <TextField
                label="确认新密码"
                type={showPasswords ? 'text' : 'password'}
                size="small"
                fullWidth
                value={passwordForm.confirm_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                sx={{ mb: 2 }}
                error={!!passwordForm.confirm_password && passwordForm.new_password !== passwordForm.confirm_password}
                helperText={passwordForm.confirm_password && passwordForm.new_password !== passwordForm.confirm_password ? '密码不一致' : ''}
              />
              <Button
                variant="contained"
                size="small"
                startIcon={<LockIcon />}
                onClick={handleChangePassword}
                disabled={!passwordForm.old_password || !passwordForm.new_password || passwordForm.new_password !== passwordForm.confirm_password}
              >
                修改密码
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  // ---- 用户管理面板 ----
  const renderUserManagement = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">用户管理</Typography>
        <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={handleOpenCreateUser}>新建用户</Button>
      </Box>

      <Paper variant="outlined" sx={{ mb: 2 }}>
        <Box sx={{ p: 2 }}>
          <TextField
            size="small"
            placeholder="搜索用户名、邮箱、显示名…"
            value={usersSearch}
            onChange={(e) => { setUsersSearch(e.target.value); setUsersPage(0); }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
            sx={{ width: 320 }}
          />
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>用户</TableCell>
                <TableCell>邮箱</TableCell>
                <TableCell align="center">角色</TableCell>
                <TableCell align="center">状态</TableCell>
                <TableCell>最后登录</TableCell>
                <TableCell align="right">操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: user.is_admin ? 'warning.main' : 'primary.main', fontSize: 14 }}>
                        {user.display_name?.charAt(0) || user.username.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{user.display_name || user.username}</Typography>
                        <Typography variant="caption" color="text.secondary">@{user.username}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell><Typography variant="body2">{user.email}</Typography></TableCell>
                  <TableCell align="center">
                    <Chip label={user.is_admin ? '管理员' : '用户'} size="small" color={user.is_admin ? 'warning' : 'default'} icon={user.is_admin ? <AdminIcon /> : undefined} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={user.is_active ? '启用' : '禁用'} size="small" color={user.is_active ? 'success' : 'error'} icon={user.is_active ? <CheckCircleIcon /> : <CancelIcon />} />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {user.last_login_at ? new Date(user.last_login_at).toLocaleString() : '从未登录'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="编辑"><IconButton size="small" onClick={() => handleOpenEditUser(user)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="重置密码"><IconButton size="small" onClick={() => { setResetPwdUser(user); setResetPwdValue(''); setResetPwdDialogOpen(true); }}><VpnKeyIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title={user.is_active ? '禁用' : '启用'}>
                      <IconButton size="small" onClick={() => handleToggleActive(user)} color={user.is_active ? 'error' : 'success'}>
                        {user.is_active ? <CancelIcon fontSize="small" /> : <CheckCircleIcon fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="删除"><IconButton size="small" color="error" onClick={() => { setUserToDelete(user); setDeleteDialogOpen(true); }}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">暂无用户数据</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={usersTotal}
          page={usersPage}
          rowsPerPage={usersPageSize}
          onPageChange={(_, p) => setUsersPage(p)}
          onRowsPerPageChange={(e) => { setUsersPageSize(parseInt(e.target.value)); setUsersPage(0); }}
          rowsPerPageOptions={[5, 10, 20]}
          labelRowsPerPage="每页"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count}`}
        />
      </Paper>
    </Box>
  );

  // ---- 执行引擎面板 ----
  const renderEngine = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">执行引擎</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" startIcon={<ResetIcon />} onClick={handleResetSettings}>恢复默认</Button>
          <Button variant="contained" size="small" startIcon={<SaveIcon />} onClick={handleSaveSettings}>保存</Button>
        </Box>
      </Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <SpeedIcon color="primary" fontSize="small" /> 执行速度
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>操作间隔延迟: {engine.executionDelay}ms</Typography>
              <Slider value={engine.executionDelay} onChange={(_, v) => setEngine({ ...engine, executionDelay: v as number })} min={0} max={3000} step={100} marks={[{ value: 0, label: '0ms' }, { value: 1000, label: '1s' }, { value: 2000, label: '2s' }, { value: 3000, label: '3s' }]} sx={{ mb: 3 }} />
              <TextField label="动作超时 (秒)" type="number" size="small" fullWidth value={engine.actionTimeout} onChange={(e) => setEngine({ ...engine, actionTimeout: parseInt(e.target.value) || 30 })} sx={{ mb: 2 }} />
              <TextField label="并行任务数" type="number" size="small" fullWidth value={engine.parallelTasks} onChange={(e) => setEngine({ ...engine, parallelTasks: parseInt(e.target.value) || 1 })} inputProps={{ min: 1, max: 10 }} />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <DebugIcon color="primary" fontSize="small" /> 错误处理
              </Typography>
              <TextField label="重试次数" type="number" size="small" fullWidth value={engine.retryCount} onChange={(e) => setEngine({ ...engine, retryCount: parseInt(e.target.value) || 0 })} sx={{ mb: 2 }} />
              <TextField label="重试间隔 (秒)" type="number" size="small" fullWidth value={engine.retryDelay} onChange={(e) => setEngine({ ...engine, retryDelay: parseInt(e.target.value) || 1 })} sx={{ mb: 2 }} />
              <FormControlLabel control={<Switch checked={engine.screenshotOnError} onChange={(e) => setEngine({ ...engine, screenshotOnError: e.target.checked })} />} label="出错时自动截图" />
              <FormControl fullWidth size="small" sx={{ mt: 2 }}>
                <InputLabel>日志级别</InputLabel>
                <Select value={engine.logLevel} label="日志级别" onChange={(e) => setEngine({ ...engine, logLevel: e.target.value })}>
                  <MenuItem value="debug">Debug</MenuItem>
                  <MenuItem value="info">Info</MenuItem>
                  <MenuItem value="warning">Warning</MenuItem>
                  <MenuItem value="error">Error</MenuItem>
                </Select>
              </FormControl>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  // ---- 图像识别面板 ----
  const renderRecognition = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">图像识别</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" startIcon={<ResetIcon />} onClick={handleResetSettings}>恢复默认</Button>
          <Button variant="contained" size="small" startIcon={<SaveIcon />} onClick={handleSaveSettings}>保存</Button>
        </Box>
      </Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <AIIcon color="primary" fontSize="small" /> 匹配参数
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>默认匹配阈值: {recognition.defaultThreshold}</Typography>
              <Slider value={recognition.defaultThreshold} onChange={(_, v) => setRecognition({ ...recognition, defaultThreshold: v as number })} min={0.5} max={1.0} step={0.05} marks={[{ value: 0.5, label: '0.5' }, { value: 0.7, label: '0.7' }, { value: 0.8, label: '0.8' }, { value: 0.9, label: '0.9' }, { value: 1.0, label: '1.0' }]} sx={{ mb: 3 }} />
              <TextField label="最大搜索时间 (秒)" type="number" size="small" fullWidth value={recognition.maxSearchTime} onChange={(e) => setRecognition({ ...recognition, maxSearchTime: parseInt(e.target.value) || 30 })} sx={{ mb: 2 }} />
              <FormControlLabel control={<Switch checked={recognition.multiScaleSearch} onChange={(e) => setRecognition({ ...recognition, multiScaleSearch: e.target.checked })} />} label="启用多尺度搜索" />
              <FormControlLabel control={<Switch checked={recognition.grayscaleMatch} onChange={(e) => setRecognition({ ...recognition, grayscaleMatch: e.target.checked })} />} label="灰度模式匹配" />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <CameraIcon color="primary" fontSize="small" /> 截图设置
              </Typography>
              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel>截图格式</InputLabel>
                <Select value={recognition.captureFormat} label="截图格式" onChange={(e) => setRecognition({ ...recognition, captureFormat: e.target.value })}>
                  <MenuItem value="png">PNG (无损)</MenuItem>
                  <MenuItem value="jpg">JPEG (压缩)</MenuItem>
                  <MenuItem value="bmp">BMP (原始)</MenuItem>
                </Select>
              </FormControl>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>截图质量: {recognition.captureQuality}%</Typography>
              <Slider value={recognition.captureQuality} onChange={(_, v) => setRecognition({ ...recognition, captureQuality: v as number })} min={10} max={100} step={5} sx={{ mb: 2 }} />
              <FormControlLabel control={<Switch checked={recognition.highlightElements} onChange={(e) => setRecognition({ ...recognition, highlightElements: e.target.checked })} />} label="匹配时高亮元素" />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  // ---- 通知设置面板 ----
  const renderNotification = () => (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">通知设置</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" startIcon={<ResetIcon />} onClick={handleResetSettings}>恢复默认</Button>
          <Button variant="contained" size="small" startIcon={<SaveIcon />} onClick={handleSaveSettings}>保存</Button>
        </Box>
      </Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>执行结果通知</Typography>
              <FormControlLabel control={<Switch checked={notification.emailOnSuccess} onChange={(e) => setNotification({ ...notification, emailOnSuccess: e.target.checked })} />} label="成功时发送通知" sx={{ display: 'block', mb: 1 }} />
              <FormControlLabel control={<Switch checked={notification.emailOnFailure} onChange={(e) => setNotification({ ...notification, emailOnFailure: e.target.checked })} />} label="失败时发送通知" sx={{ display: 'block', mb: 1 }} />
              <FormControlLabel control={<Switch checked={notification.soundEnabled} onChange={(e) => setNotification({ ...notification, soundEnabled: e.target.checked })} />} label="启用声音提示" />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>Webhook 集成</Typography>
              <FormControlLabel control={<Switch checked={notification.webhookEnabled} onChange={(e) => setNotification({ ...notification, webhookEnabled: e.target.checked })} />} label="启用 Webhook" sx={{ display: 'block', mb: 2 }} />
              <TextField label="Webhook URL" size="small" fullWidth value={notification.webhookUrl} onChange={(e) => setNotification({ ...notification, webhookUrl: e.target.value })} placeholder="https://hooks.example.com/rpa-notify" disabled={!notification.webhookEnabled} helperText="执行完成后向该 URL 发送 POST 请求" />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  // ---- 外观设置面板 ----
  const renderAppearance = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3 }}>外观设置</Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <DarkModeIcon color="primary" fontSize="small" /> 主题模式
              </Typography>
              <Box sx={{ display: 'flex', gap: 2 }}>
                {[
                  { value: 'light', icon: <LightModeIcon />, label: '浅色模式' },
                  { value: 'dark', icon: <DarkModeIcon />, label: '深色模式' },
                ].map((option) => (
                  <Paper
                    key={option.value}
                    onClick={() => { if (mode !== option.value) toggleTheme(); }}
                    sx={{
                      flex: 1, p: 2, cursor: 'pointer', textAlign: 'center',
                      border: '2px solid',
                      borderColor: mode === option.value ? 'primary.main' : 'divider',
                      borderRadius: 2, transition: 'all 0.2s',
                      '&:hover': { borderColor: 'primary.light' },
                    }}
                  >
                    <Box sx={{ color: mode === option.value ? 'primary.main' : 'text.secondary', mb: 1 }}>{option.icon}</Box>
                    <Typography variant="body2" fontWeight={mode === option.value ? 600 : 400}>{option.label}</Typography>
                  </Paper>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <PaletteIcon color="primary" fontSize="small" /> 界面选项
              </Typography>
              <FormControlLabel
                control={<Switch checked={animationsEnabled} onChange={(e) => { setAnimationsEnabled(e.target.checked); localStorage.setItem('rpa-animations', String(e.target.checked)); }} />}
                label="启用动画效果" sx={{ mb: 1, display: 'block' }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ ml: 4.5, display: 'block', mb: 2 }}>关闭可提升低性能设备的流畅度</Typography>
              <FormControlLabel
                control={<Switch checked={sidebarCompact} onChange={(e) => { setSidebarCompact(e.target.checked); localStorage.setItem('rpa-sidebar-compact', String(e.target.checked)); window.dispatchEvent(new Event('rpa-sidebar-compact-change')); }} />}
                label="紧凑侧边栏" sx={{ mb: 1, display: 'block' }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ ml: 4.5, display: 'block' }}>折叠侧边栏为仅图标模式，获得更多工作区域</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  // ---- 系统信息面板 ----
  const renderSystemInfo = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3 }}>系统信息</Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>系统版本</Typography>
              {[
                { label: '应用版本', value: 'v1.0.0' },
                { label: '前端框架', value: 'React 18 + TypeScript' },
                { label: '后端框架', value: 'FastAPI + SQLAlchemy' },
                { label: '数据库', value: 'PostgreSQL' },
                { label: '自动化引擎', value: 'PyAutoGUI + OpenCV' },
                { label: '流程编辑器', value: 'ReactFlow' },
              ].map((item) => (
                <Box key={item.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="body2" color="text.secondary">{item.label}</Typography>
                  <Chip label={item.value} size="small" variant="outlined" />
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>API 端点</Typography>
              {[
                { label: '后端服务', value: 'http://localhost:3515', status: '运行中' },
                { label: 'API 文档', value: '/api/docs', status: '可用' },
                { label: '健康检查', value: '/api/health', status: '正常' },
              ].map((item) => (
                <Box key={item.label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                  <Box>
                    <Typography variant="body2" fontWeight={500}>{item.label}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.value}</Typography>
                  </Box>
                  <Chip label={item.status} size="small" color="success" />
                </Box>
              ))}
              <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
                完整 API 文档请访问 <a href="http://localhost:3515/api/docs" target="_blank" rel="noreferrer">Swagger UI</a>
              </Alert>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>支持的自动化动作</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {[
                  '鼠标点击', '双击', '右键点击', '移动鼠标', '滚动',
                  '输入文本', '快捷键', '图像点击', '等待图像',
                  '等待延迟', '条件判断', '循环', '截图', '打开应用',
                  '屏幕捕获', '区域截取', '模板匹配',
                ].map((action) => (
                  <Chip key={action} label={action} size="small" variant="outlined" color="primary" />
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  // ============================================================
  // 主渲染
  // ============================================================
  return (
    <Box>
      {/* 页面标题 */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ mb: 0.5 }}>系统设置</Typography>
        <Typography variant="body2" color="text.secondary">
          管理个人信息、用户、引擎参数、外观和系统配置
        </Typography>
      </Box>

      {/* 左右两列布局 */}
      <Box sx={{ display: 'flex', gap: 3, minHeight: 600 }}>
        {/* 左侧导航 */}
        <Paper
          variant="outlined"
          sx={{ width: 220, minWidth: 220, borderRadius: 3, overflow: 'hidden', flexShrink: 0 }}
        >
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
              设置项
            </Typography>
          </Box>
          <List sx={{ px: 1, pb: 1 }}>
            {visibleSections.map((section) => (
              <ListItemButton
                key={section.key}
                selected={activeSection === section.key}
                onClick={() => setActiveSection(section.key)}
                sx={{
                  borderRadius: 2, mb: 0.5,
                  '&.Mui-selected': {
                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                    color: 'primary.main',
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                  },
                  '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.05) },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{section.icon}</ListItemIcon>
                <ListItemText
                  primary={section.label}
                  primaryTypographyProps={{ variant: 'body2', fontWeight: activeSection === section.key ? 600 : 400 }}
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>

        {/* 右侧内容区 */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {renderContent()}
        </Box>
      </Box>

      {/* ==== 对话框：创建/编辑用户 ==== */}
      <Dialog open={userDialogOpen} onClose={() => setUserDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingUser ? '编辑用户' : '新建用户'}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="用户名" size="small" fullWidth value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} disabled={!!editingUser} helperText={editingUser ? '用户名不可修改' : '3-50 个字符'} />
            <TextField label="邮箱" size="small" fullWidth value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
            {!editingUser && (
              <TextField label="密码" type="password" size="small" fullWidth value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} helperText="至少 6 个字符" />
            )}
            <TextField label="显示名称" size="small" fullWidth value={userForm.display_name} onChange={(e) => setUserForm({ ...userForm, display_name: e.target.value })} />
            <Box sx={{ display: 'flex', gap: 2 }}>
              <FormControlLabel control={<Switch checked={userForm.is_active} onChange={(e) => setUserForm({ ...userForm, is_active: e.target.checked })} />} label="启用" />
              <FormControlLabel control={<Switch checked={userForm.is_admin} onChange={(e) => setUserForm({ ...userForm, is_admin: e.target.checked })} />} label="管理员" />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setUserDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSaveUser} disabled={!editingUser && (!userForm.username || !userForm.email || !userForm.password)}>
            {editingUser ? '保存' : '创建'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ==== 对话框：删除确认 ==== */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent>
          <Typography>
            确定要删除用户 <strong>{userToDelete?.username}</strong> 吗？此操作不可撤销，该用户的所有流程、实例和计划任务都将被删除。
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>取消</Button>
          <Button variant="contained" color="error" onClick={handleDeleteUser}>确认删除</Button>
        </DialogActions>
      </Dialog>

      {/* ==== 对话框：重置密码 ==== */}
      <Dialog open={resetPwdDialogOpen} onClose={() => setResetPwdDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>重置密码</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            为用户 <strong>{resetPwdUser?.username}</strong> 设置新密码
          </Typography>
          <TextField label="新密码" type="password" size="small" fullWidth value={resetPwdValue} onChange={(e) => setResetPwdValue(e.target.value)} helperText="至少 6 个字符" />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetPwdDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleResetPassword} disabled={resetPwdValue.length < 6}>确认重置</Button>
        </DialogActions>
      </Dialog>

      {/* ==== 提示条 ==== */}
      <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar((s) => ({ ...s, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
