// Extracts Japanese strings across docs/ and sidebars.generated.json into i18n/en/,
// and applies translations into i18n/en/docusaurus-plugin-content-docs/current/ + labels.en.generated.json.
// usage:
//   node tools/i18n-sync.mjs extract
//   node tools/i18n-sync.mjs apply
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const docsDir = path.join(root, 'docs');
const i18nEnDir = path.join(root, 'i18n', 'en');
const currentDocsDir = path.join(i18nEnDir, 'docusaurus-plugin-content-docs', 'current');
const currentJsonPath = path.join(i18nEnDir, 'docusaurus-plugin-content-docs', 'current.json');
const glossaryPath = path.join(i18nEnDir, 'glossary.tsv');
const translationsPath = path.join(i18nEnDir, 'translations.json');
const pendingPath = path.join(i18nEnDir, 'pending.json');
const labelsEnPath = path.join(root, 'src', 'data', 'labels.en.generated.json');
const sidebarsPath = path.join(root, 'sidebars.generated.json');
const noticesPath = path.join(root, 'src', 'data', 'notices.generated.json');
const contextPath = path.join(i18nEnDir, 'context.json');

const HAS_JA = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\u3005\uFF01-\uFF5E]/;
const TR_ATTRS = new Set(['alt', 'title', 'description', 'placeholder', 'aria-label']);

function trimPreserve(s) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  return { lead: m[1], core: m[2], trail: m[3] };
}

function formatJsxText(s) {
  const str = String(s);
  return /[{}`<>*_~\[\]]/.test(str) ? `{${JSON.stringify(str)}}` : str;
}

function walkFiles(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(p, out);
    else if (e.name.endsWith('.mdx')) out.push(p);
  }
  return out.sort();
}

function scanBalancedBraces(src, start) {
  let i = start + 1;
  let depth = 1;
  while (i < src.length && depth > 0) {
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
    } else if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
    } else if (ch === '{') {
      depth++;
      i++;
    } else if (ch === '}') {
      depth--;
      i++;
    } else {
      i++;
    }
  }
  return i;
}

function processTag(tagSrc, onText, tr) {
  if (tagSrc.startsWith('</') || tagSrc.startsWith('<!--')) return tagSrc;
  let out = '';
  let i = 0;
  while (i < tagSrc.length && !/[\s/>]/.test(tagSrc[i])) out += tagSrc[i++];
  while (i < tagSrc.length) {
    const ch = tagSrc[i];
    if (/[\s/>]/.test(ch)) { out += ch; i++; continue; }
    if (ch === '{') {
      const end = scanBalancedBraces(tagSrc, i);
      out += tagSrc.slice(i, end);
      i = end;
      continue;
    }
    const nameStart = i;
    while (i < tagSrc.length && !/[\s=/>]/.test(tagSrc[i])) i++;
    const attrName = tagSrc.slice(nameStart, i);
    while (i < tagSrc.length && /\s/.test(tagSrc[i])) out += tagSrc[i++];
    if (tagSrc[i] !== '=') { out += attrName; continue; }
    i++;
    while (i < tagSrc.length && /\s/.test(tagSrc[i])) i++;
    const vch = tagSrc[i];
    if (vch === '"' || vch === "'") {
      const q = vch;
      let j = i + 1;
      while (j < tagSrc.length) {
        if (tagSrc[j] === '\\') { j += 2; continue; }
        if (tagSrc[j] === q) break;
        j++;
      }
      const rawInner = tagSrc.slice(i + 1, j);
      let unescaped = rawInner;
      if (q === '"') { try { unescaped = JSON.parse('"' + rawInner.replace(/\r?\n/g, '\\n') + '"'); } catch {} }
      else unescaped = rawInner.replace(/\\'/g, "'").replace(/\\\\/g, '\\');

      if (TR_ATTRS.has(attrName.toLowerCase()) && HAS_JA.test(unescaped)) {
        const { lead, core, trail } = trimPreserve(unescaped);
        if (onText) onText(core);
        out += tr ? `${attrName}={${JSON.stringify(lead + tr(core) + trail)}}` : `${attrName}=${q}${rawInner}${q}`;
      } else {
        out += `${attrName}=${q}${rawInner}${q}`;
      }
      i = j + 1;
    } else if (vch === '{') {
      const end = scanBalancedBraces(tagSrc, i);
      const expr = tagSrc.slice(i, end);
      const mStr = /^\{\s*"((?:[^"\\]|\\.)*)"\s*\}$/.exec(expr);
      if (TR_ATTRS.has(attrName.toLowerCase()) && mStr) {
        let val = mStr[1];
        try { val = JSON.parse('"' + mStr[1] + '"'); } catch {}
        if (HAS_JA.test(val)) {
          const { lead, core, trail } = trimPreserve(val);
          if (onText) onText(core);
          out += `${attrName}=${tr ? `{${JSON.stringify(lead + tr(core) + trail)}}` : expr}`;
          i = end;
          continue;
        }
      }
      out += `${attrName}=${expr}`;
      i = end;
    } else {
      const valStart = i;
      while (i < tagSrc.length && !/[\s/>]/.test(tagSrc[i])) i++;
      out += `${attrName}=${tagSrc.slice(valStart, i)}`;
    }
  }
  return out;
}

function scanTagEnd(src, start) {
  if (src.startsWith('<!--', start)) {
    const end = src.indexOf('-->', start + 4);
    return end === -1 ? src.length : end + 3;
  }
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
    } else if (ch === '{') i = scanBalancedBraces(src, i);
    else if (ch === '>') return i + 1;
    else i++;
  }
  return src.length;
}

function processMdx(src, onText, tr) {
  let fm = '';
  let body = src;
  const fmMatch = /^(---\r?\n[\s\S]*?\r?\n---\r?\n)([\s\S]*)$/.exec(src);
  if (fmMatch) {
    fm = fmMatch[1];
    body = fmMatch[2];
    fm = fm.replace(/^title:\s*"((?:[^"\\]|\\.)*)"/m, (full, raw) => {
      let val = raw;
      try { val = JSON.parse('"' + raw + '"'); } catch {}
      if (!HAS_JA.test(val)) return full;
      const { lead, core, trail } = trimPreserve(val);
      if (onText) onText(core);
      return tr ? `title: ${JSON.stringify(lead + tr(core) + trail)}` : full;
    });
  }

  let out = '';
  let i = 0;
  let textStart = 0;
  const flushText = (end) => {
    if (end <= textStart) return;
    const raw = body.slice(textStart, end);
    if (HAS_JA.test(raw)) {
      const { lead, core, trail } = trimPreserve(raw);
      if (onText) onText(core);
      out += tr ? lead + formatJsxText(tr(core)) + trail : raw;
    } else {
      out += raw;
    }
  };

  while (i < body.length) {
    const ch = body[i];
    if (ch === '<') {
      flushText(i);
      const tagEnd = scanTagEnd(body, i);
      out += processTag(body.slice(i, tagEnd), onText, tr);
      i = tagEnd;
      textStart = i;
    } else if (ch === '{') {
      flushText(i);
      const end = scanBalancedBraces(body, i);
      const expr = body.slice(i, end);
      if (!/^\{\s*\/\*/.test(expr)) {
        const mStr = /^\{\s*"((?:[^"\\]|\\.)*)"\s*\}$/.exec(expr);
        if (mStr) {
          let val = mStr[1];
          try { val = JSON.parse('"' + mStr[1] + '"'); } catch {}
          if (HAS_JA.test(val)) {
            const { lead, core, trail } = trimPreserve(val);
            if (onText) onText(core);
            out += tr ? `{${JSON.stringify(lead + tr(core) + trail)}}` : expr;
            i = end;
            textStart = i;
            continue;
          }
        }
      }
      out += expr;
      i = end;
      textStart = i;
    } else {
      i++;
    }
  }
  flushText(body.length);
  if (tr) {
    // Point cross-repo links inside translated docs to their /en/ locale cleanly
    out = out.replace(
      /href="(https:\/\/ddon-research\.github\.io\/ddon-(?:members|manual|shop|starting|news|netcafe)\/)(?!en\/|info\/special\/)([^"]*)"/g,
      'href="$1en/$2"'
    );
  }
  return fm + out;
}

function loadGlossary() {
  const map = new Map();
  if (!fs.existsSync(glossaryPath)) return map;
  for (const line of fs.readFileSync(glossaryPath, 'utf8').split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const [ja, en] = line.split('\t');
    if (ja && en) map.set(ja.trim(), en.trim());
  }
  return map;
}

const cmd = process.argv[2] || 'extract';
const existing = fs.existsSync(translationsPath) ? JSON.parse(fs.readFileSync(translationsPath, 'utf8')) : {};
const glossary = loadGlossary();
const mdxFiles = walkFiles(docsDir);

if (cmd === 'extract') {
  const unique = new Set();
  const add = (s) => {
    const clean = String(s || '').trim();
    if (clean && HAS_JA.test(clean)) unique.add(clean);
  };
  const sidebars = JSON.parse(fs.readFileSync(sidebarsPath, 'utf8'));
  const walkSb = (x) => {
    if (!x) return;
    if (Array.isArray(x)) x.forEach(walkSb);
    else if (typeof x === 'object') {
      if (typeof x.label === 'string') add(x.label);
      for (const v of Object.values(x)) walkSb(v);
    }
  };
  walkSb(sidebars);
  if (fs.existsSync(noticesPath)) {
    for (const n of JSON.parse(fs.readFileSync(noticesPath, 'utf8'))) if (n.title) add(n.title);
  }
  const ctxMap = {};
  for (const f of mdxFiles) {
    const rel = path.relative(docsDir, f).replace(/\\/g, '/');
    const raw = fs.readFileSync(f, 'utf8');
    processMdx(raw, (s) => {
      add(s);
      const k = String(s || '').trim();
      if (k && !ctxMap[k]) {
        const idx = raw.indexOf(k);
        ctxMap[k] = {
          doc: rel,
          ctx: idx >= 0 ? raw.slice(Math.max(0, idx - 90), Math.min(raw.length, idx + k.length + 90)).replace(/\s+/g, ' ').replace(/<[^>]+>/g, ' ').trim() : '',
        };
      }
    }, null);
  }

  let preSeeded = 0;
  for (const s of unique) {
    if (!existing[s] && glossary.has(s)) { existing[s] = glossary.get(s); preSeeded++; }
  }
  fs.mkdirSync(i18nEnDir, { recursive: true });
  fs.writeFileSync(translationsPath, JSON.stringify(existing, null, 2) + '\n', 'utf8');

  const pending = [...unique].filter((s) => !existing[s]);
  const pendObj = {};
  pending.forEach((s, j) => { pendObj[`s${j}`] = s; });
  fs.writeFileSync(pendingPath, JSON.stringify(pendObj, null, 2) + '\n', 'utf8');
  const pendCtx = {};
  pending.forEach((s, j) => { pendCtx[`s${j}`] = ctxMap[s] || {}; });
  fs.writeFileSync(contextPath, JSON.stringify(pendCtx, null, 2) + '\n', 'utf8');
  console.log(`extract: ${unique.size} unique strings across ${mdxFiles.length} mdx files`);
  console.log(`extract: already translated=${Object.keys(existing).length} (pre-seeded ${preSeeded}), pending=${pending.length} (${pending.reduce((a, b) => a + b.length, 0)} chars)`);
} else if (cmd === 'apply') {
  const tr = (s) => {
    const clean = String(s || '').trim();
    return existing[clean] || glossary.get(clean) || s;
  };
  if (fs.existsSync(currentDocsDir)) fs.rmSync(currentDocsDir, { recursive: true, force: true });
  for (const f of mdxFiles) {
    const rel = path.relative(docsDir, f).replace(/\\/g, '/');
    const outPath = path.join(currentDocsDir, rel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, processMdx(fs.readFileSync(f, 'utf8'), null, tr), 'utf8');
  }
  const sidebars = JSON.parse(fs.readFileSync(sidebarsPath, 'utf8'));
  const currentJson = {};
  const labelsEn = {};
  const walkSb = (x) => {
    if (!x) return;
    if (Array.isArray(x)) x.forEach(walkSb);
    else if (typeof x === 'object') {
      if (typeof x.label === 'string') {
        const tl = tr(x.label);
        if (x.type === 'category') currentJson[`sidebar.starting.category.${x.label}`] = { message: tl };
        else if (x.type === 'doc') currentJson[`sidebar.starting.doc.${x.label}`] = { message: tl };
        labelsEn[x.label] = tl;
      }
      for (const v of Object.values(x)) walkSb(v);
    }
  };
  walkSb(sidebars);
  if (fs.existsSync(noticesPath)) {
    for (const n of JSON.parse(fs.readFileSync(noticesPath, 'utf8'))) if (n.title) labelsEn[n.title] = tr(n.title);
  }
  fs.mkdirSync(path.dirname(currentJsonPath), { recursive: true });
  fs.writeFileSync(currentJsonPath, JSON.stringify(currentJson, null, 2) + '\n', 'utf8');
  fs.writeFileSync(labelsEnPath, JSON.stringify(labelsEn, null, 2) + '\n', 'utf8');
  console.log(`apply: wrote ${mdxFiles.length} translated mdx files, current.json, and labels.en.generated.json`);
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
