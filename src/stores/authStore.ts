import { create } from 'zustand';
import { api } from '@/lib/api';

interface User {
  id: number;
  username: string;
  role: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  requirePasswordChange: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  setRequirePasswordChange: (v: boolean) => void;
}

function getInitialState() {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      // 检查token是否过期
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem('token');
        return { token: null, user: null, isAuthenticated: false };
      }
      return {
        token,
        user: { id: payload.id, username: payload.username, role: payload.role || 'user' },
        isAuthenticated: true,
      };
    } catch {
      localStorage.removeItem('token');
    }
  }
  return { token: null, user: null, isAuthenticated: false };
}

export const useAuthStore = create<AuthState>((set) => ({
  ...getInitialState(),
  loading: false,
  error: null,
  requirePasswordChange: false,

  login: async (username: string, password: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.login(username, password);
      const token = res.data.token;
      const user = { id: res.data.user.id, username: res.data.user.username, role: res.data.user.role || 'user' };
      const requirePasswordChange = res.data.requirePasswordChange || false;
      localStorage.setItem('token', token);
      set({ token, user, isAuthenticated: true, loading: false, requirePasswordChange });
    } catch (err: any) {
      set({ error: err.message || '登录失败', loading: false });
      throw err;
    }
  },

  register: async (username: string, password: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.register(username, password);
      const token = res.data.token;
      const user = { id: res.data.user.id, username: res.data.user.username, role: res.data.user.role || 'user' };
      localStorage.setItem('token', token);
      set({ token, user, isAuthenticated: true, loading: false, requirePasswordChange: false });
    } catch (err: any) {
      set({ error: err.message || '注册失败', loading: false });
      throw err;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    set({ token: null, user: null, isAuthenticated: false, requirePasswordChange: false });
  },

  clearError: () => set({ error: null }),

  setRequirePasswordChange: (v: boolean) => set({ requirePasswordChange: v }),
}));
