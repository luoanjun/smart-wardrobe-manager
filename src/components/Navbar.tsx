import { useNavigate } from 'react-router-dom';
import { Settings, LogOut, Shirt } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 h-14 bg-white/80 backdrop-blur-lg border-b border-[var(--color-border)] z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 h-full flex items-center justify-between">
        <h1
          className="font-display text-lg sm:text-xl font-bold text-brand cursor-pointer flex items-center gap-1.5"
          onClick={() => navigate('/')}
        >
          <Shirt className="w-5 h-5 sm:w-6 sm:h-6" />
          SmartWardrobe
        </h1>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-xs sm:text-sm text-[var(--color-text-secondary)] hidden sm:block">
            {user?.username}
          </span>
          <button
            onClick={() => navigate('/settings')}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            title="设置"
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--color-text-secondary)]" />
          </button>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            title="退出登录"
          >
            <LogOut className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--color-text-secondary)]" />
          </button>
        </div>
      </div>
    </nav>
  );
}
