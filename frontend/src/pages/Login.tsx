import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Tabs,
  Tab,
  Alert,
  Avatar,
  InputAdornment,
  IconButton,
  CircularProgress,
} from '@mui/material';
import {
  SmartToy as RobotIcon,
  Visibility,
  VisibilityOff,
  Person as PersonIcon,
  Email as EmailIcon,
  Lock as LockIcon,
} from '@mui/icons-material';
import { authApi } from '../api';
import { AuthContext } from '../App';

export default function Login() {
  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);
  const [tab, setTab] = useState(0); // 0=登录, 1=注册
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // 登录表单
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  // 注册表单
  const [registerForm, setRegisterForm] = useState({
    username: '', email: '', password: '', confirmPassword: '', display_name: '',
  });

  const handleLogin = async () => {
    if (!loginForm.username || !loginForm.password) {
      setError('请填写用户名和密码');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login(loginForm);
      const { access_token, user } = res.data;
      localStorage.setItem('rpa-token', access_token);
      localStorage.setItem('rpa-user', JSON.stringify(user));
      setUser(user);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.detail || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!registerForm.username || !registerForm.email || !registerForm.password) {
      setError('请填写所有必填字段');
      return;
    }
    if (registerForm.password !== registerForm.confirmPassword) {
      setError('两次密码输入不一致');
      return;
    }
    if (registerForm.password.length < 6) {
      setError('密码不少于6位');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authApi.register({
        username: registerForm.username,
        email: registerForm.email,
        password: registerForm.password,
        display_name: registerForm.display_name || registerForm.username,
      });
      const { access_token, user } = res.data;
      localStorage.setItem('rpa-token', access_token);
      localStorage.setItem('rpa-user', JSON.stringify(user));
      setUser(user);
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.detail || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      tab === 0 ? handleLogin() : handleRegister();
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440, borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '1px solid', borderColor: 'divider' }}>
        <CardContent sx={{ p: 4 }}>
          {/* Logo 区域 */}
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Avatar
              sx={{
                bgcolor: 'primary.main',
                width: 56,
                height: 56,
                mx: 'auto',
                mb: 1.5,
                borderRadius: 3,
              }}
            >
              <RobotIcon sx={{ fontSize: 32 }} />
            </Avatar>
            <Typography variant="h5" fontWeight={700}>
              RPA Copilot
            </Typography>
            <Typography variant="body2" color="text.secondary">
              智能流程自动化平台
            </Typography>
          </Box>

          {/* 登录/注册 Tab */}
          <Tabs
            value={tab}
            onChange={(_, v) => { setTab(v); setError(''); }}
            variant="fullWidth"
            sx={{ mb: 3, '& .MuiTab-root': { fontWeight: 600 } }}
          >
            <Tab label="登录" />
            <Tab label="注册" />
          </Tabs>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {tab === 0 ? (
            /* 登录表单 */
            <Box onKeyDown={handleKeyDown}>
              <TextField
                label="用户名"
                fullWidth
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                sx={{ mb: 2 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><PersonIcon color="action" /></InputAdornment>
                  ),
                }}
              />
              <TextField
                label="密码"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><LockIcon color="action" /></InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <Button
                fullWidth
                variant="contained"
                size="large"
                onClick={handleLogin}
                disabled={loading}
                sx={{
                  py: 1.5,
                  borderRadius: 2,
                  fontWeight: 600,
                  fontSize: '1rem',
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : '登录'}
              </Button>
            </Box>
          ) : (
            /* 注册表单 */
            <Box onKeyDown={handleKeyDown}>
              <TextField
                label="用户名 *"
                fullWidth
                value={registerForm.username}
                onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
                sx={{ mb: 2 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><PersonIcon color="action" /></InputAdornment>
                  ),
                }}
              />
              <TextField
                label="显示名称"
                fullWidth
                value={registerForm.display_name}
                onChange={(e) => setRegisterForm({ ...registerForm, display_name: e.target.value })}
                sx={{ mb: 2 }}
                placeholder="留空则使用用户名"
              />
              <TextField
                label="邮箱 *"
                fullWidth
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                sx={{ mb: 2 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><EmailIcon color="action" /></InputAdornment>
                  ),
                }}
              />
              <TextField
                label="密码 *"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                value={registerForm.password}
                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                sx={{ mb: 2 }}
                helperText="不少于6位"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><LockIcon color="action" /></InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                label="确认密码 *"
                type="password"
                fullWidth
                value={registerForm.confirmPassword}
                onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><LockIcon color="action" /></InputAdornment>
                  ),
                }}
              />
              <Button
                fullWidth
                variant="contained"
                size="large"
                onClick={handleRegister}
                disabled={loading}
                sx={{
                  py: 1.5,
                  borderRadius: 2,
                  fontWeight: 600,
                  fontSize: '1rem',
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : '注册'}
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
