const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { run, get, all } = require('../database');
const { parseDocument } = require('../services/documentParser');

const router = express.Router();

function decodeFilename(originalname) {
  // multer 默认按 latin1 解码原始文件名，中文会乱码，这里转回 utf-8
  try {
    return Buffer.from(originalname, 'latin1').toString('utf8');
  } catch {
    return originalname;
  }
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.pptx'];
    const originalname = decodeFilename(file.originalname);
    const ext = path.extname(originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF and PPTX files are allowed'));
  }
});

router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const { filename, size, mimetype } = req.file;
    const originalname = decodeFilename(req.file.originalname);
    const filePath = path.join(__dirname, '../uploads', filename);
    const type = path.extname(originalname).toLowerCase().replace('.', '');

    const parsed = await parseDocument(filePath, mimetype);

    const result = await run(
      `INSERT INTO documents (filename, originalName, type, size, textContent, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [filename, originalname, type, size, parsed.text, 'parsed']
    );

    res.json({
      id: result.lastID,
      originalName: originalname,
      type,
      size,
      pages: parsed.pages,
      status: 'parsed',
      textPreview: parsed.text.slice(0, 500)
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const docs = await all('SELECT id, originalName, type, size, status, keywords, summary, createdAt FROM documents ORDER BY createdAt DESC');
    res.json(docs.map(d => ({
      ...d,
      keywords: safeJsonParse(d.keywords, [])
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await get('SELECT * FROM documents WHERE id = ?', [req.params.id]);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    res.json({
      ...doc,
      keywords: safeJsonParse(doc.keywords, [])
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const doc = await get('SELECT filename FROM documents WHERE id = ?', [req.params.id]);
    if (doc && doc.filename) {
      const filePath = path.join(__dirname, '../uploads', doc.filename);
      try { fs.unlinkSync(filePath); } catch (e) { /* ignore missing file */ }
    }
    await run('DELETE FROM documents WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function safeJsonParse(str, fallback) {
  if (!str) return fallback;
  try { return JSON.parse(str); } catch { return fallback; }
}

module.exports = router;
