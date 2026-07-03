function buildGraph(entities, relations, documentId) {
  const nodes = [];
  const edges = [];
  const nodeMap = new Map();

  entities.forEach((entity, index) => {
    const id = `n_${documentId}_${index}`;
    nodeMap.set(entity.name, id);
    nodes.push({
      data: {
        id,
        label: entity.name,
        type: entity.type || 'concept',
        weight: entity.occurrences || 1,
        documentId
      }
    });
  });

  relations.forEach((rel, index) => {
    const sourceId = nodeMap.get(rel.source);
    const targetId = nodeMap.get(rel.target);
    if (sourceId && targetId) {
      edges.push({
        data: {
          id: `e_${documentId}_${index}`,
          source: sourceId,
          target: targetId,
          sourceLabel: rel.source,
          targetLabel: rel.target,
          label: rel.type || '关联',
          strength: rel.strength || 1.0,
          sentence: rel.sentence || '',
          documentId
        }
      });
    }
  });

  return { nodes, edges };
}

function mergeGraphs(graphDataArray) {
  const globalNodeMap = new Map();
  const globalEdgeMap = new Map();
  const nodes = [];
  const edges = [];
  let nodeCounter = 0;
  let edgeCounter = 0;

  graphDataArray.forEach(({ nodes: nList, edges: eList }) => {
    nList.forEach(node => {
      const name = node.data.label;
      if (!globalNodeMap.has(name)) {
        const id = `g_${nodeCounter++}`;
        globalNodeMap.set(name, id);
        nodes.push({
          data: {
            id,
            label: name,
            type: node.data.type,
            weight: node.data.weight,
            documents: [node.data.documentId]
          }
        });
      } else {
        const existingId = globalNodeMap.get(name);
        const existing = nodes.find(n => n.data.id === existingId);
        if (existing) {
          existing.data.weight += node.data.weight;
          if (!existing.data.documents.includes(node.data.documentId)) {
            existing.data.documents.push(node.data.documentId);
          }
        }
      }
    });

    eList.forEach(edge => {
      const sourceName = edge.data.sourceLabel;
      const targetName = edge.data.targetLabel;
      const key = `${sourceName}||${targetName}||${edge.data.label}`;
      
      if (!globalEdgeMap.has(key)) {
        const sourceId = globalNodeMap.get(sourceName);
        const targetId = globalNodeMap.get(targetName);
        if (sourceId && targetId) {
          const id = `ge_${edgeCounter++}`;
          globalEdgeMap.set(key, id);
          edges.push({
            data: {
              id,
              source: sourceId,
              target: targetId,
              label: edge.data.label,
              strength: edge.data.strength || 1,
              documents: [edge.data.documentId]
            }
          });
        }
      } else {
        const existingId = globalEdgeMap.get(key);
        const existing = edges.find(e => e.data.id === existingId);
        if (existing && !existing.data.documents.includes(edge.data.documentId)) {
          existing.data.documents.push(edge.data.documentId);
          existing.data.strength += 1;
        }
      }
    });
  });

  return { nodes, edges };
}

module.exports = { buildGraph, mergeGraphs };
