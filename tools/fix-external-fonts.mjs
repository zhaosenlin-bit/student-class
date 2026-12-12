/*
 * 去掉课件里指向 Google Fonts 的 @import，避免站外请求和 ORB 报错。
 * 只用系统字体，断网也能正常显示。
 *
 *   node tools/fix-external-fonts.mjs [--root dist]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const rootIndex = args.indexOf('--root');
const ROOT = path.resolve(rootIndex >= 0 ? args[rootIndex + 1] : 'dist/courseware');

const RE = /@import\s+url\((['"])https:\/\/fonts\.googleapis\.com[^)]*\1\)\s*;?/gi;
let fixed = 0;

function walk(dir) {
  for (const it of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, it.name);
    if (it.isDirectory()) { walk(p); continue; }
    if (!/\.(html?|css)$/i.test(it.name)) continue;
    const src = fs.readFileSync(p, 'utf8');
    if (!/fonts\.googleapis\.com/.test(src)) continue;
    RE.lastIndex = 0;
    const out = src.replace(RE, '');
    if (out === src) continue;
    fs.writeFileSync(p, out);
    fixed++;
    console.log('fixed', path.relative(ROOT, p));
  }
}

walk(ROOT);
console.log('files fixed', fixed);
