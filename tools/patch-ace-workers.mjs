/*
 * 把 Ace 1.44.0 的 worker 脚本补进成品：很多积木/编程课件会请求
 * shared/assets/third-party/ace/worker-javascript.js，缺了它编辑器初始化直接中断。
 *
 *   node tools/patch-ace-workers.mjs [--root dist]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const rootAt = args.indexOf('--root');
const ROOT = path.resolve(rootAt >= 0 ? args[rootAt + 1] : 'dist');
const SRC = path.resolve('custom/shared-fixes/ace');
const DEST = path.join(ROOT, 'shared/assets/third-party/ace');

if (!fs.existsSync(path.join(DEST, 'ace.js'))) {
  console.log('skip: no ace in output');
  process.exit(0);
}
fs.mkdirSync(DEST, { recursive: true });
let copied = 0;
for (const name of fs.readdirSync(SRC)) {
  if (!/^worker-.*\.js$/.test(name)) continue;
  fs.copyFileSync(path.join(SRC, name), path.join(DEST, name));
  copied++;
}
console.log('ace workers copied', copied);
