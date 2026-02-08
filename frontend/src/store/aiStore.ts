/**
 * AI 助手状态管理 Store
 * 管理模型配置、助手列表、聊天消息和画布交互
 */
import { create } from 'zustand';
import { aiApi, AIModelConfig, AIAssistantConfig, ChatMessage, CanvasUpdate, ChatSession } from '../api';

interface AIStore {
  // 面板状态
  panelOpen: boolean;
  activeTab: 'chat' | 'assistants' | 'models';

  // 模型
  models: AIModelConfig[];
  loadingModels: boolean;

  // 助手
  assistants: AIAssistantConfig[];
  activeAssistantId: string;
  loadingAssistants: boolean;

  // 聊天会话
  sessions: ChatSession[];
  activeSessionId: string | null;
  messages: ChatMessage[];
  sending: boolean;
  pendingCanvasUpdate: CanvasUpdate | null;

  // 操作
  togglePanel: () => void;
  setActiveTab: (tab: 'chat' | 'assistants' | 'models') => void;

  // 模型操作
  fetchModels: () => Promise<void>;
  addModel: (model: Partial<AIModelConfig>) => Promise<void>;
  updateModel: (id: string, model: Partial<AIModelConfig>) => Promise<void>;
  removeModel: (id: string) => Promise<void>;

  // 助手操作
  fetchAssistants: () => Promise<void>;
  addAssistant: (assistant: Partial<AIAssistantConfig>) => Promise<void>;
  updateAssistant: (id: string, assistant: Partial<AIAssistantConfig>) => Promise<void>;
  removeAssistant: (id: string) => Promise<void>;
  setActiveAssistant: (id: string) => void;

  // 会话操作
  fetchSessions: () => Promise<void>;
  createSession: () => Promise<string | null>;
  switchSession: (sessionId: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;

  // 聊天操作
  sendMessage: (content: string, canvasData?: Record<string, unknown>) => Promise<void>;
  clearMessages: () => void;
  applyCanvasUpdate: () => void;
  dismissCanvasUpdate: () => void;
}

export const useAIStore = create<AIStore>((set, get) => ({
  // 初始状态
  panelOpen: false,
  activeTab: 'chat',
  models: [],
  loadingModels: false,
  assistants: [],
  activeAssistantId: 'default-assistant',
  loadingAssistants: false,
  sessions: [],
  activeSessionId: null,
  messages: [],
  sending: false,
  pendingCanvasUpdate: null,

  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  setActiveTab: (tab) => set({ activeTab: tab }),

  // 模型
  fetchModels: async () => {
    set({ loadingModels: true });
    try {
      const res = await aiApi.listModels();
      set({ models: res.data });
    } catch {
      console.error('获取模型列表失败');
    } finally {
      set({ loadingModels: false });
    }
  },

  addModel: async (model) => {
    try {
      await aiApi.createModel(model);
      await get().fetchModels();
    } catch {
      console.error('添加模型失败');
    }
  },

  updateModel: async (id, model) => {
    try {
      await aiApi.updateModel(id, model);
      await get().fetchModels();
    } catch {
      console.error('更新模型失败');
    }
  },

  removeModel: async (id) => {
    try {
      await aiApi.deleteModel(id);
      await get().fetchModels();
    } catch {
      console.error('删除模型失败');
    }
  },

  // 助手
  fetchAssistants: async () => {
    set({ loadingAssistants: true });
    try {
      const res = await aiApi.listAssistants();
      set({ assistants: res.data });
      // 设置默认助手
      const defaultOne = res.data.find((a: AIAssistantConfig) => a.is_default) || res.data[0];
      if (defaultOne) {
        set({ activeAssistantId: defaultOne.id });
      }
    } catch {
      console.error('获取助手列表失败');
    } finally {
      set({ loadingAssistants: false });
    }
  },

  addAssistant: async (assistant) => {
    try {
      await aiApi.createAssistant(assistant);
      await get().fetchAssistants();
    } catch {
      console.error('添加助手失败');
    }
  },

  updateAssistant: async (id, assistant) => {
    try {
      await aiApi.updateAssistant(id, assistant);
      await get().fetchAssistants();
    } catch {
      console.error('更新助手失败');
    }
  },

  removeAssistant: async (id) => {
    try {
      await aiApi.deleteAssistant(id);
      await get().fetchAssistants();
    } catch {
      console.error('删除助手失败');
    }
  },

  setActiveAssistant: (id) => set({ activeAssistantId: id }),

  // 会话管理
  fetchSessions: async () => {
    try {
      const res = await aiApi.listSessions(get().activeAssistantId);
      set({ sessions: res.data });
    } catch {
      console.error('获取会话列表失败');
    }
  },

  createSession: async () => {
    try {
      const { activeAssistantId } = get();
      const res = await aiApi.createSession({ assistant_id: activeAssistantId });
      const session = res.data;
      set((s) => ({
        sessions: [session, ...s.sessions],
        activeSessionId: session.id,
        messages: [],
        pendingCanvasUpdate: null,
      }));
      return session.id;
    } catch {
      console.error('创建会话失败');
      return null;
    }
  },

  switchSession: async (sessionId) => {
    try {
      const res = await aiApi.getSessionMessages(sessionId);
      const msgs: ChatMessage[] = res.data.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
        timestamp: m.created_at,
      }));
      set({ activeSessionId: sessionId, messages: msgs, pendingCanvasUpdate: null });
    } catch {
      console.error('加载会话消息失败');
    }
  },

  deleteSession: async (sessionId) => {
    try {
      await aiApi.deleteSession(sessionId);
      const { activeSessionId } = get();
      set((s) => {
        const sessions = s.sessions.filter((ss) => ss.id !== sessionId);
        return {
          sessions,
          ...(activeSessionId === sessionId ? { activeSessionId: null, messages: [], pendingCanvasUpdate: null } : {}),
        };
      });
    } catch {
      console.error('删除会话失败');
    }
  },

  // 聊天 - 使用流式输出
  sendMessage: async (content, canvasData) => {
    const { activeAssistantId, messages, activeSessionId } = get();

    // 如果没有活跃会话，自动创建一个
    let sessionId = activeSessionId;
    if (!sessionId) {
      sessionId = await get().createSession();
    }

    const userMsg: ChatMessage = {
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    // 保存用户消息到数据库
    if (sessionId) {
      aiApi.saveMessage(sessionId, { role: 'user', content }).catch(() => {});
    }

    // 添加用户消息 + 空的助手消息占位
    const placeholderMsg: ChatMessage = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    set({ messages: [...messages, userMsg, placeholderMsg], sending: true });

    try {
      const response = await aiApi.chatStream({
        assistant_id: activeAssistantId,
        messages: [...messages, userMsg],
        canvas_data: canvasData,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应流');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const dataStr = trimmed.slice(6);

          try {
            const payload = JSON.parse(dataStr);

            if (payload.error) {
              // 错误事件
              set((s) => {
                const msgs = [...s.messages];
                msgs[msgs.length - 1] = {
                  ...msgs[msgs.length - 1],
                  content: `⚠️ ${payload.error}`,
                };
                return { messages: msgs };
              });
              return;
            }

            if (payload.token) {
              // 增量 token
              set((s) => {
                const msgs = [...s.messages];
                const last = msgs[msgs.length - 1];
                msgs[msgs.length - 1] = {
                  ...last,
                  content: last.content + payload.token,
                };
                return { messages: msgs };
              });
            }

            if (payload.done) {
              // 流结束，处理画布更新
              const finalContent = payload.full_text || get().messages[get().messages.length - 1]?.content || '';
              // 保存助手消息到数据库
              if (sessionId) {
                aiApi.saveMessage(sessionId, { role: 'assistant', content: finalContent }).catch(() => {});
              }
              set((s) => {
                const msgs = [...s.messages];
                msgs[msgs.length - 1] = {
                  ...msgs[msgs.length - 1],
                  content: finalContent,
                  timestamp: payload.timestamp || new Date().toISOString(),
                };
                return {
                  messages: msgs,
                  pendingCanvasUpdate: payload.canvas_update || null,
                };
              });
            }
          } catch {
            // 忽略解析错误
          }
        }
      }
    } catch {
      set((s) => {
        const msgs = [...s.messages];
        msgs[msgs.length - 1] = {
          role: 'assistant',
          content: '⚠️ 请求失败，请检查模型配置和网络连接。',
          timestamp: new Date().toISOString(),
        };
        return { messages: msgs };
      });
    } finally {
      set({ sending: false });
    }
  },

  clearMessages: () => set({ messages: [], pendingCanvasUpdate: null, activeSessionId: null }),
  applyCanvasUpdate: () => set({ pendingCanvasUpdate: null }),
  dismissCanvasUpdate: () => set({ pendingCanvasUpdate: null }),
}));
