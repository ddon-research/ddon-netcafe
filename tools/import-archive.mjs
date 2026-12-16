// Imports archived netcafe.dd-on.jp captures byte-exact into archive/, excluding IIS soft-404s,
// bogus fallback /privilege/* routes, and the 0-store search query capture.
// usage: node tools/import-archive.mjs [<netcafe.dd-on.jp archive dir>]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const srcRoot = process.argv[2] || 'D:\\ddon-web-archive\\site\\netcafe.dd-on.jp';
const archRoot = path.join(root, 'archive');
const hostLabel = 'netcafe.dd-on.jp';

if (!fs.existsSync(srcRoot)) {
  throw new Error(`Missing source archive directory: ${srcRoot}`);
}

function loadSourcesCaseInsensitive(tsvPath) {
  const map = new Map();
  if (!fs.existsSync(tsvPath)) return map;
  for (const line of fs.readFileSync(tsvPath, 'utf8').split(/\r?\n/).slice(1)) {
    if (!line.trim()) continue;
    const cols = line.split('\t');
    if (cols.length >= 3) {
      map.set(cols[0].toLowerCase(), { origPath: cols[0], url: cols[1], ts: cols[2] });
    }
  }
  return map;
}

function isSoft404Buffer(buf) {
  const head = buf.subarray(0, 4096).toString('utf8');
  return /<title>\s*エラー｜ドラゴンズドグマ オンライン/i.test(head) && head.includes('<!DOCTYPE html');
}

const sourcesMap = loadSourcesCaseInsensitive(path.join(srcRoot, 'SOURCES.tsv'));
const sourcesOut = [['archive_path', 'source_host', 'timestamp', 'snapshot_url']];

const queryRenames = new Map([
  ['shop/list.html%3Fac%3D13%26sk%3D%26ty%3D', 'shop/list.ac13.html'],
  ['shop/list.html%3Fac%3D14%26sk%3D%26ty%3D', 'shop/list.ac14.html'],
  ['support/inquiry.html%3Fptype%3Dtrouble', 'support/inquiry.trouble.html'],
]);

const overrides = new Map([
  [
    'shop/collaboroom.html',
    {
      srcRel: '_versions/shop/collaboroom.html@20190507144417',
      tsvKey: '_versions/shop/collaboroom.html@20190507144417',
      fallbackTs: '20190507144417',
      fallbackUrl: 'https://web.archive.org/web/20190507144417/http://netcafe.dd-on.jp:80/shop/collaboroom.html',
    },
  ],
]);

const counts = {
  html: 0,
  css: 0,
  js: 0,
  imagesAndFavicon: 0,
  excludedSoft404Html: 0,
  excludedSoft404Image: 0,
  excludedFallbackPrivilege: 0,
  excludedOtherQuery: 0,
};

if (fs.existsSync(archRoot)) fs.rmSync(archRoot, { recursive: true, force: true });
fs.mkdirSync(archRoot, { recursive: true });

function walk(dir, relDir = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entries) {
    if (!relDir && (e.name === '_versions' || e.name === 'COUNTS.json' || e.name === 'SOURCES.tsv')) {
      continue;
    }
    const abs = path.join(dir, e.name);
    const rel = relDir ? `${relDir}/${e.name}` : e.name;
    if (e.isDirectory()) {
      walk(abs, rel);
      continue;
    }

    // Handle query-string filenames
    if (rel.includes('%3F')) {
      const renamed = queryRenames.get(rel);
      if (!renamed) {
        counts.excludedOtherQuery++;
        continue;
      }
      const buf = fs.readFileSync(abs);
      if (isSoft404Buffer(buf)) {
        counts.excludedSoft404Html++;
        continue;
      }
      const dstAbs = path.join(archRoot, renamed);
      fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
      fs.copyFileSync(abs, dstAbs);
      const info = sourcesMap.get(rel.toLowerCase()) || {};
      sourcesOut.push([renamed, hostLabel, info.ts || '', info.url || '']);
      counts.html++;
      continue;
    }

    // Exclude bogus fallback /privilege/* routes (everything HTML under privilege/ except privilege/index.html)
    if (rel.startsWith('privilege/') && rel.endsWith('.html') && rel !== 'privilege/index.html') {
      counts.excludedFallbackPrivilege++;
      continue;
    }

    // Check overrides (e.g. shop/collaboroom.html -> newest non-refresh capture)
    const ov = overrides.get(rel);
    if (ov) {
      const ovAbs = path.join(srcRoot, ov.srcRel);
      if (!fs.existsSync(ovAbs)) throw new Error(`Missing override file: ${ovAbs}`);
      const dstAbs = path.join(archRoot, rel);
      fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
      fs.copyFileSync(ovAbs, dstAbs);
      const info = sourcesMap.get(ov.tsvKey.toLowerCase()) || {};
      sourcesOut.push([rel, hostLabel, info.ts || ov.fallbackTs, info.url || ov.fallbackUrl]);
      counts.html++;
      continue;
    }

    const buf = fs.readFileSync(abs);
    const ext = path.extname(rel).toLowerCase();

    if (isSoft404Buffer(buf)) {
      if (ext === '.html' || ext === '.htm') counts.excludedSoft404Html++;
      else counts.excludedSoft404Image++;
      continue;
    }

    const dstAbs = path.join(archRoot, rel);
    fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
    fs.copyFileSync(abs, dstAbs);
    const info = sourcesMap.get(rel.toLowerCase()) || {};
    sourcesOut.push([rel, hostLabel, info.ts || '', info.url || '']);

    if (ext === '.html' || ext === '.htm') counts.html++;
    else if (ext === '.css') counts.css++;
    else if (ext === '.js') counts.js++;
    else counts.imagesAndFavicon++;
  }
}

walk(srcRoot);

const finalTsv = sourcesOut.map((r) => r.join('\t')).join('\n') + '\n';
fs.writeFileSync(path.join(archRoot, 'SOURCES.tsv'), finalTsv, 'utf8');

const totalImported = counts.html + counts.css + counts.js + counts.imagesAndFavicon;
console.log(
  `import-archive: imported ${totalImported} files (${counts.html} html, ${counts.css} css, ${counts.js} js, ${counts.imagesAndFavicon} images+favicon); ` +
    `excluded ${counts.excludedSoft404Html} soft-404 html, ${counts.excludedSoft404Image} soft-404 images, ` +
    `${counts.excludedFallbackPrivilege} fallback privilege html, ${counts.excludedOtherQuery} skipped query file(s).`
);
