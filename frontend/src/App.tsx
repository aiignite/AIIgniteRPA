import { lazy, Suspense, useState, useMemo, createContext, useContext } from 'react';
import { createBrowserRouter, RouterProvider, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ThemeProvider, CssBaseline, CircularProgress, Box } from '@mui/material';
import { lightTheme, darkTheme } from './theme';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';

// Theme mode context
type ThemeMode = 'light' | 'dark';
interface ThemeContextType {
  mode: ThemeMode;
  toggleTheme: () => void;
}
export const ThemeModeContext = createContext<ThemeContextType>({
  mode: 'light',
  toggleTheme: () => {},
});

// 用户认证 context
export interface AuthUser {
  id: string;
  username: string;
  email: string;
  display_name: string;
  avatar_url: string;
  is_admin: boolean;
}
interface AuthContextType {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  logout: () => void;
}
export const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  logout: () => {},
});

// 路由懒加载 - 按需加载页面组件
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Workflows = lazy(() => import('./pages/Workflows'));
const WorkflowEditor = lazy(() => import('./pages/WorkflowEditor'));
const Instances = lazy(() => import('./pages/Instances'));
const Schedules = lazy(() => import('./pages/Schedules'));
const Logs = lazy(() => import('./pages/Logs'));
const Elements = lazy(() => import('./pages/Elements'));
const VideoAnalyzer = lazy(() => import('./pages/VideoAnalyzer'));
const Settings = lazy(() => import('./pages/Settings'));
const Agents = lazy(() => import('./pages/Agents'));
const NotFound = lazy(() => import('./pages/NotFound'));

const PageLoader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
    <CircularProgress />
  </Box>
);

// 路由守卫 - 未登录跳转到登录页
function RequireAuth() {
  const token = localStorage.getItem('rpa-token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <Layout />;
}

const router = createBrowserRouter(
  [
    {
      path: '/login',
      element: <Login />,
    },
    {
      path: '/',
      element: <RequireAuth />,
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        { path: 'dashboard', element: <Dashboard /> },
        { path: 'workflows', element: <Workflows /> },
        { path: 'workflows/:id/edit', element: <WorkflowEditor /> },
        { path: 'workflows/new', element: <WorkflowEditor /> },
        { path: 'instances', element: <Instances /> },
        { path: 'agents', element: <Agents /> },
        { path: 'schedules', element: <Schedules /> },
        { path: 'logs', element: <Logs /> },
        { path: 'elements', element: <Elements /> },
        { path: 'video-analyzer', element: <VideoAnalyzer /> },
        { path: 'settings', element: <Settings /> },
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  {
    future: {
      v7_relativeSplatPath: true,
    },
  }
);

function App() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('rpa-theme-mode');
    return (saved === 'dark' ? 'dark' : 'light') as ThemeMode;
  });

  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('rpa-user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const toggleTheme = () => {
    setMode((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('rpa-theme-mode', next);
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem('rpa-token');
    localStorage.removeItem('rpa-user');
    setUser(null);
    window.location.href = '/login';
  };

  const theme = useMemo(() => (mode === 'dark' ? darkTheme : lightTheme), [mode]);

  return (
    <ErrorBoundary>
      <AuthContext.Provider value={{ user, setUser, logout }}>
        <ThemeModeContext.Provider value={{ mode, toggleTheme }}>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <Suspense fallback={<PageLoader />}>
              <RouterProvider router={router} future={{ v7_startTransition: true }} />
            </Suspense>
          </ThemeProvider>
        </ThemeModeContext.Provider>
      </AuthContext.Provider>
    </ErrorBoundary>
  );
}

export default App;
