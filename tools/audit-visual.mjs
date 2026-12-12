/*
 * 视觉体检：截图后统计画面是否有内容，专门找“能打开但一片空白/黑屏”的半成品。
 *
 *   node tools/audit-visual.mjs --id lq-563 --id lq-564
 *   node tools/audit-visual.mjs --subject 美术
 */
import fs from 'node:fs';
import { connect, sleep } from './cdp2.mjs';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const all = (name) => args.reduce((out, v, i) => (v === '--' + name && args[i + 1] ? [...out, args[i + 1]] : out), []);
const BASE = arg('base', 'http://127.0.0.1:4180').replace(/\/+$/, '');
const WAIT = Number(arg('wait', 6000));
const subjects = all('subject');
const ids = all('id');

const catalog = JSON.parse(fs.readFileSync('dist/catalog.json', 'utf8'));
let courses = catalog.products.filter((p) => p.launchUrl && p.publicationStatus !== 'retired');
if (subjects.length) courses = courses.filter((p) => subjects.includes(p.subject));
if (ids.length) courses = courses.filter((p) => ids.includes(p.id));

const cdp = await connect(Number(process.env.CDP_PORT || 9333));
const flagged = [];
try {
  for (const course of courses) {
    const url = BASE + '/' + String(course.launchUrl).replace(/^\/+/, '');
    await cdp.goto(url);
    await sleep(WAIT);
    const shot = await cdp.raw('Page.captureScreenshot', { format:'png' }, cdp.pageSession);
    const b64 = shot.data;
    const stats = await cdp.evaluate(`(async () => {
      const img = new Image();
      img.src = 'data:image/png;base64,${b64}';
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 160; c.height = 90;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, 160, 90);
      const d = g.getImageData(0, 0, 160, 90).data;
      let sum = 0, sum2 = 0, n = 0;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4) {
        const v = (d[i] + d[i+1] + d[i+2]) / 3;
        sum += v; sum2 += v*v; n++;
        seen.add((d[i]>>4) + ',' + (d[i+1]>>4) + ',' + (d[i+2]>>4));
      }
      const mean = sum/n;
      const std = Math.sqrt(Math.max(0, sum2/n - mean*mean));
      return { mean: +mean.toFixed(1), std: +std.toFixed(1), colors: seen.size };
    })()`);
    const blank = stats.std < 6 || stats.colors < 4;
    console.log((blank ? '✗' : '·'), course.subject, course.id, JSON.stringify(stats));
    if (blank) flagged.push({ id: course.id, subject: course.subject, title: course.title, url, ...stats });
  }
} finally {
  await cdp.close();
}
console.log('\nchecked', courses.length, 'blank', flagged.length);
if (flagged.length) fs.writeFileSync('work/course-visual.json', JSON.stringify(flagged, null, 2));
