/*
 * 给指定课件重新生成 download.json（按目录里实际存在的文件列出）。
 *
 *   node tools/make-download-manifests.mjs motor-generator motor-generator-force
 */
import fs from 'node:fs';
import path from 'node:path';

const catalog = JSON.parse(fs.readFileSync('dist/catalog.json', 'utf8'));
const ids = process.argv.slice(2);

for (const id of ids) {
  const dir = path.join('dist/courseware', id);
  if (!fs.existsSync(dir)) { console.warn('missing', id); continue; }
  const product = catalog.products.find((p) => p.id === id);
  const entries = [];
  const walk = (d, base = '') => {
    for (const it of fs.readdirSync(d, { withFileTypes: true })) {
      const rel = base ? base + '/' + it.name : it.name;
      if (it.isDirectory()) walk(path.join(d, it.name), rel);
      else if (rel !== 'download.json') entries.push([rel === 'index.html' ? `${id}.html` : rel, rel]);
    }
  };
  walk(dir);
  const title = product?.title || id;
  fs.writeFileSync(path.join(dir, 'download.json'), JSON.stringify({
    id,
    title,
    single: entries.length === 1,
    filename: `${title}.zip`,
    entries,
  }));
  console.log(id, entries.length);
}
