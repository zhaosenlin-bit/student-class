/*
 * 等高线地形课件在极少数参数下会给 canvas.arc 传负半径，浏览器直接抛异常，
 * 导致后面的等高线画不出来。这里给 2D 画布加一层保护：负半径按 0 处理。
 * 只影响越界参数，正常绘制不变。
 *
 *   node tools/patch-canvas-arc.mjs [--root dist/courseware]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const rootAt = args.indexOf('--root');
const ROOT = path.resolve(rootAt >= 0 ? args[rootAt + 1] : 'dist/courseware');
const NEEDLE = '等高线地形图 · 北向上';
const SHIM = '<script id="lq-arc-guard">(function(){var p=CanvasRenderingContext2D.prototype.arc;CanvasRenderingContext2D.prototype.arc=function(x,y,r,a,b,c){if(!(r>=0))r=0;return p.call(this,x,y,r,a,b,c);};})();</script>';

let patched = 0;
for (const dir of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const file = path.join(ROOT, dir.name, 'index.html');
  if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  if (!src.includes(NEEDLE) || src.includes('lq-arc-guard')) continue;
  const out = src.replace(/<head(\s[^>]*)?>/i, (m) => m + SHIM);
  fs.writeFileSync(file, out);
  patched++;
  console.log('patched', dir.name);
}
console.log('files patched', patched);
