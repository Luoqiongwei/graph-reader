require('dotenv').config();
const axios = require('axios');

const KIMI_API_KEY = (process.env.KIMI_API_KEY || '').trim();
const KIMI_API_URL = (process.env.KIMI_API_URL || 'https://api.moonshot.cn/v1/chat/completions').trim();

// 校验 URL 格式，避免 .env 里有多余空格/换行导致 axios 报 "Invalid URL"
try {
  new URL(KIMI_API_URL);
} catch {
  throw new Error(`KIMI_API_URL 格式无效: "${KIMI_API_URL}"，请检查 backend/.env`);
}

const SYSTEM_PROMPT = `你是一位专业的学术文档分析助手。请从用户提供的文档文本中提取结构化知识，并以严格的 JSON 格式返回。

要求：
1. 提取 5-15 个核心实体（概念、方法、算法、人名、工具、理论等），每个实体包含 name（实体名称）、type（实体类型，如 concept/algorithm/person/theory/tool）、occurrences（该实体在文中出现的次数或重要程度，1-10 的整数）
2. 提取 5-20 个实体间关系，每个关系包含 source（源实体）、target（目标实体）、type（关系类型，如 依赖/属于/对比/应用/扩展）、sentence（支撑该关系的原文摘录，不超过50字）
3. 生成一段 200 字以内的文档摘要 summary
4. 提取 3-8 个关键词 keywords

注意：
- 只返回 JSON，不要返回任何其他解释文字
- JSON 格式必须合法
- 实体名称使用原文中出现的术语，不要翻译
- 如果文本内容不足或无法理解，返回空的 entities 和 relations

返回格式示例：
{
  "summary": "本文提出了一种...",
  "keywords": ["关键词1", "关键词2"],
  "entities": [
    {"name": "闭包", "type": "concept", "occurrences": 5},
    {"name": "JavaScript", "type": "tool", "occurrences": 8}
  ],
  "relations": [
    {"source": "闭包", "target": "作用域链", "type": "依赖", "sentence": "闭包的实现依赖于作用域链的保持"}
  ]
}`;

function truncateText(text, maxChars = 12000) {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '\n...[文本已截断]';
}

async function extractKnowledge(text, retries = 2) {
  if (!KIMI_API_KEY || KIMI_API_KEY === 'your_kimi_api_key_here') {
    throw new Error('KIMI_API_KEY not configured');
  }

  const truncated = truncateText(text);

  // 再次校验 URL，防止运行时 .env 被意外修改
  try {
    new URL(KIMI_API_URL);
  } catch {
    throw new Error(`KIMI_API_URL 格式无效: "${KIMI_API_URL}"`);
  }

  const payload = {
    model: 'moonshot-v1-8k',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `请分析以下文档内容：\n\n${truncated}` }
    ],
    temperature: 0.3,
    response_format: { type: 'json_object' }
  };

  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await axios.post(KIMI_API_URL, payload, {
        headers: {
          'Authorization': `Bearer ${KIMI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000
      });

      const content = res.data.choices[0].message.content;
      const parsed = JSON.parse(content);
      return {
        summary: parsed.summary || '',
        keywords: parsed.keywords || [],
        entities: parsed.entities || [],
        relations: parsed.relations || []
      };
    } catch (err) {
      lastError = err;
      if (err.response && err.response.status === 401) {
        throw new Error('Kimi API Key 无效或未配置（HTTP 401），请检查 backend/.env 中的 KIMI_API_KEY');
      }
      if (i < retries) {
        await new Promise(r => setTimeout(r, 2000 * (i + 1)));
      }
    }
  }

  throw lastError;
}

module.exports = { extractKnowledge };
