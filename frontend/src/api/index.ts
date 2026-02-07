import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器 - 自动注入 JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('rpa-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 响应拦截器 - 统一错误处理 + 401 自动跳转登录
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || error.message || '请求失败';
    console.error(`[API Error] ${error.config?.method?.toUpperCase()} ${error.config?.url}: ${message}`);
    // 401 自动跳转登录
    if (error.response?.status === 401) {
      localStorage.removeItem('rpa-token');
      localStorage.removeItem('rpa-user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authApi = {
  register: (data: { username: string; email: string; password: string; display_name?: string }) =>
    api.post('/auth/register', data),
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateMe: (data: { display_name?: string; email?: string; avatar_url?: string }) =>
    api.put('/auth/me', data),
  changePassword: (data: { old_password: string; new_password: string }) =>
    api.post('/auth/change-password', data),
};

// Workflow APIs
export const workflowApi = {
  list: (params?: { status?: string; search?: string }) =>
    api.get('/workflows/', { params }),
  get: (id: string) => api.get(`/workflows/${id}`),
  create: (data: any) => api.post('/workflows/', data),
  update: (id: string, data: any) => api.put(`/workflows/${id}`, data),
  delete: (id: string) => api.delete(`/workflows/${id}`),
  duplicate: (id: string) => api.post(`/workflows/${id}/duplicate`),
  exportWorkflow: (id: string) => api.get(`/workflows/${id}/export`),
  importWorkflow: (data: any) => api.post('/workflows/import', data),
};

// Instance APIs
export const instanceApi = {
  list: (params?: { workflow_id?: string; status?: string }) =>
    api.get('/instances/', { params }),
  get: (id: string) => api.get(`/instances/${id}`),
  create: (data: { workflow_id: string; triggered_by?: string; variables?: any }) =>
    api.post('/instances/', data),
  stop: (id: string) => api.post(`/instances/${id}/stop`),
  delete: (id: string) => api.delete(`/instances/${id}`),
};

// Schedule APIs
export const scheduleApi = {
  list: (params?: { workflow_id?: string; is_active?: boolean }) =>
    api.get('/schedules/', { params }),
  get: (id: string) => api.get(`/schedules/${id}`),
  create: (data: any) => api.post('/schedules/', data),
  update: (id: string, data: any) => api.put(`/schedules/${id}`, data),
  delete: (id: string) => api.delete(`/schedules/${id}`),
  toggle: (id: string) => api.post(`/schedules/${id}/toggle`),
};

// Log APIs
export const logApi = {
  list: (params?: {
    instance_id?: string;
    level?: string;
    search?: string;
    start_time?: string;
    end_time?: string;
  }) => api.get('/logs/', { params }),
  get: (id: string) => api.get(`/logs/${id}`),
  stats: (instance_id?: string) =>
    api.get('/logs/stats/summary', { params: { instance_id } }),
};

// Screen / Element APIs
export const screenApi = {
  capture: () => api.post('/screen/capture'),
  captureRegion: (data: {
    x: number; y: number; width: number; height: number;
    element_name?: string; element_type?: string; workflow_id?: string;
  }) => api.post('/screen/capture-region', data),
  findElement: (data: {
    template_id?: string; template_path?: string;
    threshold?: number; region?: any;
  }) => api.post('/screen/find-element', data),
  listElements: (params?: { workflow_id?: string; element_type?: string }) =>
    api.get('/screen/elements', { params }),
  deleteElement: (id: string) => api.delete(`/screen/elements/${id}`),
  updateElement: (id: string, data: { name?: string; element_type?: string }) =>
    api.put(`/screen/elements/${id}`, data),
  saveCropped: (data: {
    image_data: string;
    name: string;
    element_type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    workflow_id?: string;
  }) => api.post('/screen/save-cropped', data),
};

// Dashboard APIs
export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
  recentInstances: (limit?: number) =>
    api.get('/dashboard/recent-instances', { params: { limit } }),
  recentLogs: (limit?: number) =>
    api.get('/dashboard/recent-logs', { params: { limit } }),
};

// Actions API
export const actionsApi = {
  list: () => api.get('/actions'),
};

export default api;
