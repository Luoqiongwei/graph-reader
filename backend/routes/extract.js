const express = require('express');
const { run, get } = require('../database');
const { extractKnowledge } = require('../services/llmService');
const { buildGraph } = require('../services/graphBuilder');

const router = express.Router();

router.post('/:id', async (req, res) => {
  try {
    const docId = req.params.id;
    const doc = await get('SELECT * FROM documents WHERE id = ?', [docId]);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (!doc.textContent) return res.status(400).json({ error: 'Document has no text content' });

    await run('UPDATE documents SET status = ? WHERE id = ?', ['extracting', docId]);

    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Transfer-Encoding': 'chunked'
    });
    res.write(JSON.stringify({ stage: 'llm', message: 'Calling LLM for extraction...' }) + '\n');

    let extraction;
    try {
      extraction = await extractKnowledge(doc.textContent);
    } catch (llmErr) {
      await run('UPDATE documents SET status = ? WHERE id = ?', ['error', docId]);
      res.write(JSON.stringify({ error: llmErr.message }) + '\n');
      return res.end();
    }

    res.write(JSON.stringify({ stage: 'db', message: 'Saving entities and relations...' }) + '\n');

    await run('DELETE FROM entities WHERE documentId = ?', [docId]);
    await run('DELETE FROM relations WHERE documentId = ?', [docId]);

    for (const entity of extraction.entities) {
      await run(
        'INSERT INTO entities (documentId, name, type, occurrences) VALUES (?, ?, ?, ?)',
        [docId, entity.name, entity.type, entity.occurrences || 1]
      );
    }
    for (const relation of extraction.relations) {
      await run(
        'INSERT INTO relations (documentId, source, target, type, sentence) VALUES (?, ?, ?, ?, ?)',
        [docId, relation.source, relation.target, relation.type, relation.sentence || '']
      );
    }

    await run(
      'UPDATE documents SET summary = ?, keywords = ?, status = ? WHERE id = ?',
      [extraction.summary, JSON.stringify(extraction.keywords || []), 'completed', docId]
    );

    res.write(JSON.stringify({ stage: 'graph', message: 'Building graph...' }) + '\n');

    const graph = buildGraph(extraction.entities, extraction.relations, docId);
    const graphJson = JSON.stringify(graph);

    await run(
      `INSERT INTO graph_cache (documentId, graphData, updatedAt) VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(documentId) DO UPDATE SET graphData = excluded.graphData, updatedAt = CURRENT_TIMESTAMP`,
      [docId, graphJson]
    );

    res.write(JSON.stringify({
      stage: 'done',
      success: true,
      summary: extraction.summary,
      keywords: extraction.keywords,
      entityCount: extraction.entities.length,
      relationCount: extraction.relations.length
    }) + '\n');
    res.end();

  } catch (err) {
    console.error('Extract error:', err);
    if (!res.writableEnded) {
      res.write(JSON.stringify({ error: err.message }) + '\n');
      res.end();
    }
  }
});

module.exports = router;
