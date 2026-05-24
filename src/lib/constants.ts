export const CATEGORIES = {
  '上衣': ['T恤', '衬衫', '卫衣', '针织衫/毛衣', '打底衫', '马甲/背心'],
  '外套': ['夹克', '牛仔外套', '西装外套', '风衣', '棉服/棉袄', '羽绒服', '大衣'],
  '下装': ['牛仔裤', '休闲裤', '运动裤', '西裤', '短裤', '半身裙'],
  '裙装': ['连衣裙', '吊带裙', '背带裙'],
  '鞋': ['板鞋/帆布鞋', '运动鞋', '休闲皮鞋', '凉鞋', '短靴', '长靴'],
} as const;

export type CategoryType = keyof typeof CATEGORIES;
export type SubcategoryType = typeof CATEGORIES[CategoryType][number];

export const COLOR_GROUPS = {
  '无彩系': [
    { name: '黑色', hex: '#1a1a1a' },
    { name: '白色', hex: '#ffffff' },
    { name: '浅灰', hex: '#c0c0c0' },
    { name: '深灰', hex: '#606060' },
    { name: '米白', hex: '#f5f0e8' },
  ],
  '暖调系': [
    { name: '正红', hex: '#e60000' },
    { name: '酒红', hex: '#8b0000' },
    { name: '橘色', hex: '#ff8c00' },
    { name: '姜黄', hex: '#e6b800' },
    { name: '杏色', hex: '#f5c5a3' },
    { name: '卡其', hex: '#c3b091' },
    { name: '驼色', hex: '#a88b6a' },
    { name: '咖啡色', hex: '#6f4e37' },
  ],
  '冷调系': [
    { name: '天蓝', hex: '#87ceeb' },
    { name: '藏蓝', hex: '#003366' },
    { name: '墨绿', hex: '#2d5016' },
    { name: '草绿', hex: '#4caf50' },
    { name: '青色', hex: '#008b8b' },
  ],
  '柔色系': [
    { name: '浅粉', hex: '#ffb6c1' },
    { name: '玫红', hex: '#e91e8c' },
    { name: '淡紫', hex: '#d8bfd8' },
    { name: '深紫', hex: '#6a0dad' },
  ],
} as const;

export type ColorType = typeof COLOR_GROUPS[keyof typeof COLOR_GROUPS][number]['name'];

export const ALL_COLORS: { name: string; hex: string }[] =
  Object.values(COLOR_GROUPS).flat();
