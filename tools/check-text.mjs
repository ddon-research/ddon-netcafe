// Checks that every ported MDX page in build/ preserves all text from its archived HTML page.
// usage: node tools/check-text.mjs [<build dir>]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parse } from 'parse5';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const archRoot = path.join(root, 'archive');
const buildDir = path.resolve(root, process.argv[2] || 'build');

const readMaybeGz = (p) => {
  const b = fs.readFileSync(p);
  return (b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b).toString('utf8');
};

const attr = (n, name) => n?.attrs?.find((a) => a.name.toLowerCase() === name.toLowerCase())?.value;
const hasClass = (n, c) => (attr(n, 'class') || '').split(/\s+/).includes(c);

function* walk(n) {
  yield n;
  for (const c of n.childNodes || []) yield* walk(c);
}

const find = (n, pred) => {
  for (const x of walk(n)) if (pred(x)) return x;
  return null;
};

function walkFiles(dir, relDir = '', out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const abs = path.join(dir, e.name);
    const rel = relDir ? `${relDir}/${e.name}` : e.name;
    if (e.isDirectory()) walkFiles(abs, rel, out);
    else out.push(rel);
  }
  return out;
}

const norm = (s) => s.replace(/\s+/g, '');

function textFromNode(n) {
  if (!n) return '';
  if (n.nodeName === '#text') return n.value;
  if (n.nodeName === '#comment') return '';
  const tag = (n.tagName || '').toLowerCase();
  if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'iframe') return '';
  const id = attr(n, 'id') || '';
  if (id === 'header' || id === 'divSlideBox' || id === 'footer' || id === 'pageTop') return '';
  if (hasClass(n, 'btn_pagetop') || hasClass(n, 'netcafe-extra') || hasClass(n, 'missing-img')) return '';
  return (n.childNodes || []).map(textFromNode).join('');
}

const SKIP_HTML = new Set(['shop/list.ac13.html', 'shop/list.ac14.html', 'support/inquiry.trouble.html']);
const htmlFiles = walkFiles(archRoot).filter((rel) => rel.endsWith('.html') && !SKIP_HTML.has(rel));

function builtPathFor(rel) {
  if (rel === 'index.html') return path.join(buildDir, 'index.html');
  if (rel === 'privilege/index.html') return path.join(buildDir, 'privilege.html');
  return path.join(buildDir, rel.replace(/\.html$/i, '.html'));
}

const failures = [];
let checked = 0;

for (const rel of htmlFiles) {
  const builtHtml = builtPathFor(rel);
  if (!fs.existsSync(builtHtml)) {
    failures.push(`${rel}: missing built file ${path.relative(root, builtHtml)}`);
    continue;
  }
  const archDoc = parse(readMaybeGz(path.join(archRoot, rel)));
  const archNode = find(archDoc, (x) => x.tagName === 'div' && attr(x, 'id') === 'wrapper');
  const want = norm(textFromNode(archNode));
  const builtDoc = parse(fs.readFileSync(builtHtml, 'utf8'));
  const builtNode = find(builtDoc, (x) => x.tagName === 'div' && hasClass(x, 'ddon-netcafe-page'));
  const got = norm(textFromNode(builtNode));
  if (!want) {
    checked++;
    continue;
  }
  checked++;
  if (want !== got && !got.includes(want)) {
    let i = 0;
    while (i < want.length && i < got.length && want[i] === got[i]) i++;
    failures.push(
      `${rel}: text mismatch at ${i} (want=${want.length}, got=${got.length}):\n` +
        `  want: ${want.slice(Math.max(0, i - 15), i + 35)}\n` +
        `  got : ${got.slice(Math.max(0, i - 15), i + 35)}`
    );
  }
}

if (failures.length) {
  console.error(`check-text: ${failures.length} failure(s):`);
  for (const f of failures.slice(0, 10)) console.error('  ' + f);
  process.exit(1);
}
console.log(`check-text: ok (${checked} archived pages preserve their text)`);
