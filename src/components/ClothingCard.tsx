import { RefreshCw, Check, X, Loader2 } from 'lucide-react';
import { useWardrobeStore } from '@/stores/wardrobeStore';
import type { ClothingItem } from '@/stores/wardrobeStore';
import { ALL_COLORS } from '@/lib/constants';

interface ClothingCardProps {
  item: ClothingItem;
}

const statusConfig = {
  pending: { label: '排队中', bg: 'bg-slate-100 text-slate-600' },
  processing: { label: '识别中', bg: 'bg-indigo-50 text-indigo-600' },
  completed: { label: '已完成', bg: 'bg-emerald-50 text-emerald-600' },
  failed: { label: '失败', bg: 'bg-red-50 text-red-600' },
};

export default function ClothingCard({ item }: ClothingCardProps) {
  const { toggleSelect, selectedIds, setDetailItem, retryRecognition } = useWardrobeStore();
  const isSelected = selectedIds.has(item.id);
  const status = statusConfig[item.recognition_status] || statusConfig.pending;
  const colorInfo = ALL_COLORS.find((c) => c.name === item.color);

  return (
    <div
      className="group bg-white rounded-xl shadow-sm border border-[var(--color-border)] overflow-hidden hover:shadow-md transition-all cursor-pointer relative"
      onClick={() => setDetailItem(item)}
    >
      {/* 选择复选框 - hover 时显示 */}
      <div
        className={`absolute top-1.5 left-1.5 z-10 transition-opacity ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          toggleSelect(item.id);
        }}
      >
        <div
          className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
            isSelected
              ? 'bg-brand border-brand'
              : 'bg-white/80 border-slate-300 hover:border-brand'
          }`}
        >
          {isSelected && <Check className="w-3 h-3 text-white" />}
        </div>
      </div>

      {/* 缩略图 */}
      <div className="aspect-square bg-[var(--color-warm-light)] overflow-hidden">
        <img
          src={item.image_path}
          alt={item.name || '衣物图片'}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      {/* 状态徽章 */}
      <div className="absolute top-1.5 right-1.5">
        <span
          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] sm:text-xs font-medium ${status.bg}`}
        >
          {item.recognition_status === 'processing' && (
            <Loader2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 animate-spin" />
          )}
          {status.label}
        </span>
        {item.recognition_status === 'failed' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              retryRecognition(item.id);
            }}
            className="ml-0.5 p-0.5 bg-red-100 text-red-600 rounded-md hover:bg-red-200 transition-colors"
            title="重试识别"
          >
            <RefreshCw className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
          </button>
        )}
      </div>

      {/* 信息区 - 移动端更紧凑 */}
      <div className="p-2 sm:p-2.5 space-y-0.5 sm:space-y-1">
        <p className="font-medium text-xs sm:text-sm text-[var(--color-text)] truncate">
          {item.name || '未命名'}
        </p>
        <p className="text-[10px] sm:text-xs text-[var(--color-text-secondary)]">
          {item.category}{item.subcategory ? ` · ${item.subcategory}` : ''}
        </p>
        <div className="flex items-center gap-1">
          {colorInfo && (
            <>
              <span
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-[var(--color-border)] flex-shrink-0"
                style={{ backgroundColor: colorInfo.hex }}
              />
              <span className="text-[10px] sm:text-xs text-[var(--color-text-secondary)]">{item.color}</span>
            </>
          )}
        </div>
        <p className="text-[10px] sm:text-xs text-[var(--color-text-secondary)] truncate hidden sm:block">
          {[item.season, item.style, item.thickness].filter(Boolean).join(' | ')}
        </p>
      </div>
    </div>
  );
}
