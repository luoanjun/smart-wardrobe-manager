import { useState, useRef } from 'react';
import { X, Save, RefreshCw, Pencil, ImagePlus } from 'lucide-react';
import { useWardrobeStore } from '@/stores/wardrobeStore';
import { api } from '@/lib/api';
import { CATEGORIES, ALL_COLORS } from '@/lib/constants';
import type { CategoryType } from '@/lib/constants';

export default function DetailModal() {
  const { detailItem, setDetailItem, updateClothes, retryRecognition, fetchClothes } = useWardrobeStore();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [form, setForm] = useState({
    name: detailItem?.name || '',
    category: detailItem?.category || '',
    subcategory: detailItem?.subcategory || '',
    color: detailItem?.color || '',
    season: detailItem?.season || '',
    style: detailItem?.style || '',
    thickness: detailItem?.thickness || '',
    fabric: detailItem?.fabric || '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!detailItem) return null;

  const handleClose = () => {
    setEditing(false);
    setDetailItem(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateClothes(detailItem.id, form);
      setEditing(false);
    } catch {
      // error handled in store
    } finally {
      setSaving(false);
    }
  };

  const handleRetry = async () => {
    await retryRecognition(detailItem.id);
  };

  const handleReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReplacing(true);
    try {
      const result = await api.replaceImage(detailItem.id, file) as any;
      const updated = result.data;
      // 更新本地状态
      useWardrobeStore.setState((state) => ({
        clothes: state.clothes.map((c) =>
          c.id === detailItem.id ? { ...c, ...updated } : c
        ),
        detailItem: { ...detailItem, ...updated },
      }));
    } catch (err: any) {
      console.error('替换图片失败:', err);
    } finally {
      setReplacing(false);
    }
  };

  const subcategories = form.category
    ? (CATEGORIES[form.category as CategoryType] as readonly string[]) || []
    : [];

  const statusLabels: Record<string, string> = {
    pending: '排队中',
    processing: '识别中',
    completed: '已完成',
    failed: '失败',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in" onClick={handleClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)]">
          <h2 className="font-display text-lg font-bold text-brand">衣物详情</h2>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-warm transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* 左侧大图 */}
          <div className="md:w-1/2 p-4">
            <div className="aspect-square bg-[var(--color-warm-light)] rounded-xl overflow-hidden relative group">
              <img
                src={detailItem.image_path}
                alt={detailItem.name || '衣物图片'}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={replacing}
                className="absolute bottom-2 right-2 p-2 bg-black/50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70 disabled:opacity-50"
                title="替换图片"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleReplaceImage}
                className="hidden"
              />
              {replacing && (
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <div className="text-white text-sm">替换中...</div>
                </div>
              )}
            </div>
          </div>

          {/* 右侧信息 */}
          <div className="md:w-1/2 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--color-text-secondary)]">
                状态：{statusLabels[detailItem.recognition_status] || detailItem.recognition_status}
              </span>
              <button
                onClick={() => setEditing(!editing)}
                className="p-1.5 rounded-lg hover:bg-warm transition-colors"
              >
                <Pencil className="w-4 h-4 text-brand" />
              </button>
            </div>

            {editing ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">名称</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">类别</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value, subcategory: '' })}
                      className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    >
                      <option value="">选择类别</option>
                      {Object.keys(CATEGORIES).map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">子类别</label>
                    <select
                      value={form.subcategory}
                      onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                      className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    >
                      <option value="">选择子类别</option>
                      {subcategories.map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">颜色</label>
                  <select
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                  >
                    <option value="">选择颜色</option>
                    {ALL_COLORS.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">季节</label>
                    <input
                      value={form.season}
                      onChange={(e) => setForm({ ...form, season: e.target.value })}
                      className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">风格</label>
                    <input
                      value={form.style}
                      onChange={(e) => setForm({ ...form, style: e.target.value })}
                      className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">厚薄</label>
                    <input
                      value={form.thickness}
                      onChange={(e) => setForm({ ...form, thickness: e.target.value })}
                      className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">面料</label>
                    <input
                      value={form.fabric}
                      onChange={(e) => setForm({ ...form, fabric: e.target.value })}
                      className="w-full px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div>
                  <p className="text-sm font-medium text-[var(--color-text)]">{detailItem.name || '未命名'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--color-text-secondary)]">类别：</span>
                  <span className="text-sm">{detailItem.category}{detailItem.subcategory ? ` · ${detailItem.subcategory}` : ''}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--color-text-secondary)]">颜色：</span>
                  {(() => {
                    const c = ALL_COLORS.find((c) => c.name === detailItem.color);
                    return c ? (
                      <span className="flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 rounded-full border border-[var(--color-border)]" style={{ backgroundColor: c.hex }} />
                        <span className="text-sm">{detailItem.color}</span>
                      </span>
                    ) : (
                      <span className="text-sm">{detailItem.color || '-'}</span>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-xs text-[var(--color-text-secondary)]">季节：</span>{detailItem.season || '-'}</div>
                  <div><span className="text-xs text-[var(--color-text-secondary)]">风格：</span>{detailItem.style || '-'}</div>
                  <div><span className="text-xs text-[var(--color-text-secondary)]">厚薄：</span>{detailItem.thickness || '-'}</div>
                  <div><span className="text-xs text-[var(--color-text-secondary)]">面料：</span>{detailItem.fabric || '-'}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 底部操作 */}
        <div className="flex items-center gap-3 p-4 border-t border-[var(--color-border)]">
          {editing ? (
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? '保存中...' : '保存'}
            </button>
          ) : (
            detailItem.recognition_status === 'failed' && (
              <button
                onClick={handleRetry}
                className="flex-1 py-2.5 border border-accent text-accent rounded-lg text-sm font-medium hover:bg-accent hover:text-white transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                重新识别
              </button>
            )
          )}
          <button
            onClick={handleClose}
            className="flex-1 py-2.5 border border-[var(--color-border)] rounded-lg text-sm font-medium hover:bg-warm-light transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
