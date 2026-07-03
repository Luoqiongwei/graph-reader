import React from 'react';
import { deleteDocument, extractDocument } from '../api';

export default function DocumentList({ docs, selectedId, onSelect, onChange }) {
  const [progressMap, setProgressMap] = React.useState({});

  const handleExtract = async (id, e) => {
    e.stopPropagation();
    setProgressMap(prev => ({ ...prev, [id]: '开始分析...' }));
    onSelect({ id, status: 'extracting', progress: '开始分析...' });
    try {
      await extractDocument(id, (chunk) => {
        if (chunk.error) {
          setProgressMap(prev => ({ ...prev, [id]: chunk.error }));
          onSelect({ id, status: 'error', progress: chunk.error });
        } else if (chunk.stage === 'done') {
          setProgressMap(prev => { const next = { ...prev }; delete next[id]; return next; });
          onSelect({ id, status: 'completed', progress: '', ...chunk });
          onChange();
        } else {
          setProgressMap(prev => ({ ...prev, [id]: chunk.message }));
          onSelect({ id, status: 'extracting', progress: chunk.message });
        }
      });
    } catch (err) {
      setProgressMap(prev => ({ ...prev, [id]: err.message }));
      onSelect({ id, status: 'error', progress: err.message });
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('确定删除该文档？')) return;
    await deleteDocument(id);
    onChange();
    if (selectedId === id) onSelect(null);
  };

  return (
    <div style={{ padding: '0 0.5rem' }}>
      <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
        文档列表
      </h3>
      {docs.length === 0 && (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
          暂无文档，请先上传
        </div>
      )}
      {docs.map(doc => (
        <div
          key={doc.id}
          style={itemStyle(doc.id === selectedId)}
          onClick={() => onSelect(doc.id === selectedId ? null : doc.id)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>{doc.type === 'pdf' ? '📕' : '📊'}</span>
            <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
              {doc.originalName}
            </span>
          </div>
          {progressMap[doc.id] && (
            <div style={{ fontSize: '0.75rem', color: 'var(--primary)', marginTop: '0.35rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {progressMap[doc.id]}
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem' }}>
            <StatusBadge status={doc.status} />
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              {doc.status !== 'extracting' && (
                <button style={btnStyle} onClick={(e) => handleExtract(doc.id, e)}>
                  {doc.status === 'completed' ? '重新分析' : '分析'}
                </button>
              )}
              <button style={{ ...btnStyle, color: '#ef4444' }} onClick={(e) => handleDelete(doc.id, e)}>删除</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }) {
  const colors = {
    pending: 'var(--text-muted)',
    parsed: 'var(--accent-warm)',
    extracting: 'var(--primary)',
    completed: 'var(--accent)',
    error: '#ef4444'
  };
  const labels = {
    pending: '待解析',
    parsed: '已解析',
    extracting: '分析中',
    completed: '已完成',
    error: '出错'
  };
  return (
    <span style={{ fontSize: '0.75rem', color: colors[status] || colors.pending, fontWeight: 600 }}>
      {labels[status] || status}
    </span>
  );
}

function itemStyle(active) {
  return {
    padding: '0.75rem',
    borderRadius: 'var(--radius)',
    background: active ? 'rgba(59,130,246,0.15)' : 'var(--surface)',
    border: `1px solid ${active ? 'var(--primary)' : 'transparent'}`,
    cursor: 'pointer',
    marginBottom: '0.5rem',
    transition: 'all 0.15s'
  };
}

const btnStyle = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-muted)',
  fontSize: '0.75rem',
  cursor: 'pointer',
  padding: '0.15rem 0.35rem'
};
