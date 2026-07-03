import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import fcose from 'cytoscape-fcose';

cytoscape.use(fcose);

const nodeColors = {
  concept: '#3b82f6',
  algorithm: '#8b5cf6',
  person: '#f59e0b',
  theory: '#10b981',
  tool: '#ec4899',
  default: '#64748b'
};

export default function GraphViewer({ graphData, onNodeSelect, viewMode }) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const [layout, setLayout] = useState('fcose');

  useEffect(() => {
    if (!containerRef.current || !graphData) return;

    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...graphData.nodes,
        ...graphData.edges
      ],
      style: [
        {
          selector: 'node',
          style: {
            'background-color': ele => nodeColors[ele.data('type')] || nodeColors.default,
            'label': 'data(label)',
            'color': '#f1f5f9',
            'font-size': '12px',
            'text-valign': 'center',
            'text-halign': 'center',
            'width': ele => Math.max(20, Math.min(60, (ele.data('weight') || 1) * 8)),
            'height': ele => Math.max(20, Math.min(60, (ele.data('weight') || 1) * 8)),
            'border-width': 2,
            'border-color': '#1e293b',
            'text-outline-color': '#0f172a',
            'text-outline-width': 2
          }
        },
        {
          selector: 'edge',
          style: {
            'width': ele => Math.max(1, Math.min(4, ele.data('strength') || 1)),
            'line-color': '#475569',
            'target-arrow-color': '#475569',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'label': 'data(label)',
            'font-size': '10px',
            'color': '#94a3b8',
            'text-rotation': 'autorotate',
            'text-margin-y': -8,
            'text-outline-color': '#0f172a',
            'text-outline-width': 2
          }
        },
        {
          selector: ':selected',
          style: {
            'border-color': '#f59e0b',
            'border-width': 3,
            'line-color': '#f59e0b',
            'target-arrow-color': '#f59e0b'
          }
        }
      ],
      layout: {
        name: 'fcose',
        animate: true,
        animationDuration: 500,
        fit: true,
        padding: 30,
        nodeRepulsion: 4000,
        idealEdgeLength: 100,
        edgeElasticity: 0.45,
        nestingFactor: 0.1,
        gravity: 0.25,
        numIter: 2500,
        tile: true,
        tilingPaddingVertical: 10,
        tilingPaddingHorizontal: 10
      }
    });

    cyRef.current = cy;

    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      onNodeSelect({
        id: node.id(),
        label: node.data('label'),
        type: node.data('type'),
        weight: node.data('weight'),
        connectedEdges: node.connectedEdges().map(e => ({
          id: e.id(),
          source: e.source().data('label'),
          target: e.target().data('label'),
          label: e.data('label'),
          sentence: e.data('sentence')
        }))
      });
      node.select();
    });

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        onNodeSelect(null);
        cy.elements().unselect();
      }
    });

    return () => { cy.destroy(); };
  }, [graphData, onNodeSelect]);

  const runLayout = () => {
    if (!cyRef.current) return;
    cyRef.current.layout({
      name: layout,
      animate: true,
      animationDuration: 500,
      fit: true,
      padding: 30,
      nodeRepulsion: 4000,
      idealEdgeLength: 100,
      edgeElasticity: 0.45,
      gravity: 0.25,
      numIter: 2500,
      tile: true,
      tilingPaddingVertical: 10,
      tilingPaddingHorizontal: 10
    }).run();
  };

  const fitGraph = () => {
    if (cyRef.current) cyRef.current.fit();
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div style={toolbarStyle}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          {viewMode === 'global' ? '全局知识图谱' : '文档知识图谱'}
        </span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button style={toolBtn} onClick={runLayout}>重新布局</button>
          <button style={toolBtn} onClick={fitGraph}>适应窗口</button>
        </div>
      </div>
      <div ref={containerRef} className="graph-container" />
    </div>
  );
}

const toolbarStyle = {
  position: 'absolute',
  top: '1rem',
  left: '1rem',
  right: '1rem',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  zIndex: 10,
  pointerEvents: 'none'
};

const toolBtn = {
  pointerEvents: 'all',
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  color: 'var(--text)',
  padding: '0.35rem 0.75rem',
  borderRadius: 'var(--radius)',
  fontSize: '0.8rem',
  cursor: 'pointer'
};
