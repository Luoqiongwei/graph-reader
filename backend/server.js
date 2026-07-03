require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { init } = require('./database');
const documentRoutes = require('./routes/documents');
const extractRoutes = require('./routes/extract');
const graphRoutes = require('./routes/graph');

const app = express();
const PORT = process.env.PORT || 3000;

// 确保上传目录存在
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// 初始化数据库
init().then(() => {
  app.use(cors());
  app.use(express.json());
  app.use('/uploads', express.static(uploadsDir));

  app.use('/api/documents', documentRoutes);
  app.use('/api/extract', extractRoutes);
  app.use('/api/graph', graphRoutes);

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 全局错误处理：例如 multer 文件类型错误
  app.use((err, req, res, next) => {
    console.error('Express error:', err);
    if (res.headersSent) return next(err);
    const message = err.message || 'Internal server error';
    const status = err.status || err.statusCode || 500;
    res.status(typeof status === 'number' ? status : 500).json({ error: message });
  });

  app.listen(PORT, () => {
    console.log(`GraphReader backend running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Database init failed:', err);
  process.exit(1);
});
