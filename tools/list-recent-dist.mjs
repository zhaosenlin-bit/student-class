/*
 * 列出最近改动过的成品文件，方便只上传这一批。
 *   node tools/list-recent-dist.mjs --hours 6 --out work/upload-list.txt
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const HOURS = Number(arg('hours', 6));
const OUT = arg('out', 'work/upload-list.txt');
const ROOT = path.resolve('dist');
const since = Date.now() - HOURS * 3600 * 1000;
const files = [];

function walk(dir) {
  for (const it of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, it.name);
    if (it.isDirectory()) { walk(p); continue; }
    const st = fs.statSync(p);
    if (st.mtimeMs >= since) files.push(path.relative(ROOT, p).split(path.sep).join('/'));
  }
}

walk(ROOT);
fs.writeFileSync(OUT, files.join('\n') + '\n');
console.log('files', files.length, '->', OUT);
