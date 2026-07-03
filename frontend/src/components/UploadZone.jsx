import React, { useState, useCallback } from 'react';
import { uploadDocument } from '../api';

export default function UploadZone({ onUploaded }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');

  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (!files.length) return;
    await doUpload(files[0]);
  }, []);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    await doUpload(file);
  };

  const doUpload = async (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'pptx'].includes(ext)) {
      setProgress('仅支持 PDF 和 PPTX 文件');
      return;
    }
    setUploading(true);
    setProgress('正在上传并解析...');
    try {
      const form = new FormData();
      form.append('file', file);
      const data = await uploadDocument(form);
      setProgress(`上传成功：${data.originalName}（共 ${data.pages} 页）`);
      onUploaded();
      setTimeout(() => setProgress(''), 3000);
    } catch (err) {
      setProgress('上传失败：' + (err.response?.data?.error || err.message));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      style={dropStyle(isDragging)}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <input
        id="file-input"
        type="file"
        accept=".pdf,.pptx"
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />
      <label htmlFor="file-input" style={{ cursor: 'pointer', display: 'block', width: '100%' }}>
        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📄</div>
        <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
          {uploading ? '解析中...' : '拖拽文件到此处，或点击选择'}
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          支持 PDF、PPTX 格式（最大 20MB）
        </div>
      </label>
      {progress && (
        <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--accent)' }}>
          {progress}
        </div>
      )}
    </div>
  );
}

function dropStyle(active) {
  return {
    border: `2px dashed ${active ? 'var(--primary)' : 'var(--border)'}`,
    borderRadius: 'var(--radius)',
    padding: '1.5rem',
    textAlign: 'center',
    background: active ? 'rgba(59,130,246,0.08)' : 'var(--surface)',
    transition: 'all 0.2s',
    marginBottom: '1rem'
  };
}
