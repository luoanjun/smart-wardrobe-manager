import { create } from 'zustand';
import { api } from '@/lib/api';

export interface ClothingItem {
  id: number;
  image_path: string;
  name: string;
  category: string;
  subcategory: string;
  color: string;
  season: string;
  style: string;
  thickness: string;
  fabric: string;
  recognition_status: string;
  recognition_error: string | null;
  created_at: string;
  updated_at: string;
}

interface Filters {
  category: string;
  subcategory: string;
  color: string;
}

interface WardrobeState {
  clothes: ClothingItem[];
  loading: boolean;
  filters: Filters;
  selectedIds: Set<number>;
  detailItem: ClothingItem | null;
  showUploadModal: boolean;
  pollingTimer: ReturnType<typeof setInterval> | null;

  fetchClothes: () => Promise<void>;
  setFilters: (filters: Filters) => void;
  toggleSelect: (id: number) => void;
  selectAll: () => void;
  clearSelection: () => void;
  deleteSelected: () => Promise<void>;
  setDetailItem: (item: ClothingItem | null) => void;
  setShowUploadModal: (show: boolean) => void;
  updateClothes: (id: number, data: Partial<ClothingItem>) => Promise<void>;
  retryRecognition: (id: number) => Promise<void>;
  startPolling: () => void;
  stopPolling: () => void;
}

export const useWardrobeStore = create<WardrobeState>((set, get) => ({
  clothes: [],
  loading: false,
  filters: { category: '', subcategory: '', color: '' },
  selectedIds: new Set<number>(),
  detailItem: null,
  showUploadModal: false,
  pollingTimer: null,

  fetchClothes: async () => {
    set({ loading: true });
    try {
      const { filters } = get();
      const params: Record<string, string> = {};
      if (filters.category) params.category = filters.category;
      if (filters.subcategory) params.subcategory = filters.subcategory;
      if (filters.color) params.color = filters.color;

      const res = await api.getClothes(Object.keys(params).length > 0 ? params : undefined);
      const clothes = res.data || [];
      set({ clothes, loading: false });

      // 如果有正在识别的衣物，启动轮询
      const hasProcessing = clothes.some(
        (c: ClothingItem) => c.recognition_status === 'pending' || c.recognition_status === 'processing'
      );
      if (hasProcessing) {
        get().startPolling();
      } else {
        get().stopPolling();
      }
    } catch {
      set({ loading: false });
    }
  },

  setFilters: (filters) => {
    set({ filters });
  },

  toggleSelect: (id) => {
    const { selectedIds } = get();
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    set({ selectedIds: newSet });
  },

  selectAll: () => {
    const { clothes } = get();
    set({ selectedIds: new Set(clothes.map((c) => c.id)) });
  },

  clearSelection: () => {
    set({ selectedIds: new Set() });
  },

  deleteSelected: async () => {
    const { selectedIds, fetchClothes } = get();
    if (selectedIds.size === 0) return;
    try {
      await api.deleteClothes(Array.from(selectedIds));
      set({ selectedIds: new Set() });
      await fetchClothes();
    } catch {
      // ignore
    }
  },

  setDetailItem: (item) => {
    set({ detailItem: item });
  },

  setShowUploadModal: (show) => {
    set({ showUploadModal: show });
  },

  updateClothes: async (id, data) => {
    try {
      await api.updateClothes(id, data);
      await get().fetchClothes();
    } catch {
      // ignore
    }
  },

  retryRecognition: async (id) => {
    try {
      await api.retryRecognition(id);
      await get().fetchClothes();
    } catch {
      // ignore
    }
  },

  startPolling: () => {
    const { pollingTimer } = get();
    if (pollingTimer) return; // 已在轮询

    const timer = setInterval(async () => {
      const { clothes } = get();
      const hasProcessing = clothes.some(
        (c) => c.recognition_status === 'pending' || c.recognition_status === 'processing'
      );
      if (!hasProcessing) {
        get().stopPolling();
        return;
      }

      // 静默刷新（不显示loading）
      try {
        const { filters } = get();
        const params: Record<string, string> = {};
        if (filters.category) params.category = filters.category;
        if (filters.subcategory) params.subcategory = filters.subcategory;
        if (filters.color) params.color = filters.color;

        const res = await api.getClothes(Object.keys(params).length > 0 ? params : undefined);
        const newClothes = res.data || [];
        set({ clothes: newClothes });

        // 更新详情弹窗数据
        const { detailItem } = get();
        if (detailItem) {
          const updated = newClothes.find((c: ClothingItem) => c.id === detailItem.id);
          if (updated) {
            set({ detailItem: updated });
          }
        }

        // 检查是否还需要继续轮询
        const stillProcessing = newClothes.some(
          (c: ClothingItem) => c.recognition_status === 'pending' || c.recognition_status === 'processing'
        );
        if (!stillProcessing) {
          get().stopPolling();
        }
      } catch {
        // ignore
      }
    }, 3000); // 每3秒轮询一次

    set({ pollingTimer: timer });
  },

  stopPolling: () => {
    const { pollingTimer } = get();
    if (pollingTimer) {
      clearInterval(pollingTimer);
      set({ pollingTimer: null });
    }
  },
}));
