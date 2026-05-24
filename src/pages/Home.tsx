import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import FilterBar from '@/components/FilterBar';
import ClothingGrid from '@/components/ClothingGrid';
import BatchActions from '@/components/BatchActions';
import UploadModal from '@/components/UploadModal';
import { useWardrobeStore } from '@/stores/wardrobeStore';
import { useAuthStore } from '@/stores/authStore';
import { Plus, AlertTriangle } from 'lucide-react';

export default function Home() {
  const { fetchClothes, filters, showUploadModal, setShowUploadModal, selectedIds } = useWardrobeStore();
  const requirePasswordChange = useAuthStore(s => s.requirePasswordChange);
  const setRequirePasswordChange = useAuthStore(s => s.setRequirePasswordChange);
  const navigate = useNavigate();

  useEffect(() => {
    fetchClothes();
  }, [fetchClothes, filters]);

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />

      <main className="pt-16 pb-24">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 space-y-4">
          {/* 筛选栏 */}
          <FilterBar />

          {/* 衣物网格 */}
          <ClothingGrid />
        </div>
      </main>

      {/* 默认密码提示弹窗 */}
      {requirePasswordChange && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full animate-slide-up">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-display font-bold text-brand">安全提示</h3>
            </div>
            <p className="text-sm text-[var(--color-text-secondary)] mb-5">
              您正在使用默认密码，请前往设置页修改密码以确保账户安全。
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setRequirePasswordChange(false)}
                className="flex-1 py-2 border border-[var(--color-border)] rounded-lg text-sm text-[var(--color-text-secondary)] hover:bg-slate-50 transition-colors"
              >
                稍后
              </button>
              <button
                onClick={() => { setRequirePasswordChange(false); navigate('/settings'); }}
                className="flex-1 py-2 bg-brand text-white rounded-lg text-sm font-medium hover:bg-brand-light transition-colors"
              >
                去修改
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 上传按钮 - 更明显 */}
      <button
        onClick={() => setShowUploadModal(true)}
        className="fixed bottom-6 right-6 w-14 h-14 sm:w-16 sm:h-16 bg-brand text-white rounded-2xl shadow-lg hover:shadow-xl hover:bg-brand-light transition-all flex items-center justify-center z-30 active:scale-95"
        title="上传衣物"
      >
        <Plus className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>

      {/* 批量操作栏 */}
      {selectedIds.size > 0 && <BatchActions />}

      {/* 上传弹窗 */}
      {showUploadModal && <UploadModal />}
    </div>
  );
}
