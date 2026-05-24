const API_BASE = '/api';

async function request(path: string, options: RequestInit = {}): Promise<any> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: '请求失败' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

async function uploadFiles(files: File[], onProgress?: (progress: number) => void): Promise<any> {
  const token = localStorage.getItem('token');
  const formData = new FormData();
  files.forEach(file => formData.append('images', file));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/clothes/upload`);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error(JSON.parse(xhr.responseText).error || '上传失败'));
      }
    };

    xhr.onerror = () => reject(new Error('网络错误'));
    xhr.send(formData);
  });
}

export const api = {
  // 认证
  register: (username: string, password: string) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) }),
  login: (username: string, password: string) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  getRegistrationStatus: () =>
    request('/auth/registration-status'),
  changePassword: (old_password: string, new_password: string) =>
    request('/auth/change-password', { method: 'PUT', body: JSON.stringify({ old_password, new_password }) }),

  // 衣物
  getClothes: (params?: Record<string, string>) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/clothes${query}`);
  },
  uploadClothes: (files: File[], onProgress?: (p: number) => void) => uploadFiles(files, onProgress),
  updateClothes: (id: number, data: any) =>
    request(`/clothes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteClothes: (ids: number[]) =>
    request('/clothes', { method: 'DELETE', body: JSON.stringify({ ids }) }),
  retryRecognition: (id: number) =>
    request(`/clothes/${id}/retry`, { method: 'POST' }),
  replaceImage: (id: number, file: File) => {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('image', file);
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/clothes/${id}/replace-image`);
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(new Error(JSON.parse(xhr.responseText).error || '替换失败'));
        }
      };
      xhr.onerror = () => reject(new Error('网络错误'));
      xhr.send(formData);
    });
  },

  // 设置
  getSettings: () => request('/settings'),
  updateSettings: (data: any) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(data) }),

  // 管理员
  getRegistrationConfig: () => request('/admin/registration'),
  updateRegistrationConfig: (registration_open: boolean) =>
    request('/admin/registration', { method: 'PUT', body: JSON.stringify({ registration_open }) }),
};
