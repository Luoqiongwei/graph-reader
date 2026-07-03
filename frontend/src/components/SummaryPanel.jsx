import React from 'react';

export default function SummaryPanel({ selectedDoc, selectedNode, graphData }) {
  const nodeLabelMap = React.useMemo(() => {
    const map = new Map();
    (graphData?.nodes || []).forEach(n => map.set(n.data.id, n.data.label));
    return map;
  }, [graphData]);

  if (selectedNode) {
    return (
      <div style={{ padding: '1rem' }}>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
          节点详情
        </h3>
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            {selectedNode.label}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            类型：{selectedNode.type || '未知'}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            关联关系（{selectedNode.connectedEdges?.length || 0}）
          </div>
          {(selectedNode.connectedEdges || []).map(edge => (
            <div key={edge.id} style={relationItemStyle}>
              <div style={{ fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                <span style={{ color: 'var(--primary)' }}>{edge.source}</span>
                <span style={{ margin: '0 0.35rem', color: 'var(--text-muted)' }}>→</span>
                <span style={{ color: 'var(--accent)' }}>{edge.label}</span>
                <span style={{ margin: '0 0.35rem', color: 'var(--text-muted)' }}>→</span>
                <span style={{ color: 'var(--primary)' }}>{edge.target}</span>
              </div>
              {edge.sentence && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  “{edge.sentence}”
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (selectedDoc) {
    return (
      <div style={{ padding: '1rem' }}>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
          文档摘要
        </h3>
        <div style={{ fontSize: '0.85rem', lineHeight: 1.6, color: 'var(--text)', marginBottom: '1.5rem' }}>
          {selectedDoc.summary || '尚未生成摘要，请点击“分析”按钮'}
        </div>
        {selectedDoc.keywords && selectedDoc.keywords.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>关键词</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {selectedDoc.keywords.map(k => (
                <span key={k} style={tagStyle}>{k}</span>
              ))}
            </div>
          </div>
        )}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            实体（{graphData?.nodes?.length || 0}）
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {(graphData?.nodes || []).map(n => (
              <span key={n.data.id} style={{ ...tagStyle, background: 'var(--surface-light)' }}>
                {n.data.label}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            关系（{graphData?.edges?.length || 0}）
          </div>
          <div style={{ maxHeight: '200px', overflow: 'auto' }}>
            {(graphData?.edges || []).slice(0, 20).map(e => {
              const sourceLabel = nodeLabelMap.get(e.data.source) || e.data.source;
              const targetLabel = nodeLabelMap.get(e.data.target) || e.data.target;
              return (
                <div key={e.data.id} style={miniRelationStyle}>
                  {sourceLabel} → <strong>{e.data.label}</strong> → {targetLabel}
                </div>
              );
            })}
            {(graphData?.edges?.length || 0) > 20 && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.5rem' }}>
                还有 {(graphData.edges.length - 20)} 条关系...
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: '3rem' }}>
      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔍</div>
      <div>选择文档或点击图谱节点查看详情</div>
    </div>
  );
}

const tagStyle = {
  display: 'inline-block',
  padding: '0.2rem 0.5rem',
  borderRadius: '4px',
  background: 'rgba(59,130,246,0.15)',
  color: 'var(--primary)',
  fontSize: '0.75rem',
  fontWeight: 500
};

const relationItemStyle = {
  padding: '0.6rem',
  background: 'var(--surface)',
  borderRadius: 'var(--radius)',
  marginBottom: '0.5rem'
};

const miniRelationStyle = {
  fontSize: '0.75rem',
  color: 'var(--text-muted)',
  padding: '0.25rem 0',
  borderBottom: '1px solid var(--border)'
};
