const express = require('express');
const { get, all } = require('../database');
const { buildGraph, mergeGraphs } = require('../services/graphBuilder');

const router = express.Router();

router.get('/document/:id', async (req, res) => {
  try {
    const docId = req.params.id;
    const cached = await get('SELECT graphData FROM graph_cache WHERE documentId = ?', [docId]);
    if (cached) {
      return res.json(JSON.parse(cached.graphData));
    }

    const entities = await all('SELECT name, type, occurrences FROM entities WHERE documentId = ?', [docId]);
    const relations = await all('SELECT source, target, type, strength, sentence FROM relations WHERE documentId = ?', [docId]);

    const graph = buildGraph(entities, relations, docId);
    res.json(graph);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/global', async (req, res) => {
  try {
    const docs = await all('SELECT id FROM documents WHERE status = ?', ['completed']);
    const docIds = docs.map(d => d.id);
    if (docIds.length === 0) return res.json({ nodes: [], edges: [] });

    const graphs = [];
    for (const docId of docIds) {
      const cached = await get('SELECT graphData FROM graph_cache WHERE documentId = ?', [docId]);
      if (cached) {
        graphs.push(JSON.parse(cached.graphData));
      } else {
        const entities = await all('SELECT name, type, occurrences FROM entities WHERE documentId = ?', [docId]);
        const relations = await all('SELECT source, target, type, strength, sentence FROM relations WHERE documentId = ?', [docId]);
        graphs.push(buildGraph(entities, relations, docId));
      }
    }

    const merged = mergeGraphs(graphs);
    res.json(merged);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
