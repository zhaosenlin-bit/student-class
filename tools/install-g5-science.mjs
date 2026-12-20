/*
 * 把五年级科学 8 门（7 节 3D 实验 + 实验中心）和光实验室 LightLab 装进 dist。
 * 源文件在 mirror/leqixiang/courseware 与 custom/lightlab。
 *
 *   node tools/install-g5-science.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'catalog/catalog.json'), 'utf8'));
const copy = (from, to) => {
  if (!fs.existsSync(from)) { console.warn('missing source', from); return false; }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  return true;
};
const copyDir = (from, to) => {
  for (const it of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, it.name);
    const b = path.join(to, it.name);
    if (it.isDirectory()) copyDir(a, b);
    else copy(a, b);
  }
};

const g5 = catalog.products.filter((p) => /^lq-g5-sci-|^lq-science-g5-units$/.test(p.id));
let done = 0;
for (const p of g5) {
  const src = path.join(ROOT, 'mirror/leqixiang/courseware', p.id + '.html');
  if (!copy(src, path.join(ROOT, 'dist/courseware', p.id, 'index.html'))) continue;
  const coverFile = path.basename(decodeURIComponent(p.cover));
  const coverSrc = path.join(ROOT, 'mirror/xbjiaoyu/assets/images', coverFile);
  copy(coverSrc, path.join(ROOT, 'dist/images', coverFile));
  done++;
}
console.log('g5 installed', done, '/', g5.length);

/* LightLab */
const lightDir = path.join(ROOT, 'custom/lightlab');
const lightOut = path.join(ROOT, 'dist/courseware/lightlab');
for (const name of ['index.html', 'favicon.svg', 'LICENSE', 'NOTICE.txt']) {
  copy(path.join(lightDir, name), path.join(lightOut, name));
}
for (const dir of ['css', 'js']) copyDir(path.join(lightDir, dir), path.join(lightOut, dir));
const lightCover = path.join(ROOT, 'custom/resourse-batch/covers/lightlab.png');
if (copy(lightCover, path.join(ROOT, 'dist/images/course-covers-v13/lightlab.png'))) console.log('lightlab cover copied');
else console.warn('lightlab cover missing:', lightCover);
console.log('lightlab installed');
