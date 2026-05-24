import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Shirt } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const { login, register, loading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    api.getRegistrationStatus().then((res) => {
      setRegistrationOpen(res.data.registration_open);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    clearError();

    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register(username, password);
      }
      navigate('/');
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || (mode === 'login' ? '登录失败' : '注册失败');
      setLocalError(msg);
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-brand rounded-2xl shadow-lg mb-3">
            <Shirt className="w-7 h-7 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-brand">SmartWardrobe</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">智能衣柜管理</p>
        </div>

        {/* 切换标签 */}
        <div className="flex mb-6 bg-slate-100 rounded-xl p-1">
          <button
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
              mode === 'login'
                ? 'bg-white text-brand shadow-sm'
                : 'text-[var(--color-text-secondary)] hover:text-brand'
            }`}
            onClick={() => { setMode('login'); setLocalError(''); clearError(); }}
          >
            登录
          </button>
          {registrationOpen && (
            <button
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'register'
                  ? 'bg-white text-brand shadow-sm'
                  : 'text-[var(--color-text-secondary)] hover:text-brand'
              }`}
              onClick={() => { setMode('register'); setLocalError(''); clearError(); }}
            >
              注册
            </button>
          )}
        </div>

        {!registrationOpen && (
          <p className="text-xs text-[var(--color-text-secondary)] mb-4 text-center">注册已关闭，请联系管理员</p>
        )}

        {/* 表单 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="用户名"
              className="w-full pl-10 pr-4 py-3 bg-white border border-[var(--color-border)] rounded-xl focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all text-sm"
              required
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="密码"
              className="w-full pl-10 pr-4 py-3 bg-white border border-[var(--color-border)] rounded-xl focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all text-sm"
              required
            />
          </div>

          {displayError && (
            <p className="text-sm text-red-500 text-center">{displayError}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand text-white rounded-xl font-medium hover:bg-brand-light transition-all disabled:opacity-50 shadow-sm hover:shadow-md"
          >
            {loading ? '请稍候...' : mode === 'login' ? '登录' : '注册'}
          </button>
        </form>
      </div>
    </div>
  );
}
