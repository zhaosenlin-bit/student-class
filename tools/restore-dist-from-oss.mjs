/*
 * 从对象存储把 leqixiang/ 前缀下的成品拉回本地 dist/。
 * 只用于本地成品丢失时恢复，不会改动桶里的东西。
 *
 *   node tools/restore-dist-from-oss.mjs --dry
 *   node tools/restore-dist-from-oss.mjs --conc 8
 */
import fs from 'node:fs';
import path from 'node:path';
import { listObjects, sign, fetchRetry, HOST } from './oss-prefix.mjs';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const PREFIX = arg('prefix', 'leqixiang/').replace(/^\/+/, '');
const OUT = path.resolve(arg('out', 'dist'));
const CONC = Number(arg('conc', 8));
const DRY = args.includes('--dry');

const objects = (await listObjects(PREFIX)).filter((o) => o.Key && !o.Key.endsWith('/'));
const total = objects.reduce((sum, o) => sum + Number(o.Size || 0), 0);
console.log('objects', objects.length, 'size', (total / 1048576).toFixed(0) + 'MB');
if (DRY) process.exit(0);

let done = 0, failed = 0;
let cursor = 0;

async function worker() {
  for (;;) {
    const index = cursor++;
    if (index >= objects.length) return;
    const item = objects[index];
    const rel = item.Key.slice(PREFIX.length);
    const dest = path.join(OUT, rel);
    if (fs.existsSync(dest) && fs.statSync(dest).size === Number(item.Size)) { done++; continue; }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const keyPath = item.Key.split('/').map(encodeURIComponent).join('/');
    const url = `https://${HOST}/${keyPath}`;
    for (let tries = 0; tries < 4; tries++) {
      try {
        const res = await fetchRetry(url, { headers: sign('GET', item.Key) });
        if (!res.ok) throw new Error(res.status + '');
        fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
        break;
      } catch (e) {
        if (tries === 3) { failed++; console.warn('FAIL', item.Key, e.message); }
        else await new Promise((r) => setTimeout(r, 300 * (tries + 1)));
      }
    }
    done++;
    if (done % 200 === 0) console.log(done + '/' + objects.length);
  }
}

await Promise.all(Array.from({ length: CONC }, worker));
console.log('restored', done - failed, 'failed', failed);
process.exit(0);
