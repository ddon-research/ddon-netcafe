// Generates docs/, static/img/, src/css/netcafe.generated.css, src/data/*.generated.json,
// sidebars.generated.json, and MISSING.md from archive/ (falling back to recovered/).
// usage: node tools/port.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parse } from 'parse5';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const archRoot = path.join(root, 'archive');
const recRoot = path.join(root, 'recovered');
const docsDir = path.join(root, 'docs');
const staticDir = path.join(root, 'static');
const imgOutDir = path.join(staticDir, 'img');
const cssOutPath = path.join(root, 'src', 'css', 'netcafe.generated.css');
const datesOutPath = path.join(root, 'src', 'data', 'dates.generated.json');
const storesOutPath = path.join(root, 'src', 'data', 'stores.generated.json');
const noticesOutPath = path.join(root, 'src', 'data', 'notices.generated.json');
const sidebarsOutPath = path.join(root, 'sidebars.generated.json');
const missingMdPath = path.join(root, 'MISSING.md');

const membersWebBase = 'https://ddon-research.github.io/ddon-members/';
const newsWebBase = 'https://ddon-research.github.io/ddon-news/';
const manualWebBase = 'https://ddon-research.github.io/ddon-manual/';
const shopWebBase = 'https://ddon-research.github.io/ddon-shop/';
const startingWebBase = 'https://ddon-research.github.io/ddon-starting/';

const readMaybeGzBuf = (p) => {
  const b = fs.readFileSync(p);
  return b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b;
};
const readMaybeGz = (p) => readMaybeGzBuf(p).toString('utf8');

const attr = (n, name) => n?.attrs?.find((a) => a.name.toLowerCase() === name.toLowerCase())?.value;
const hasClass = (n, cls) => (attr(n, 'class') || '').split(/\s+/).includes(cls);

function walkFiles(dir, relDir = '', out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const abs = path.join(dir, e.name);
    const rel = relDir ? `${relDir}/${e.name}` : e.name;
    if (e.isDirectory()) walkFiles(abs, rel, out);
    else out.push(rel);
  }
  return out;
}

function findNode(n, pred) {
  if (!n) return null;
  if (pred(n)) return n;
  for (const c of n.childNodes || []) {
    const found = findNode(c, pred);
    if (found) return found;
  }
  return null;
}

function findAllNodes(n, pred, out = []) {
  if (!n) return out;
  if (pred(n)) out.push(n);
  for (const c of n.childNodes || []) findAllNodes(c, pred, out);
  return out;
}

function innerText(n) {
  if (!n) return '';
  if (n.nodeName === '#text') return n.value || '';
  if (n.nodeName === '#comment') return '';
  return (n.childNodes || []).map(innerText).join('');
}

function parseSources() {
  const map = new Map();
  for (const p of [path.join(archRoot, 'SOURCES.tsv'), path.join(recRoot, 'SOURCES-CC.tsv')]) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/).slice(1)) {
      if (!line.trim()) continue;
      const [archPath, host, ts, url] = line.split('\t');
      if (archPath && !map.has(archPath.replace(/\\/g, '/'))) {
        map.set(archPath.replace(/\\/g, '/'), { host, ts, url });
      }
    }
  }
  return map;
}

function formatCaptured(ts) {
  if (!ts || ts.length < 8) return '';
  return `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
}

// ---------------------------------------------------------------------------
// 1. Recover members.dd-on.jp/info/u/image/* if available locally
// ---------------------------------------------------------------------------
function ensureRecoveredMembersUImages() {
  const scanDirs = [
    'D:\\ddon-members\\static\\img\\info\\u\\image',
    'D:\\ddon-members\\archive\\info\\u\\image',
    'D:\\ddon-members\\recovered\\info\\u\\image',
    'D:\\ddon-web-archive\\site\\members.dd-on.jp\\info\\u\\image',
  ];
  const destDir = path.join(recRoot, 'members_u', 'info', 'u', 'image');
  fs.mkdirSync(destDir, { recursive: true });

  const refs = new Set();
  const scanRoots = [
    archRoot,
    ...(fs.existsSync(path.join(recRoot, 'notice')) ? [path.join(recRoot, 'notice')] : []),
    ...(fs.existsSync(path.join(recRoot, 'usage')) ? [path.join(recRoot, 'usage')] : []),
  ];
  for (const scanRoot of scanRoots) {
    for (const rel of walkFiles(scanRoot)) {
      if (!rel.endsWith('.html')) continue;
      const txt = readMaybeGz(path.join(scanRoot, rel));
      for (const m of txt.matchAll(/https?:\/\/members\.dd-on\.jp\/+info\/u\/image\/([^"'\s)>]+)/gi)) {
        refs.add(m[1]);
      }
    }
  }

  let recoveredCount = 0;
  for (const name of [...refs].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))) {
    const dst = path.join(destDir, name);
    if (fs.existsSync(dst)) {
      recoveredCount++;
      continue;
    }
    for (const d of scanDirs) {
      const src = path.join(d, name);
      if (fs.existsSync(src)) {
        fs.writeFileSync(dst, fs.readFileSync(src));
        recoveredCount++;
        break;
      }
    }
  }
  return { totalReferenced: refs.size, recoveredCount };
}

// ---------------------------------------------------------------------------
// 2. Asset resolution & missing tracking
// ---------------------------------------------------------------------------
const copiedImages = new Set();
const missingAssets = new Map(); // key -> Set(referring sources)

function recordMissing(key, refFrom) {
  const k = key || '(empty)';
  if (!missingAssets.has(k)) missingAssets.set(k, new Set());
  if (refFrom) missingAssets.get(k).add(refFrom);
}

function normalizeCommonCase(p) {
  return p.replace(/(^|\/)Common(?=\/)/gi, '$1common');
}

function resolveAsset(rawPath, fromRel = '') {
  if (!rawPath) return { missing: true, rel: '' };
  let clean = rawPath.trim().split('?')[0].split('#')[0];

  // External members.dd-on.jp/info/u/image/*
  const memMatch = /^https?:\/\/members\.dd-on\.jp\/+info\/u\/image\/(.+)$/i.exec(clean);
  if (memMatch) {
    const rel = `members_u/info/u/image/${memMatch[1]}`;
    const inRec = path.join(recRoot, rel);
    if (fs.existsSync(inRec)) return { abs: inRec, rel, missing: false };
    return { rel, missing: true };
  }

  // Strip netcafe.dd-on.jp host
  clean = clean.replace(/^https?:\/\/netcafe\.dd-on\.jp\//i, '/');
  if (/^https?:\/\//i.test(clean) || clean.startsWith('//')) {
    return { rel: clean, missing: true };
  }

  clean = normalizeCommonCase(clean);

  let rel;
  if (clean.startsWith('/')) {
    rel = new URL(clean, 'https://netcafe.dd-on.jp/').pathname.slice(1);
  } else {
    rel = new URL(clean, `https://netcafe.dd-on.jp/${fromRel}`).pathname.slice(1);
  }
  rel = normalizeCommonCase(rel);
  if (!rel || rel.startsWith('..')) return { missing: true, rel };

  const inArch = path.join(archRoot, rel);
  if (fs.existsSync(inArch)) return { abs: inArch, rel, missing: false };
  const inRec = path.join(recRoot, rel);
  if (fs.existsSync(inRec)) return { abs: inRec, rel, missing: false };
  return { rel, missing: true };
}

function copyAsset(res) {
  if (!res || res.missing || !res.abs) return;
  if (copiedImages.has(res.rel)) return;
  const dst = path.join(imgOutDir, res.rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, readMaybeGzBuf(res.abs));
  copiedImages.add(res.rel);
}

// ---------------------------------------------------------------------------
// 3. CSS rewriting & scoping
// ---------------------------------------------------------------------------
const BODY_CLASSES = new Set(['top', 'privilege', 'shop', 'collaboroom', 'usage', 'notes', 'support', 'notice']);
const BODY_IDS = new Set([
  'index',
  'list',
  'play',
  'whats',
  'find',
  'enter',
  'before',
  'inform',
  'QA',
  'obstacle',
  'inquiry',
  'inquiry_complete',
  'notice',
  'ddon',
]);

function scopeSelector(s, baseScope, sectionClass) {
  const fullScope = sectionClass ? `${baseScope}.${sectionClass}` : baseScope;
  if (s === 'html' || s === 'body' || s === ':root') return fullScope;

  if (/^(?:html|body)(?=[.#:\s\[])/i.test(s)) {
    const rest = s.replace(/^(?:html|body)/i, '');
    if (/^\s/.test(rest)) return `${fullScope}${rest}`;
    if (sectionClass && new RegExp(`\\.${sectionClass}\\b`).test(rest)) return `${baseScope}${rest}`;
    return `${fullScope}${rest}`;
  }

  const clsMatch = /^\.([A-Za-z0-9_-]+)(.*)$/.exec(s);
  if (clsMatch && BODY_CLASSES.has(clsMatch[1]) && (!clsMatch[2] || /^[\s.:#\[]/.test(clsMatch[2]))) {
    const cls = clsMatch[1];
    const rest = clsMatch[2] || '';
    if (sectionClass && cls === sectionClass) return `${baseScope}.${cls}${rest}`;
    return `${baseScope}.${cls}${rest}`;
  }

  const idMatch = /^#([A-Za-z0-9_-]+)(.*)$/.exec(s);
  if (idMatch && BODY_IDS.has(idMatch[1]) && (!idMatch[2] || /^[\s.:#\[]/.test(idMatch[2]))) {
    return `${fullScope}${s}`;
  }

  return `${fullScope} ${s}`;
}

function rewriteAndScopeCss(rawCss, cssRel, baseScope, sectionClass = '') {
  let css = rawCss
    .replace(/^\uFEFF/, '')
    .replace(/@charset\s+"[^"]*";\s*/gi, '')
    .replace(/\bclera\s*:\s*both/gi, 'clear:both')
    .replace(/\brbga\(/gi, 'rgba(');

  css = css.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi, (full, rawUrl) => {
    const u = rawUrl.trim();
    if (!u || u.startsWith('data:')) return full;
    const res = resolveAsset(u, cssRel);
    if (!res.missing) {
      copyAsset(res);
      return `url(/img/${res.rel})`;
    }
    recordMissing(res.rel || u, cssRel);
    return 'none';
  });

  function scopeBlock(input) {
    let out = '';
    let i = 0;
    while (i < input.length) {
      while (i < input.length && /\s/.test(input[i])) out += input[i++];
      if (i >= input.length) break;
      if (input.startsWith('/*', i)) {
        const end = input.indexOf('*/', i + 2);
        const to = end === -1 ? input.length : end + 2;
        out += input.slice(i, to);
        i = to;
        continue;
      }
      if (input[i] === '@') {
        let j = i;
        while (j < input.length && input[j] !== '{' && input[j] !== ';') j++;
        if (input[j] === ';') {
          out += input.slice(i, j + 1);
          i = j + 1;
          continue;
        }
        const atHead = input.slice(i, j).trim();
        let depth = 1;
        let k = j + 1;
        while (k < input.length && depth > 0) {
          if (input[k] === '{') depth++;
          else if (input[k] === '}') depth--;
          k++;
        }
        const inner = input.slice(j + 1, k - 1);
        if (/^@(?:-\w+-)?keyframes\b/i.test(atHead) || /^@font-face\b/i.test(atHead)) {
          out += `${atHead}{${inner}}`;
        } else {
          out += `${atHead}{${scopeBlock(inner)}}`;
        }
        i = k;
        continue;
      }
      const brace = input.indexOf('{', i);
      if (brace === -1) {
        out += input.slice(i);
        break;
      }
      const rawSel = input.slice(i, brace).trim();
      let depth = 1;
      let k = brace + 1;
      while (k < input.length && depth > 0) {
        if (input[k] === '{') depth++;
        else if (input[k] === '}') depth--;
        k++;
      }
      const body = input.slice(brace + 1, k - 1);
      const scopedSel = rawSel
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => scopeSelector(s, baseScope, sectionClass))
        .join(', ');
      out += `${scopedSel}{${body}}`;
      i = k;
    }
    return out;
  }

  return scopeBlock(css);
}

// ---------------------------------------------------------------------------
// 4. Link rewriting
// ---------------------------------------------------------------------------
function mapInternalSlug(cleanPath) {
  let p = cleanPath.replace(/^\/+/, '').replace(/\/+$/, '');
  if (!p || p === 'index.html' || p === 'index.htm') return '/';
  p = p.replace(/\/index\.html?$/i, '').replace(/\.html?$/i, '');
  return `/${p}`;
}

function rewriteMembersPath(p, tail) {
  const cleanP = p || '/';
  if (cleanP.startsWith('/manual')) {
    const sub = cleanP.replace(/^\/manual\/?/, '').replace(/\/index\.html?$/i, '').replace(/\.html?$/i, '');
    return `${manualWebBase}${sub}${tail}`;
  }
  if (cleanP.startsWith('/shop')) {
    const sub = cleanP.replace(/^\/shop\/?/, '').replace(/\/index\.html?$/i, '').replace(/\.html?$/i, '');
    return `${shopWebBase}${sub}${tail}`;
  }
  if (cleanP.startsWith('/lestanianews')) {
    const sub = cleanP.replace(/^\/lestanianews\/?/, '').replace(/\/index\.html?$/i, '').replace(/\.html?$/i, '');
    return `${newsWebBase}${sub}${tail}`;
  }
  let sub = cleanP.replace(/^\//, '');
  if (!sub.startsWith('info/special/')) {
    sub = sub.replace(/\/index\.html?$/i, '').replace(/\.html?$/i, '');
  }
  return `${membersWebBase}${sub}${tail}`;
}

function rewriteHref(rawHref, fromRel) {
  const u = (rawHref || '').trim();
  if (!u || u === '#' || u.startsWith('#')) return { kind: 'hash', to: u || '#' };
  if (u.startsWith('javascript:')) return { kind: 'hash', to: '#' };

  // YouTube in notice19.html -> special embed handling
  const ytMatch = /^https?:\/\/(?:www\.)?youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})/i.exec(u);
  if (ytMatch) return { kind: 'youtube', id: ytMatch[1] };

  // Broken members paths inside notice bodies
  if (u === '../1/495' || u === '../2/491') {
    return { kind: 'external', to: `${membersWebBase}info/detail/${u.slice(3)}` };
  }
  if (/^\/shop\/payment\//i.test(u)) {
    return { kind: 'external', to: `${shopWebBase}${u.replace(/^\/shop\/?/, '')}` };
  }

  // members.dd-on.jp
  if (/^https?:\/\/members\.dd-on\.jp(?::80)?(\/.*)?$/i.test(u)) {
    const m = /^https?:\/\/members\.dd-on\.jp(?::80)?(\/[^?#]*)?([?#].*)?$/i.exec(u);
    return { kind: 'external', to: rewriteMembersPath(m?.[1] || '/', m?.[2] || '') };
  }

  // www.dd-on.jp/netcafe/ or /starting/*
  if (/^https?:\/\/www\.dd-on\.jp(?::80)?(\/.*)?$/i.test(u)) {
    const m = /^https?:\/\/www\.dd-on\.jp(?::80)?(\/[^?#]*)?([?#].*)?$/i.exec(u);
    const p = (m?.[1] || '/').replace(/\/+$/, '');
    const tail = m?.[2] || '';
    if (p === '/netcafe' || p === '/starting/netcafe.html') {
      return { kind: 'external', to: `${startingWebBase}starting/netcafe${tail}` };
    }
    if (p.startsWith('/starting')) {
      const sub = p.replace(/^\//, '').replace(/\/index\.html?$/i, '').replace(/\.html?$/i, '');
      return { kind: 'external', to: `${startingWebBase}${sub}${tail}` };
    }
    return { kind: 'external', to: `${startingWebBase}${tail}` };
  }

  // Absolute netcafe.dd-on.jp URLs
  if (/^https?:\/\/netcafe\.dd-on\.jp(?::80)?(\/.*)?$/i.test(u)) {
    const m = /^https?:\/\/netcafe\.dd-on\.jp(?::80)?(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i.exec(u);
    const p = m?.[1] || '/';
    const qs = m?.[2] || '';
    const frag = m?.[3] || '';
    return { kind: 'link', to: `${mapInternalSlug(p)}${qs}${frag}` };
  }

  // Other external URLs -> Wayback Machine
  if (/^https?:\/\//i.test(u) || u.startsWith('//')) {
    const full = u.startsWith('//') ? `https:${u}` : u;
    return { kind: 'external', to: `https://web.archive.org/web/*/${full}` };
  }

  // Relative / root-relative internal netcafe paths
  const hashIdx = u.indexOf('#');
  const withoutHash = hashIdx === -1 ? u : u.slice(0, hashIdx);
  const frag = hashIdx === -1 ? '' : u.slice(hashIdx);
  const qIdx = withoutHash.indexOf('?');
  const rawPath = qIdx === -1 ? withoutHash : withoutHash.slice(0, qIdx);
  const qs = qIdx === -1 ? '' : withoutHash.slice(qIdx);

  let resolved;
  if (rawPath.startsWith('/')) {
    resolved = path.posix.normalize(rawPath);
  } else {
    const dir = fromRel.includes('/') ? path.posix.dirname(fromRel) : '';
    resolved = path.posix.normalize(dir ? `/${dir}/${rawPath}` : `/${rawPath}`);
  }
  return { kind: 'link', to: `${mapInternalSlug(resolved)}${qs}${frag}` };
}

// ---------------------------------------------------------------------------
// 5. Store extraction (ac=13 Tokyo 195 + ac=14 Kanagawa 81 = 276 stores)
// ---------------------------------------------------------------------------
function extractStores() {
  const sources = [
    { rel: 'shop/list.ac13.html', ac: 13, prefJa: '東京都', prefEn: 'Tokyo' },
    { rel: 'shop/list.ac14.html', ac: 14, prefJa: '神奈川県', prefEn: 'Kanagawa' },
  ];
  const stores = [];
  for (const src of sources) {
    const doc = parse(readMaybeGz(path.join(archRoot, src.rel)));
    const dl = findNode(doc, (n) => n.tagName === 'dl' && hasClass(n, 'store_list'));
    const dds = findAllNodes(dl, (n) => n.tagName === 'dd');
    dds.forEach((dd, idx) => {
      const h3 = findNode(dd, (n) => n.tagName === 'h3');
      const a = findNode(h3, (n) => n.tagName === 'a');
      const rawUrl = a ? (attr(a, 'href') || '').trim() : '';
      const url = rawUrl ? `https://web.archive.org/web/*/${rawUrl}` : '';
      const name = innerText(h3).replace(/\s+/g, ' ').trim();
      const isPremium = Boolean(findNode(dd, (n) => n.tagName === 'li' && hasClass(n, 'premium')));
      const addrP = findNode(dd, (n) => n.tagName === 'p' && hasClass(n, 'addr'));
      const spans = findAllNodes(addrP, (n) => n.tagName === 'span');
      const addrSpan = spans.find((sp) => !hasClass(sp, 'tel'));
      const telSpan = spans.find((sp) => hasClass(sp, 'tel'));
      const address = addrSpan ? innerText(addrSpan).replace(/\s+/g, ' ').trim() : '';
      const rawTel = telSpan ? innerText(telSpan).replace(/\s+/g, ' ').trim() : '';
      const tel = rawTel.replace(/^\(TEL:/i, '').replace(/\)$/, '').trim();
      const gpNum = findNode(dd, (n) => n.tagName === 'span' && hasClass(n, 'num'));
      const gamepadCount = gpNum ? parseInt(innerText(gpNum).trim(), 10) || 0 : 0;
      stores.push({
        id: `ac${src.ac}-${String(idx + 1).padStart(3, '0')}`,
        ac: src.ac,
        prefJa: src.prefJa,
        prefEn: src.prefEn,
        name,
        url,
        isPremium,
        address,
        tel,
        gamepadCount,
      });
    });
  }
  return stores;
}

// ---------------------------------------------------------------------------
// 6. Notice metadata index (110 notices)
// ---------------------------------------------------------------------------
function extractNotices() {
  const out = [];
  const seen = new Set();
  for (const baseRoot of [archRoot, recRoot]) {
    const noticeDir = path.join(baseRoot, 'notice');
    if (!fs.existsSync(noticeDir)) continue;
    for (const fname of fs.readdirSync(noticeDir)) {
      if (!/^notice\d+\.html$/i.test(fname) || seen.has(fname)) continue;
      seen.add(fname);
      const html = readMaybeGz(path.join(noticeDir, fname));
      const doc = parse(html);
      const h3 = findNode(doc, (n) => n.tagName === 'h3' && hasClass(n, 'sub_title'));
      const dateP = findNode(doc, (n) => n.tagName === 'p' && hasClass(n, 'date'));
      const num = parseInt(fname.replace(/\D/g, ''), 10);
      out.push({
        docId: `notice/${fname.replace(/\.html$/i, '')}`,
        num,
        date: dateP ? innerText(dateP).trim() : '',
        title: h3 ? innerText(h3).replace(/\s+/g, ' ').trim() : fname,
      });
    }
  }
  out.sort((a, b) => b.date.localeCompare(a.date) || b.num - a.num);
  return out;
}

// ---------------------------------------------------------------------------
// 7. HTML -> JSX serializer
// ---------------------------------------------------------------------------
function escapeText(s) {
  return /[{}`<>*_~\[\]]/.test(s) ? `{${JSON.stringify(s)}}` : s;
}

function styleObjFromString(cssText) {
  const obj = {};
  for (const decl of cssText.split(';')) {
    const colon = decl.indexOf(':');
    if (colon === -1) continue;
    const rawProp = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (!rawProp || !val) continue;
    const prop = rawProp.replace(/^-ms-/, 'ms-').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    obj[prop] = val;
  }
  return obj;
}

const VOID_TAGS = new Set([
  'br',
  'hr',
  'img',
  'input',
  'meta',
  'link',
  'area',
  'base',
  'col',
  'embed',
  'param',
  'source',
  'track',
  'wbr',
]);
const SKIP_TAGS = new Set(['script', 'style', 'noscript']);
const SKIP_ATTRS = new Set(['style', 'text', 'target', 'http-equiv', 'content', 'media', 'xml:lang', 'xmlns']);

function serializeNode(node, ctx) {
  if (!node) return '';
  if (node.nodeName === '#comment') return '';
  if (node.nodeName === '#text') {
    const raw = (node.value || '').replace(/\r?\n/g, ' ');
    if (!raw) return '';
    if (!raw.trim()) return ' ';
    return escapeText(raw);
  }
  const tag = (node.tagName || '').toLowerCase();
  if (!tag || SKIP_TAGS.has(tag)) return '';

  const id = attr(node, 'id') || '';
  const cls = attr(node, 'class') || '';
  const clsList = cls.split(/\s+/).filter(Boolean);

  // Strip shared chrome replaced by Docusaurus shell
  if (id === 'header' || id === 'divSlideBox' || id === 'pageTop' || clsList.includes('btn_pagetop')) {
    return '';
  }
  if (ctx.inFooter && (clsList.includes('footer_link') || clsList.includes('copyright'))) {
    return '';
  }

  // Interactive search replacement on index.html
  if (ctx.fromRel === 'index.html' && id === 'searchMap') {
    return '<NetCafeSearch mode="top" showCollab={false} />';
  }

  // Interactive search + results replacement on shop/list.html
  if (ctx.fromRel === 'shop/list.html') {
    if (clsList.includes('blockSet') && findNode(node, (n) => attr(n, 'id') === 'searchMap')) {
      return '<NetCafeSearch mode="list" showCollab={true} />';
    }
    if (id === 'shoplist') {
      return '';
    }
  }

  // Links
  if (tag === 'a') {
    const href = attr(node, 'href') || '';
    const rw = rewriteHref(href, ctx.fromRel);
    const children = (node.childNodes || []).map((c) => serializeNode(c, ctx)).join('');
    if (rw.kind === 'youtube') {
      return (
        `<span className="netcafe-yt-label">${children}</span>` +
        `<div className="netcafe-yt">` +
        `<iframe src="https://www.youtube-nocookie.com/embed/${rw.id}?rel=0" ` +
        `title="Dragon's Dogma Online Warrior Movie" frameBorder="0" ` +
        `allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" ` +
        `allowFullScreen loading="lazy" /></div>`
      );
    }
    const title = attr(node, 'title');
    const rawStyle = attr(node, 'style');
    const aCls = cls ? ` className=${JSON.stringify(cls)}` : '';
    const aId = id ? ` id=${JSON.stringify(id)}` : '';
    const aTitle = title ? ` title=${JSON.stringify(title)}` : '';
    const aStyle = rawStyle ? ` style={${JSON.stringify(styleObjFromString(rawStyle))}}` : '';
    if (rw.kind === 'link') {
      return `<Link to=${JSON.stringify(rw.to)}${aId}${aCls}${aTitle}${aStyle}>${children}</Link>`;
    }
    const target = rw.kind === 'external' ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href=${JSON.stringify(rw.to)}${aId}${aCls}${aTitle}${aStyle}${target}>${children}</a>`;
  }

  // Images
  if (tag === 'img') {
    const src = attr(node, 'src') || '';
    const res = resolveAsset(src, ctx.fromRel);
    const alt = attr(node, 'alt') ?? '';
    const props = [`src=${JSON.stringify(res.rel || src)}`, `alt=${JSON.stringify(alt)}`];
    for (const k of ['width', 'height', 'class']) {
      const v = attr(node, k);
      if (v) props.push(`${k === 'class' ? 'className' : k}=${JSON.stringify(v)}`);
    }
    const st = attr(node, 'style');
    if (st) props.push(`style={${JSON.stringify(styleObjFromString(st))}}`);
    if (res.missing) {
      recordMissing(res.rel || src, ctx.fromRel);
      return `<MissingImg ${props.join(' ')} />`;
    }
    copyAsset(res);
    return `<Img ${props.join(' ')} />`;
  }

  // Attributes
  const attrsOut = [];
  const rawStyle = attr(node, 'style');
  if (rawStyle) {
    const so = styleObjFromString(rawStyle);
    if (Object.keys(so).length > 0) attrsOut.push(`style={${JSON.stringify(so)}}`);
  }

  const inputType = (attr(node, 'type') || '').toLowerCase();
  const isFormControl = tag === 'input' || tag === 'textarea' || tag === 'select';
  const keepValue = tag === 'option' || (tag === 'input' && (inputType === 'hidden' || inputType === 'radio' || inputType === 'checkbox'));

  for (const a of node.attrs || []) {
    const k = a.name.toLowerCase();
    if (SKIP_ATTRS.has(k) || k.startsWith('on')) continue;
    if (k === 'class') {
      if (a.value) attrsOut.push(`className=${JSON.stringify(a.value)}`);
    } else if (k === 'for') {
      attrsOut.push(`htmlFor=${JSON.stringify(a.value)}`);
    } else if (k === 'colspan') {
      attrsOut.push(`colSpan={${Number(a.value) || 1}}`);
    } else if (k === 'rowspan') {
      attrsOut.push(`rowSpan={${Number(a.value) || 1}}`);
    } else if (k === 'cellspacing') {
      attrsOut.push(`cellSpacing=${JSON.stringify(a.value)}`);
    } else if (k === 'cellpadding') {
      attrsOut.push(`cellPadding=${JSON.stringify(a.value)}`);
    } else if (k === 'maxlength') {
      const n = Number(a.value);
      if (n > 0) attrsOut.push(`maxLength={${n}}`);
    } else if (k === 'checked') {
      attrsOut.push('defaultChecked={true}');
    } else if (k === 'value') {
      if (isFormControl && !keepValue) attrsOut.push(`defaultValue=${JSON.stringify(a.value)}`);
      else attrsOut.push(`value=${JSON.stringify(a.value)}`);
    } else if (k === 'pagecount' || k === 'curpage' || k === 'totalcount') {
      attrsOut.push(`data-${k}=${JSON.stringify(a.value)}`);
    } else {
      attrsOut.push(`${a.name}=${JSON.stringify(a.value)}`);
    }
  }

  const nextCtx = id === 'footer' ? { ...ctx, inFooter: true } : ctx;
  const open = attrsOut.length ? `<${tag} ${attrsOut.join(' ')}` : `<${tag}`;
  if (VOID_TAGS.has(tag)) return `${open} />`;

  let inner = (node.childNodes || []).map((c) => serializeNode(c, nextCtx)).join('');

  // Inject interactive NoticeArchiveIndex after #newsPaging on notice/list.html
  if (ctx.fromRel === 'notice/list.html' && id === 'newsPaging') {
    return `${open}>${inner}</${tag}><NoticeArchiveIndex />`;
  }

  // Inject read-only static notice above inquiry form
  if (ctx.fromRel === 'support/inquiry.html' && id === 'form1') {
    const noticeBox =
      `<div className="netcafe-extra netcafe-stub-banner">` +
      `<h4>お問い合わせフォームについて（静的アーカイブ）</h4>` +
      `<p>このフォームはサービス稼働当時のカプコンオンラインゲームズ（COG）サポートサーバー宛てに送信されていたため、保存アーカイブ上では送信機能は動作しません。</p>` +
      `</div>`;
    return `${noticeBox}${open}>${inner}</${tag}>`;
  }

  // Inject missing-assets banner on legacy unarchived microsites
  if (
    (ctx.fromRel === 'campaign/mvsd1602/ddon.html' ||
      ctx.fromRel === 'campaign/mvsd1602/mhf-g.html' ||
      ctx.fromRel === 'entry/ddon1511.html') &&
    id === 'contents'
  ) {
    const banner =
      `<div className="netcafe-extra netcafe-stub-banner">` +
      `<h4>キャンペーンページ補記（画像・CSS未収録）</h4>` +
      `<p>本特設ページの画像・スタイルシート一式は Wayback Machine に収録されておらず、本文テキストと代替テキスト（alt）のみ復元しています。</p>` +
      `</div>`;
    inner = `${banner}${inner}`;
  }

  return `${open}>${inner}</${tag}>`;
}

// ---------------------------------------------------------------------------
// Main execution
// ---------------------------------------------------------------------------
const recStats = ensureRecoveredMembersUImages();
const sources = parseSources();

if (fs.existsSync(docsDir)) fs.rmSync(docsDir, { recursive: true, force: true });
if (fs.existsSync(imgOutDir)) fs.rmSync(imgOutDir, { recursive: true, force: true });
fs.mkdirSync(docsDir, { recursive: true });
fs.mkdirSync(imgOutDir, { recursive: true });

// Copy favicon
const favSrc = path.join(archRoot, 'common', 'img', 'favicon.ico');
if (fs.existsSync(favSrc)) {
  fs.mkdirSync(staticDir, { recursive: true });
  fs.writeFileSync(path.join(staticDir, 'favicon.ico'), readMaybeGzBuf(favSrc));
}

// Copy images referenced only inside interactive React components (e.g. NetCafeSearch)
copyAsset(resolveAsset('/common/img/map/search_pr_txt.png'));

// Extract stores & notices JSON
const stores = extractStores();
fs.mkdirSync(path.dirname(storesOutPath), { recursive: true });
fs.writeFileSync(storesOutPath, JSON.stringify(stores, null, 2) + '\n', 'utf8');

const notices = extractNotices();
fs.writeFileSync(noticesOutPath, JSON.stringify(notices, null, 2) + '\n', 'utf8');

// Build scoped CSS
const cssSpecs = [
  { rel: 'common/css/base.css', section: '' },
  { rel: 'common/css/common.css', section: '' },
  { rel: 'top/css/top.css', section: 'top' },
  { rel: 'privilege/css/privilege.css', section: 'privilege' },
  { rel: 'shop/css/shop.css', section: 'shop' },
  { rel: 'shop/css/collaboroom.css', section: 'collaboroom' },
  { rel: 'usage/css/usage.css', section: 'usage' },
  { rel: 'notes/css/notes.css', section: 'notes' },
  { rel: 'support/css/support.css', section: 'support' },
  { rel: 'notice/css/notice.css', section: 'notice' },
];
const cssOut = cssSpecs
  .map(({ rel, section }) => {
    const raw = readMaybeGz(path.join(archRoot, rel));
    return `/* === ${rel} === */\n` + rewriteAndScopeCss(raw, rel, '.ddon-netcafe-page', section);
  })
  .join('\n\n');
fs.mkdirSync(path.dirname(cssOutPath), { recursive: true });
fs.writeFileSync(cssOutPath, cssOut, 'utf8');

// Port all genuine HTML pages (archive/ + recovered/notice|usage)
const SKIP_HTML = new Set(['shop/list.ac13.html', 'shop/list.ac14.html', 'support/inquiry.trouble.html']);
const htmlSourceMap = new Map();
for (const rel of walkFiles(archRoot)) {
  if (rel.endsWith('.html') && !SKIP_HTML.has(rel)) {
    htmlSourceMap.set(rel, { abs: path.join(archRoot, rel), label: 'archive' });
  }
}
for (const sub of ['notice', 'usage']) {
  const recSub = path.join(recRoot, sub);
  if (!fs.existsSync(recSub)) continue;
  for (const fname of walkFiles(recSub)) {
    if (!fname.endsWith('.html')) continue;
    const rel = `${sub}/${fname}`;
    if (!htmlSourceMap.has(rel) && !SKIP_HTML.has(rel)) {
      htmlSourceMap.set(rel, { abs: path.join(recSub, fname), label: 'recovered' });
    }
  }
}
const htmlFiles = [...htmlSourceMap.keys()].sort();
const portedRels = new Set(htmlFiles);

const dates = {};
let portedCount = 0;

function docIdAndSlug(rel) {
  if (rel === 'index.html') return { docId: 'index', slug: '/' };
  if (rel === 'privilege/index.html') return { docId: 'privilege', slug: '/privilege' };
  const noExt = rel.replace(/\.html$/i, '');
  return { docId: noExt, slug: `/${noExt}` };
}

for (const rel of htmlFiles) {
  const srcEntry = htmlSourceMap.get(rel);
  const html = readMaybeGz(srcEntry.abs);
  const doc = parse(html);
  const titleNode = findNode(doc, (n) => n.tagName === 'title');
  const titleText = (titleNode ? innerText(titleNode) : rel).trim();
  const bodyNode = findNode(doc, (n) => n.tagName === 'body');
  const bodyId = attr(bodyNode, 'id') || 'index';
  const bodyClass = attr(bodyNode, 'class') || '';
  const wrapperNode = findNode(doc, (n) => n.tagName === 'div' && attr(n, 'id') === 'wrapper');
  if (!wrapperNode) throw new Error(`Missing #wrapper in ${rel}`);

  const { docId, slug } = docIdAndSlug(rel);
  const bodyJsx = serializeNode(wrapperNode, { fromRel: rel, docId, inFooter: false });
  const wrapCls = ['ddon-netcafe-page', bodyClass].filter(Boolean).join(' ');

  const mdx = [
    '---',
    `id: ${JSON.stringify(path.posix.basename(docId))}`,
    `title: ${JSON.stringify(titleText)}`,
    `slug: ${JSON.stringify(slug)}`,
    'hide_title: true',
    'custom_edit_url: null',
    '---',
    '',
    `{/* Ported from ${srcEntry.label}/${rel} by tools/port.mjs */}`,
    '',
    `<div className=${JSON.stringify(wrapCls)} id=${JSON.stringify(bodyId)}>`,
    bodyJsx,
    '</div>',
    '',
  ].join('\n');

  const outPath = path.join(docsDir, `${docId}.mdx`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, mdx, 'utf8');
  portedCount++;

  const srcMeta = sources.get(rel) || {};
  dates[docId] = {
    origPath: rel === 'index.html' ? '' : rel,
    captured: formatCaptured(srcMeta.ts),
    url: /^https:\/\/web\.archive\.org\//i.test(srcMeta.url || '') ? srcMeta.url : '',
  };
}

// Create 4 clean unarchived stub MDX pages so internal links pass onBrokenLinks: 'throw'
function buildShellPartsFrom(sourceRel) {
  const doc = parse(readMaybeGz(path.join(archRoot, sourceRel)));
  const headerImg = findNode(doc, (n) => n.tagName === 'div' && attr(n, 'id') === 'header_img');
  const side = findNode(doc, (n) => n.tagName === 'div' && attr(n, 'id') === 'side');
  const footer = findNode(doc, (n) => n.tagName === 'div' && attr(n, 'id') === 'footer');
  const ctx = { fromRel: sourceRel, docId: sourceRel.replace(/\.html$/, ''), inFooter: false };
  return {
    headerJsx: headerImg ? serializeNode(headerImg, ctx) : '',
    sideJsx: side ? serializeNode(side, ctx) : '',
    footerJsx: footer ? serializeNode(footer, ctx) : '',
  };
}

const usageShell = buildShellPartsFrom('usage/play.html');
const noticeShell = buildShellPartsFrom('notice/list.html');

const STUBS = [
  {
    docId: 'usage/whats',
    slug: '/usage/whats',
    title: 'ネットカフェって？｜ドラゴンズドグマ オンライン(DDON) 公認ネットカフェサイト',
    bodyClass: 'usage',
    bodyId: 'whats',
    heading: 'ネットカフェって？',
    origRel: 'usage/whats.html',
    backTo: '/usage/play',
    backLabel: 'ネットカフェ利用方法（プレイ開始）へ',
    shell: usageShell,
  },
  {
    docId: 'usage/find',
    slug: '/usage/find',
    title: 'お店を探そう｜ドラゴンズドグマ オンライン(DDON) 公認ネットカフェサイト',
    bodyClass: 'usage',
    bodyId: 'find',
    heading: 'お店を探そう',
    origRel: 'usage/find.html',
    backTo: '/shop/list',
    backLabel: '公認店舗検索へ',
    shell: usageShell,
  },
  {
    docId: 'usage/enter',
    slug: '/usage/enter',
    title: '入店から着席まで｜ドラゴンズドグマ オンライン(DDON) 公認ネットカフェサイト',
    bodyClass: 'usage',
    bodyId: 'enter',
    heading: '入店から着席まで',
    origRel: 'usage/enter.html',
    backTo: '/usage/play',
    backLabel: 'ネットカフェ利用方法（プレイ開始）へ',
    shell: usageShell,
  },
  {
    docId: 'notice/notice2215',
    slug: '/notice/notice2215',
    title: '【2月15日 12:00 ～ 12:30】緊急メンテナンスのお知らせ｜ドラゴンズドグマ オンライン(DDON) 公認ネットカフェサイト',
    bodyClass: 'notice',
    bodyId: 'notice',
    heading: '【2月15日 12:00 ～ 12:30】緊急メンテナンスのお知らせ',
    origRel: 'notice/notice2215.html',
    backTo: '/notice/list',
    backLabel: 'ネットカフェお知らせ一覧に戻る',
    shell: noticeShell,
  },
];

const activeStubs = STUBS.filter((st) => !portedRels.has(st.origRel));
for (const st of activeStubs) {
  const wbUrl = `https://web.archive.org/web/*/http://netcafe.dd-on.jp/${st.origRel}`;
  const mainBody = [
    '<div id="main" className="column">',
    '  <div className="blockSet">',
    `    <h3 className="sub_title"><span>${st.heading}</span></h3>`,
    '    <div className="netcafe-extra netcafe-stub-banner">',
    '      <h4>未アーカイブページ</h4>',
    `      <p>元のページ（<code>/${st.origRel}</code>）は Wayback Machine に保存されていません。</p>`,
    `      <p><Link to=${JSON.stringify(st.backTo)}>${st.backLabel}</Link> ／ <a href=${JSON.stringify(wbUrl)} target="_blank" rel="noopener noreferrer">Wayback Machine で確認</a></p>`,
    '    </div>',
    '  </div>',
    '</div>',
  ].join('\n');

  const mdx = [
    '---',
    `id: ${JSON.stringify(path.posix.basename(st.docId))}`,
    `title: ${JSON.stringify(st.title)}`,
    `slug: ${JSON.stringify(st.slug)}`,
    'hide_title: true',
    'custom_edit_url: null',
    '---',
    '',
    `{/* Archive stub for missing /${st.origRel} */}`,
    '',
    `<div className=${JSON.stringify(`ddon-netcafe-page ${st.bodyClass}`)} id=${JSON.stringify(st.bodyId)}>`,
    '<div id="wrapper">',
    st.shell.headerJsx,
    '<div id="contents">',
    mainBody,
    st.shell.sideJsx,
    '</div>',
    st.shell.footerJsx,
    '</div>',
    '</div>',
    '',
  ].join('\n');

  const outPath = path.join(docsDir, `${st.docId}.mdx`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, mdx, 'utf8');
}

// Write dates.generated.json
fs.mkdirSync(path.dirname(datesOutPath), { recursive: true });
fs.writeFileSync(datesOutPath, JSON.stringify(dates, null, 2) + '\n', 'utf8');

// Write sidebars.generated.json
const sidebars = {
  netcafe: [
    { type: 'doc', id: 'index', label: '公認ネットカフェ TOP' },
    { type: 'doc', id: 'privilege', label: '公認ネットカフェ特典' },
    {
      type: 'category',
      label: '店舗検索',
      collapsed: false,
      items: [
        { type: 'doc', id: 'shop/list', label: '店舗検索' },
        { type: 'doc', id: 'shop/collaboroom', label: 'コラボルーム' },
      ],
    },
    {
      type: 'category',
      label: '利用方法・ご注意',
      collapsed: false,
      items: [
        { type: 'doc', id: 'usage/play', label: 'プレイ開始' },
        { type: 'doc', id: 'notes/before', label: 'プレイ前のご注意' },
        { type: 'doc', id: 'notes/inform', label: 'お知らせ・注意事項' },
      ],
    },
    {
      type: 'category',
      label: 'サポート',
      collapsed: false,
      items: [
        { type: 'doc', id: 'support/obstacle', label: '障害発生時のお願い' },
        { type: 'doc', id: 'support/QA', label: 'Q&A' },
        { type: 'doc', id: 'support/inquiry', label: 'お問い合わせ' },
      ],
    },
    {
      type: 'category',
      label: 'お知らせ',
      collapsed: false,
      items: [
        { type: 'doc', id: 'notice/list', label: 'お知らせ一覧' },
        ...notices.map((n) => ({ type: 'doc', id: n.docId, label: `${n.date} ${n.title}` })),
      ],
    },
  ],
};
fs.writeFileSync(sidebarsOutPath, JSON.stringify(sidebars, null, 2) + '\n', 'utf8');

// Write MISSING.md
const missingEntries = [...missingAssets.entries()].sort((a, b) => a[0].localeCompare(b[0]));
const missingLines = [
  '# Missing Assets',
  '',
  `Total unique missing asset references: **${missingEntries.length}** (each renders \`<MissingImg />\` in JSX or \`none\` in CSS).`,
  '',
  '| Missing Asset Path | Referenced By |',
  '| --- | --- |',
  ...missingEntries.map(([asset, refs]) => `| \`${asset}\` | ${[...refs].sort().slice(0, 5).map((r) => `\`${r}\``).join(', ')}${refs.size > 5 ? ` (+${refs.size - 5} more)` : ''} |`),
  '',
];
fs.writeFileSync(missingMdPath, missingLines.join('\n'), 'utf8');

console.log(
  `port: ${portedCount} pages ported, ${activeStubs.length} stubs created, ${stores.length} stores extracted, ` +
    `${notices.length} notices indexed, ${copiedImages.size} images copied, ` +
    `${recStats.recoveredCount}/${recStats.totalReferenced} members_u recovered, ${missingEntries.length} missing assets`
);
