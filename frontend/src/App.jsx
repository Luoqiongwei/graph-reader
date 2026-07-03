import React, { useState, useEffect, useCallback } from 'react';
import { getDocuments, getDocument, getDocumentGraph, getGlobalGraph } from './api';
import UploadZone from './components/UploadZone';
import DocumentList from './components/DocumentList';
import GraphViewer from './components/GraphViewer';
import SummaryPanel from './components/SummaryPanel';

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [selectedDocDetail, setSelectedDocDetail] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [viewMode, setViewMode] = useState('single');
  const [graphData, setGraphData] = useState({ nodes: [], edges: [] });
  const [loadingGraph, setLoadingGraph] = useState(false);

  const loadDocs = useCallback(async () => {
    const docs = await getDocuments();
    setDocuments(docs);
  }, []);

  useEffect(() => { loadDocs(); }, [loadDocs]);

  useEffect(() => {
    if (!selectedDocId || viewMode !== 'single') return;
    setLoadingGraph(true);
    getDocumentGraph(selectedDocId)
      .then(data => setGraphData(data))
      .catch(() => setGraphData({ nodes: [], edges: [] }))
      .finally(() => setLoadingGraph(false));
  }, [selectedDocId, viewMode]);

  useEffect(() => {
    if (viewMode !== 'global') return;
    setLoadingGraph(true);
    getGlobalGraph()
      .then(data => setGraphData(data))
      .catch(() => setGraphData({ nodes: [], edges: [] }))
      .finally(() => setLoadingGraph(false));
  }, [viewMode]);

  const handleSelectDoc = useCallback((idOrDetail) => {
    if (idOrDetail === null) {
      setSelectedDocId(null);
      setSelectedDocDetail(null);
      setSelectedNode(null);
      return;
    }
    if (typeof idOrDetail === 'number' || typeof idOrDetail === 'string') {
      const id = Number(idOrDetail);
      setSelectedDocId(id);
      setSelectedDocDetail(null);
      setSelectedNode(null);
      // 获取完整文档信息（摘要/关键词）
      getDocument(id)
        .then(doc => setSelectedDocDetail(doc))
        .catch(() => {
          const doc = documents.find(d => d.id === id);
          if (doc) setSelectedDocDetail(doc);
        });
    } else {
      // 来自 DocumentList 的详细回调（extract 过程中）
      const detail = idOrDetail;
      setSelectedDocDetail(prev => ({ ...prev, ...detail }));
      if (detail.id) setSelectedDocId(detail.id);
      if (detail.status === 'completed') {
        loadDocs();
        getDocument(detail.id).then(setSelectedDocDetail).catch(() => {});
      }
    }
  }, [documents, loadDocs]);

  const selectedDocForPanel = selectedDocDetail || (selectedDocId ? documents.find(d => d.id === selectedDocId) : null);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden' }}>
      {/* 左侧栏 */}
      <div style={{ width: '280px', minWidth: '280px', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface)' }}>
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem' }}>GraphReader</h1>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>智能文档知识图谱</div>
        </div>
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)' }}>
          <UploadZone onUploaded={loadDocs} />
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '0.75rem 0' }}>
          <DocumentList
            docs={documents}
            selectedId={selectedDocId}
            onSelect={handleSelectDoc}
            onChange={loadDocs}
          />
        </div>
        <div style={{ padding: '0.75rem', borderTop: '1px solid var(--border)', fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
          {documents.length} 篇文档
        </div>
      </div>

      {/* 中间栏 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
          <button
            style={tabStyle(viewMode === 'single')}
            onClick={() => { setViewMode('single'); setSelectedNode(null); }}
          >
            单文档视图
          </button>
          <button
            style={tabStyle(viewMode === 'global')}
            onClick={() => { setViewMode('global'); setSelectedNode(null); setSelectedDocId(null); setSelectedDocDetail(null); }}
          >
            全局知识图谱
          </button>
          {loadingGraph && <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)' }}>加载中...</span>}
        </div>
        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          <GraphViewer
            graphData={graphData}
            onNodeSelect={setSelectedNode}
            viewMode={viewMode}
          />
        </div>
      </div>

      {/* 右侧栏 */}
      <div style={{ width: '320px', minWidth: '320px', borderLeft: '1px solid var(--border)', overflow: 'auto', background: 'var(--surface)' }}>
        <SummaryPanel
          selectedDoc={selectedDocForPanel}
          selectedNode={selectedNode}
          graphData={graphData}
        />
      </div>
    </div>
  );
}

function tabStyle(active) {
  return {
    background: active ? 'var(--primary)' : 'transparent',
    color: active ? '#fff' : 'var(--text-muted)',
    border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
    padding: '0.4rem 0.9rem',
    borderRadius: 'var(--radius)',
    fontSize: '0.85rem',
    cursor: 'pointer',
    fontWeight: 500,
    transition: 'all 0.15s'
  };
}
