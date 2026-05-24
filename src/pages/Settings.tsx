import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Save, Shield, KeyRound } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import Navbar from '@/components/Navbar';

interface Settings {
  ai_model: string;
  ai_endpoint: string;
  api_key: string;
}

export default function Settings() {
  const [form, setForm] = useState<Settings>({
    ai_model: '',
    ai_endpoint: '',
    api_key: '',
  });
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [savingReg, setSavingReg] = useState(false);
  const [pwdForm, setPwdForm] = useState({ old: '', new: '', confirm: '' });
  const [pwdMsg, setPwdMsg] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    api.getSettings().then((res) => {
      const settings = res.data || {};
      setForm({
        ai_model: settings.ai_model || '',
        ai_endpoint: settings.ai_endpoint || '',
        api_key: settings.ai_api_key || '',
      });
    }).catch(() => {});

    if (isAdmin) {
      api.getRegistrationConfig().then((res) => {
        setRegistrationOpen(res.data.registration_open);
      }).catch(() => {});
    }
  }, [isAdmin]);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      await api.updateSettings({
        ai_model: form.ai_model,
        ai_endpoint: form.ai_endpoint,
        ai_api_key: form.api_key,
      });
      setMessage('保存成功');
    } catch {
      setMessage('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRegistration = async () => {
    setSavingReg(true);
    try {
      const newValue = !registrationOpen;
      await api.updateRegistrationConfig(newValue);
      setRegistrationOpen(newValue);
    } catch {
      // ignore
    } finally {
      setSavingReg(false);
    }
  };

  const handleChangePassword = async () => {
    setPwdMsg('');
    if (!pwdForm.old || !pwdForm.new) {
      setPwdMsg('请填写旧密码和新密码');
      return;
    }
    if (pwdForm.new.length < 6) {
      setPwdMsg('新密码至少6位');
      return;
    }
    if (pwdForm.new !== pwdForm.confirm) {
      setPwdMsg('两次密码不一致');
      return;
    }
    setSavingPwd(true);
    try {
      await api.changePassword(pwdForm.old, pwdForm.new);
      setPwdMsg('密码修改成功');
      setPwdForm({ old: '', new: '', confirm: '' });
      useAuthStore.getState().setRequirePasswordChange(false);
    } catch (err: any) {
      setPwdMsg(err.message || '修改失败');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />

      <main className="pt-16">
        <div className="max-w-xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-brand" />
            </button>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-brand">设置</h1>
          </div>

          {/* 修改密码 */}
          <div className="bg-white rounded-xl shadow-sm border border-[var(--color-border)] p-5">
            <div className="flex items-center gap-2 mb-4">
              <KeyRound className="w-4 h-4 text-brand" />
              <h2 className="font-display text-sm font-semibold text-brand">修改密码</h2>
            </div>
            <div className="space-y-3">
              <input
                type="password"
                value={pwdForm.old}
                onChange={(e) => setPwdForm({ ...pwdForm, old: e.target.value })}
                placeholder="旧密码"
                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-lg bg-[var(--color-bg)] focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-colors text-sm"
              />
              <input
                type="password"
                value={pwdForm.new}
                onChange={(e) => setPwdForm({ ...pwdForm, new: e.target.value })}
                placeholder="新密码（至少6位）"
                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-lg bg-[var(--color-bg)] focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-colors text-sm"
              />
              <input
                type="password"
                value={pwdForm.confirm}
                onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
                placeholder="确认新密码"
                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-lg bg-[var(--color-bg)] focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-colors text-sm"
              />
              {pwdMsg && (
                <p className={`text-xs ${pwdMsg === '密码修改成功' ? 'text-emerald-600' : 'text-red-500'}`}>
                  {pwdMsg}
                </p>
              )}
              <button
                onClick={handleChangePassword}
                disabled={savingPwd}
                className="w-full py-2 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-light transition-colors disabled:opacity-50"
              >
                {savingPwd ? '修改中...' : '修改密码'}
              </button>
            </div>
          </div>

          {/* 管理员区域 */}
          {isAdmin && (
            <div className="bg-white rounded-xl shadow-sm border border-[var(--color-border)] p-5">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-brand" />
                <h2 className="font-display text-sm font-semibold text-brand">管理员</h2>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[var(--color-text)]">开放新用户注册</p>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    {registrationOpen ? '当前允许新用户注册' : '当前禁止新用户注册'}
                  </p>
                </div>
                <button
                  onClick={handleToggleRegistration}
                  disabled={savingReg}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                    registrationOpen ? 'bg-brand' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      registrationOpen ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* AI 配置 */}
          <div className="bg-white rounded-xl shadow-sm border border-[var(--color-border)] p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-brand">AI 识别配置</h2>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                模型名称
              </label>
              <input
                type="text"
                value={form.ai_model}
                onChange={(e) => setForm({ ...form, ai_model: e.target.value })}
                placeholder="例如：glm-4.6v-flash"
                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-lg bg-[var(--color-bg)] focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-colors text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                端点 URL
              </label>
              <input
                type="text"
                value={form.ai_endpoint}
                onChange={(e) => setForm({ ...form, ai_endpoint: e.target.value })}
                placeholder="例如：https://open.bigmodel.cn/api/paas/v4"
                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-lg bg-[var(--color-bg)] focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-colors text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                API Key
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={form.api_key}
                  onChange={(e) => setForm({ ...form, api_key: e.target.value })}
                  placeholder="sk-..."
                  className="w-full px-3 py-2.5 pr-10 border border-[var(--color-border)] rounded-lg bg-[var(--color-bg)] focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand transition-colors text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] hover:text-brand transition-colors"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {message && (
              <p className={`text-xs ${message === '保存成功' ? 'text-emerald-600' : 'text-red-500'}`}>
                {message}
              </p>
            )}

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-2.5 bg-brand text-white rounded-lg font-medium hover:bg-brand-light transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? '保存中...' : '保存设置'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
