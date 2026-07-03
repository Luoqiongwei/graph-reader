const fs = require('fs');
const pdf = require('pdf-parse');
const JSZip = require('jszip');
const xml2js = require('xml2js');

async function parsePDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const parsed = await pdf(dataBuffer);
  return {
    text: parsed.text,
    pages: parsed.numpages,
    info: parsed.info
  };
}

async function parsePPTX(filePath) {
  const data = fs.readFileSync(filePath);
  const zip = await JSZip.loadAsync(data);
  
  const slideFiles = Object.keys(zip.files).filter(name => 
    name.startsWith('ppt/slides/slide') && name.endsWith('.xml')
  );
  
  let fullText = '';
  
  for (const slideFile of slideFiles.sort()) {
    const content = await zip.files[slideFile].async('text');
    const parsed = await xml2js.parseStringPromise(content);
    const slideText = extractTextFromSlide(parsed);
    fullText += slideText + '\n';
  }
  
  return {
    text: fullText,
    pages: slideFiles.length,
    info: {}
  };
}

function extractTextFromSlide(slideObj) {
  let text = '';
  function traverse(obj) {
    if (typeof obj === 'object' && obj !== null) {
      for (const key of Object.keys(obj)) {
        if (key === 'a:t') {
          // xml2js 可能将文本解析为字符串或字符串数组
          const parts = Array.isArray(obj[key]) ? obj[key] : [obj[key]];
          text += parts.filter(p => typeof p === 'string').join('') + ' ';
        } else if (Array.isArray(obj[key])) {
          obj[key].forEach(traverse);
        } else {
          traverse(obj[key]);
        }
      }
    }
  }
  traverse(slideObj);
  return text.trim();
}

async function parseDocument(filePath, mimeType) {
  if (mimeType === 'application/pdf' || filePath.endsWith('.pdf')) {
    return parsePDF(filePath);
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
    filePath.endsWith('.pptx')
  ) {
    return parsePPTX(filePath);
  }
  throw new Error('Unsupported file type');
}

module.exports = { parseDocument, parsePDF, parsePPTX };
