# GraphReader — 智能文档知识图谱

> 面向教学与科研的轻量级文档智能助手。支持上传 PDF / PPTX 文件，自动提取文本、调用大模型生成摘要与知识图谱，并以交互式力导向图可视化呈现文档核心概念及其关联。

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React + Vite + Cytoscape.js (fcose 布局) |
| 后端 | Node.js + Express + SQLite (sqlite3) |
| 文档解析 | pdf-parse + jszip/xml2js (PPTX 手动解析) |
| 大模型 | Kimi API (Moonshot AI, `moonshot-v1-8k`) |
| 数据库 | SQLite (零配置，单文件存储) |

---

## 项目结构

```
graph-reader/
├── backend/
│   ├── server.js              # Express 入口
│   ├── database.js            # SQLite 初始化与表结构
│   ├── routes/
│   │   ├── documents.js       # 文件上传、列表、删除
│   │   ├── extract.js         # 触发 LLM 提取与图谱构建
│   │   └── graph.js           # 单文档 / 全局图谱查询
│   ├── services/
│   │   ├── documentParser.js  # PDF / PPTX 文本提取
│   │   ├── llmService.js      # Kimi API 调用封装
│   │   └── graphBuilder.js    # 图结构构建与多图融合
│   └── uploads/               # 上传文件存储目录
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # 三栏主布局
│   │   ├── api.js             # 后端 API 封装
│   │   └── components/
│   │       ├── UploadZone.jsx    # 拖拽上传
│   │       ├── DocumentList.jsx  # 文档列表与操作
│   │       ├── GraphViewer.jsx   # Cytoscape 图谱渲染
│   │       └── SummaryPanel.jsx  # 摘要与节点详情
│   └── vite.config.js         # 代理配置（/api → localhost:3000）
└── README.md
```

---

## 快速开始

### 1. 环境准备

- **Node.js** >= 18
- **Kimi API Key**（从 [Moonshot AI 开放平台](https://platform.moonshot.cn/) 免费获取）

### 2. 配置后端

```bash
cd graph-reader/backend
npm install
```

创建环境变量文件：

```bash
# Linux / macOS
export PORT=3000
export KIMI_API_KEY=你的_Kimi_API_Key
export KIMI_API_URL=https://api.moonshot.cn/v1/chat/completions

# Windows PowerShell
$env:PORT=3000
$env:KIMI_API_KEY="你的_Kimi_API_Key"
$env:KIMI_API_URL="https://api.moonshot.cn/v1/chat/completions"
```

启动后端：

```bash
npm start
# 或开发模式
npm run dev
```

服务默认运行在 `http://localhost:3000`。

### 3. 配置前端

```bash
cd graph-reader/frontend
npm install
```

启动前端：

```bash
npm run dev
```

服务默认运行在 `http://localhost:5173`，并通过 Vite 代理将 `/api` 请求转发到后端。

### 4. 使用

浏览器访问 `http://localhost:5173`，你将看到三栏界面：

- **左栏**：上传区 + 文档列表。点击「分析」触发大模型提取。
- **中栏**：知识图谱画布。支持节点拖拽、缩放、点击节点查看详情。
- **右栏**：显示文档摘要、关键词、实体列表，或选中节点的关联关系。

支持两种视图模式：
- **单文档视图**：选中某文档后，显示该文档的知识图谱。
- **全局知识图谱**：自动融合所有已完成分析的文档，展示跨文档的知识网络。

---

## 部署到线上

本项目采用前后端分离部署：
- **前端**：GitHub Actions 自动构建并部署到 **GitHub Pages**
- **后端**：使用 **Render** 免费托管 Node.js 服务（推荐）

### 1. 部署后端到 Render

1. 在 [Render](https://render.com/) 注册并新建 Web Service
2. 连接 GitHub 仓库，选择本仓库
3. Render 会自动读取根目录 `render.yaml` 进行配置
4. 在 Render 后台添加环境变量：
   - `KIMI_API_KEY`：你的 Kimi API Key
   - `KIMI_API_URL`：`https://api.moonshot.cn/v1/chat/completions`（可选，默认值已正确）
5. 部署完成后，记下后端地址，例如 `https://graph-reader-backend-xxxx.onrender.com`

> 注意：Render 免费实例会在一段时间不活动后休眠，首次访问可能需要等待 30 秒左右唤醒；SQLite 文件在每次部署/休眠后可能会重置，适合课程演示使用。

### 2. 部署前端到 GitHub Pages

1. 将代码推送到 GitHub 仓库
2. 进入仓库 **Settings -> Pages**：
   - Source 选择 **GitHub Actions**
3. 进入 **Settings -> Secrets and variables -> Actions -> Variables**，点击 **New repository variable**：
   - Name：`VITE_API_BASE_URL`
   - Value：`https://graph-reader-backend-xxxx.onrender.com/api`（换成你的 Render 后端地址，末尾加 `/api`）
4. 工作流 `.github/workflows/deploy-frontend.yml` 会在每次 push 到 `main`/`master` 时自动构建并部署
5. 部署完成后，访问 `https://你的用户名.github.io/仓库名/`

### 3. 本地开发与线上部署的 API 区别

| 环境 | 前端 API 地址 | 说明 |
|------|--------------|------|
| 本地开发 | `/api` | 由 Vite 代理到 `http://localhost:3000` |
| GitHub Pages | `VITE_API_BASE_URL` | 指向 Render 后端，通过 GitHub Actions 变量注入 |

---

## 核心功能说明

### 文档解析
- **PDF**：使用 `pdf-parse` 逐页提取纯文本，保留阅读顺序。
- **PPTX**：使用 `jszip` 解压 Office Open XML，遍历 `ppt/slides/slide*.xml` 提取文本框内容，无需外部依赖或微软 Office。

### 知识提取（LLM 层）
- 系统提示词要求模型返回严格的 JSON，包含：
  - `summary`：200 字以内文档摘要
  - `keywords`：3-8 个关键词
  - `entities`：5-15 个核心实体（含名称与类型）
  - `relations`：5-20 个实体关系（含源、目标、关系类型、原文依据）
- 长文档自动截断至约 12000 字符，以适应 8K 上下文模型。
- 提取失败时自动重试 2 次。

### 知识图谱构建
- **单文档图**：实体为节点，关系为边。节点大小随 `weight`（提及频次）缩放，边粗细随 `strength` 缩放。
- **全局融合图**：跨文档同名实体自动合并，节点大小累积；跨文档同类型关系自动合并，边强度累积。以力导向布局（fcose）呈现。

### 数据库设计
- `documents`：原始文档、解析文本、摘要、关键词、状态
- `entities`：实体名称、类型、出现频次
- `relations`：关系三元组、类型、支撑原文
- `graph_cache`：单文档图结构的 JSON 缓存，避免重复计算

---

## 与课程内容的对应

| 课程主题 | 本项目体现 |
|----------|----------|
| **类型** | 使用 JSDoc 与运行时对象约束定义 `Document`、`Entity`、`Relation` 数据模型；JSON 解析与校验 |
| **函数** | 高阶函数与纯函数链式组合：`extractText → splitChunks → extractKnowledge → buildGraph`；文本处理的 `map/filter/reduce` |
| **对象** | 面向对象设计 `Document` / `Entity` / `Relation`；Cytoscape 元素对象的数据驱动渲染 |
| **模块化** | 后端按 `routes/services` 分层；前端按 `components/api` 拆分；ES6 `import/export` 与 CommonJS 混用 |
| **异步编程** | 大量使用 `Promise` / `async-await`：PDF 解析、IndexedDB（前端预留）、LLM API 调用、流式响应（chunked transfer）；`fetch` ReadableStream 逐行解析 |

---

## 扩展建议

1. **PWA 离线支持**：添加 Service Worker，缓存已分析文档，无网络时仍可浏览图谱。
2. **多文档对比**：在中栏支持左右并排显示两篇文档的图谱，高亮差异节点。
3. **课堂互动模式**：教师端投屏全局图，学生手机扫码上传预习材料，大屏实时融合更新。
4. **本地 LLM 接入**：支持 Ollama / LM Studio 本地模型，实现完全离线运行。
5. **图数据库迁移**：将 SQLite 替换为 Neo4j，支持更复杂的图查询（如最短路径、社区发现）。

---

## 许可证

MIT
