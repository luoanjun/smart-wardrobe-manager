import { X } from 'lucide-react';
import { useWardrobeStore } from '@/stores/wardrobeStore';
import { CATEGORIES, ALL_COLORS, type CategoryType } from '@/lib/constants';

export default function FilterBar() {
  const { filters, setFilters } = useWardrobeStore();

  const categories: CategoryType[] = ['上衣', '外套', '下装', '裙装', '鞋'];
  const subcategories = filters.category
    ? CATEGORIES[filters.category] || []
    : [];

  const hasFilter = filters.category || filters.color;

  return (
    <div className="space-y-3">
      {/* 类别标签 */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        <button
          onClick={() => setFilters({ category: '', subcategory: '', color: '' })}
          className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
            !filters.category
              ? 'bg-brand text-white shadow-sm'
              : 'bg-white text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-brand hover:text-brand'
          }`}
        >
          全部
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilters({ category: cat, subcategory: '', color: filters.color })}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
              filters.category === cat
                ? 'bg-brand text-white shadow-sm'
                : 'bg-white text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-brand hover:text-brand'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 子类别标签 */}
      {subcategories.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilters({ ...filters, subcategory: '' })}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              !filters.subcategory
                ? 'bg-brand-light text-white'
                : 'bg-slate-50 text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-brand-light'
            }`}
          >
            全部
          </button>
          {subcategories.map((sub) => (
            <button
              key={sub}
              onClick={() => setFilters({ ...filters, subcategory: sub })}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                filters.subcategory === sub
                  ? 'bg-brand-light text-white'
                  : 'bg-slate-50 text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-brand-light'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {/* 颜色筛选 */}
      <div className="flex flex-wrap gap-1.5 items-center">
        {ALL_COLORS.map((color) => (
          <button
            key={color.name}
            title={color.name}
            onClick={() =>
              setFilters({
                ...filters,
                color: filters.color === color.name ? '' : color.name,
              })
            }
            className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 transition-all flex-shrink-0 ${
              filters.color === color.name
                ? 'border-brand scale-110 shadow-sm'
                : 'border-[var(--color-border)] hover:scale-110'
            }`}
            style={{ backgroundColor: color.hex }}
          />
        ))}
        {hasFilter && (
          <button
            onClick={() => setFilters({ category: '', subcategory: '', color: '' })}
            className="ml-1 inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-xs text-red-500 hover:bg-red-50 transition-colors"
          >
            <X className="w-3 h-3" />
            清除
          </button>
        )}
      </div>
    </div>
  );
}
