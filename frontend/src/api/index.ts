import axios from 'axios';

export interface Agent {
  id: string;
  name: string;
  host: string;
  port: number;
  description: string;
  tags: string[];
  status: string;
  last_heartbeat: string | null;
  is_active: boolean;
  is_online: boolean;
  created_at: string;
  updated_at: string;
}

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
  stats: (id: string) => api.get(`/workflows/${id}/stats`),
  exportWorkflow: (id: string) => api.get(`/workflows/${id}/export`),
  importWorkflow: (data: any) => api.post('/workflows/import', data),
};

// Instance APIs
export const instanceApi = {
  list: (params?: { workflow_id?: string; status?: string }) =>
    api.get('/instances/', { params }),
  get: (id: string) => api.get(`/instances/${id}`),
  create: (data: { workflow_id: string; triggered_by?: string; variables?: any; agent_id?: string | null }) =>
    api.post('/instances/', data),
  stop: (id: string) => api.post(`/instances/${id}/stop`),
  delete: (id: string) => api.delete(`/instances/${id}`),
  batchDelete: (ids: string[]) => api.post('/instances/batch-delete', ids),
};

// Schedule APIs
export const scheduleApi = {
  list: (params?: { workflow_id?: string; is_active?: boolean }) =>
    api.get('/schedules/', { params }),
  get: (id: string) => api.get(`/schedules/${id}`),
  create: (data: { name: string; workflow_id: string; cron_expression: string; is_active?: boolean; agent_id?: string | null }) =>
    api.post('/schedules/', data),
  update: (id: string, data: { name?: string; cron_expression?: string; is_active?: boolean; agent_id?: string | null }) =>
    api.put(`/schedules/${id}`, data),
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

// Agent APIs
export const agentApi = {
  list: () => api.get<Agent[]>('/agents/'),
  update: (id: string, data: Partial<Pick<Agent, 'name' | 'host' | 'port' | 'description' | 'tags' | 'is_active'>>) =>
    api.put(`/agents/${id}`, data),
  approve: (id: string) => api.post(`/agents/${id}/approve`),
  delete: (id: string) => api.delete(`/agents/${id}`),
  check: (id: string) => api.post(`/agents/${id}/check`),
  downloadPackageUrl: '/api/agents/download/package',
};

// System APIs
export interface InstalledApp {
  name: string;
  path: string;
}
export const systemApi = {
  listApplications: () =>
    api.get<{ platform: string; applications: InstalledApp[] }>('/system/applications'),
};

// Admin APIs
export interface AdminUser {
  id: string;
  username: string;
  email: string;
  display_name: string;
  avatar_url: string;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface UserListResponse {
  items: AdminUser[];
  total: number;
  page: number;
  page_size: number;
}

export const adminApi = {
  listUsers: (params?: { page?: number; page_size?: number; search?: string; is_active?: boolean }) =>
    api.get<UserListResponse>('/admin/users', { params }),
  createUser: (data: { username: string; email: string; password: string; display_name?: string; is_active?: boolean; is_admin?: boolean }) =>
    api.post<AdminUser>('/admin/users', data),
  updateUser: (id: string, data: { display_name?: string; email?: string; is_active?: boolean; is_admin?: boolean }) =>
    api.put<AdminUser>(`/admin/users/${id}`, data),
  deleteUser: (id: string) =>
    api.delete(`/admin/users/${id}`),
  resetPassword: (id: string, data: { new_password: string }) =>
    api.post(`/admin/users/${id}/reset-password`, data),
  toggleActive: (id: string) =>
    api.post<AdminUser>(`/admin/users/${id}/toggle-active`),
};

// AI Chat APIs
export interface AIModelConfig {
  id: string;
  name: string;
  provider: 'anthropic' | 'openai' | 'ollama' | 'custom';
  api_key: string;
  base_url: string;
  model_id: string;
  is_default: boolean;
  created_at: string;
}

export interface AIAssistantConfig {
  id: string;
  name: string;
  description: string;
  model_id: string;
  system_prompt: string;
  temperature: number;
  max_tokens: number;
  is_default: boolean;
  created_at: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

export interface CanvasUpdate {
  action: 'replace' | 'merge' | 'add_nodes';
  data: {
    nodes: unknown[];
    edges: unknown[];
  };
}

export interface ChatResponse {
  message: ChatMessage;
  canvas_update: CanvasUpdate | null;
}

export interface ChatSession {
  id: string;
  assistant_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export const aiApi = {
  // 模型管理
  listModels: () => api.get<AIModelConfig[]>('/ai/models'),
  createModel: (data: Partial<AIModelConfig>) => api.post<AIModelConfig>('/ai/models', data),
  updateModel: (id: string, data: Partial<AIModelConfig>) => api.put<AIModelConfig>(`/ai/models/${id}`, data),
  deleteModel: (id: string) => api.delete(`/ai/models/${id}`),

  // 助手管理
  listAssistants: () => api.get<AIAssistantConfig[]>('/ai/assistants'),
  createAssistant: (data: Partial<AIAssistantConfig>) => api.post<AIAssistantConfig>('/ai/assistants', data),
  updateAssistant: (id: string, data: Partial<AIAssistantConfig>) => api.put<AIAssistantConfig>(`/ai/assistants/${id}`, data),
  deleteAssistant: (id: string) => api.delete(`/ai/assistants/${id}`),

  // 聊天
  chat: (data: { assistant_id: string; messages: ChatMessage[]; canvas_data?: Record<string, unknown> }) =>
    api.post<ChatResponse>('/ai/chat', data),

  // 流式聊天
  chatStream: (data: { assistant_id: string; messages: ChatMessage[]; canvas_data?: Record<string, unknown> }) => {
    const token = localStorage.getItem('rpa-token');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return fetch('/api/ai/chat/stream', {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
  },

  // 会话管理
  listSessions: (assistantId?: string) =>
    api.get<ChatSession[]>('/ai/sessions', { params: assistantId ? { assistant_id: assistantId } : {} }),
  createSession: (data: { assistant_id: string; title?: string }) =>
    api.post<ChatSession>('/ai/sessions', data),
  deleteSession: (id: string) => api.delete(`/ai/sessions/${id}`),
  getSessionMessages: (sessionId: string) =>
    api.get<Array<{ id: string; role: string; content: string; created_at: string }>>(`/ai/sessions/${sessionId}/messages`),
  saveMessage: (sessionId: string, data: { role: string; content: string }) =>
    api.post(`/ai/sessions/${sessionId}/messages`, data),
};

// Recorder APIs
export const recorderApi = {
  /** 检查录制功能是否可用 */
  status: () => api.get<{
    available: boolean;
    error?: string;
    platform: string;
    permissions_ok?: boolean;
    window_info_ok?: boolean;
  }>('/recorder/status'),
  /** 获取事件监听 WebSocket 地址 */
  getWsUrl: () => {
    const loc = window.location;
    const proto = loc.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${loc.host}/api/recorder/ws`;
  },
};

export default api;
