import { Trash2, CheckSquare, Square } from 'lucide-react';
import { useWardrobeStore } from '@/stores/wardrobeStore';

export default function BatchActions() {
  const { selectedIds, clothes, selectAll, clearSelection, deleteSelected } = useWardrobeStore();
  const allSelected = clothes.length > 0 && selectedIds.size === clothes.length;

  const handleDelete = () => {
    if (window.confirm(`确定删除选中的 ${selectedIds.size} 件衣物吗？此操作不可撤销。`)) {
      deleteSelected();
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 animate-slide-up">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="bg-white rounded-2xl shadow-lg border border-[var(--color-border)] px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-brand">
              已选中 {selectedIds.size} 件
            </span>
            <button
              onClick={allSelected ? clearSelection : selectAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-[var(--color-text-secondary)] hover:bg-warm-light rounded-lg transition-colors"
            >
              {allSelected ? (
                <>
                  <CheckSquare className="w-4 h-4" />
                  取消全选
                </>
              ) : (
                <>
                  <Square className="w-4 h-4" />
                  全选
                </>
              )}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={clearSelection}
              className="px-3 py-1.5 text-sm text-[var(--color-text-secondary)] hover:bg-warm-light rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleDelete}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              删除
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
