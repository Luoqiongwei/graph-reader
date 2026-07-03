import axios from 'axios';

// 开发环境默认 /api，由 Vite 代理到 localhost:3000
// 生产环境通过 GitHub Actions 注入 VITE_API_BASE_URL，指向部署的后端
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

export const getDocuments = () => api.get('/documents').then(r => r.data);
export const getDocument = (id) => api.get(`/documents/${id}`).then(r => r.data);
export const uploadDocument = (formData) => {
  return api.post('/documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);
};
export const deleteDocument = (id) => api.delete(`/documents/${id}`).then(r => r.data);
export const extractDocument = async (id, onChunk) => {
  const res = await fetch(`${API_BASE}/extract/${id}`, { method: 'POST' });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // 保留未换行结尾的不完整片段
    lines.filter(Boolean).forEach(line => {
      try { onChunk(JSON.parse(line)); } catch {}
    });
  }
  if (buffer) {
    try { onChunk(JSON.parse(buffer)); } catch {}
  }
  // flush 可能残留的 Unicode 尾字节
  const tail = decoder.decode();
  if (tail) {
    try { onChunk(JSON.parse(tail)); } catch {}
  }
};
export const getDocumentGraph = (id) => api.get(`/graph/document/${id}`).then(r => r.data);
export const getGlobalGraph = () => api.get('/graph/global').then(r => r.data);

export default api;
