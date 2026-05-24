import { Shirt } from 'lucide-react';
import { useWardrobeStore } from '@/stores/wardrobeStore';
import ClothingCard from './ClothingCard';

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-[var(--color-border)] overflow-hidden animate-pulse">
      <div className="aspect-square bg-[var(--color-warm-light)]" />
      <div className="p-2.5 space-y-1.5">
        <div className="h-3.5 bg-[var(--color-warm-light)] rounded w-3/4" />
        <div className="h-3 bg-[var(--color-warm-light)] rounded w-1/2" />
      </div>
    </div>
  );
}

export default function ClothingGrid() {
  const { clothes, loading } = useWardrobeStore();

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (clothes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--color-text-secondary)]">
        <Shirt className="w-16 h-16 mb-4 opacity-30" />
        <p className="text-lg font-medium">还没有衣物</p>
        <p className="text-sm mt-1">点击下方按钮上传你的第一件衣物</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
      {clothes.map((item) => (
        <ClothingCard key={item.id} item={item} />
      ))}
    </div>
  );
}
