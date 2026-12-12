/*
 * 批量体检课件：逐门打开，记录控制台报错、请求失败、空白页。
 *
 *   node tools/audit-courses.mjs --subject 编程
 *   node tools/audit-courses.mjs --id pe-form-coach --id geo-china-transport
 *   node tools/audit-courses.mjs --subject 科学 --wait 4500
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
const WAIT = Number(arg('wait', 4000));
const PORT = Number(process.env.CDP_PORT || 9333);
const subjects = all('subject');
const ids = all('id');
const limit = Number(arg('limit', 0));

const catalog = JSON.parse(fs.readFileSync('dist/catalog.json', 'utf8'));
let courses = catalog.products.filter((p) => p.launchUrl && p.publicationStatus !== 'retired');
if (subjects.length) courses = courses.filter((p) => subjects.includes(p.subject));
if (ids.length) courses = courses.filter((p) => ids.includes(p.id));
if (limit) courses = courses.slice(0, limit);

const BENIGN = /openfreemap|tile|favicon|analytics|\.map$/i;
const problems = [];
const cdp = await connect(PORT);
let current = null;
const events = { errors: [], failed: [], bad: [] };
cdp.on((e) => {
  if (!current) return;
  if (e.method === 'Runtime.exceptionThrown') {
    const d = e.params.exceptionDetails;
    events.errors.push((d.exception && (d.exception.description || d.exception.value)) || d.text || 'exception');
  }
  if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') {
    events.errors.push((e.params.args || []).map((a) => a.value || a.description || '').join(' ').slice(0, 200));
  }
  if (e.method === 'Network.loadingFailed' && !e.params.canceled) {
    const url = e.params.url || '';
    if (!BENIGN.test(url)) events.failed.push((e.params.errorText || 'failed') + ' ' + url.slice(-90));
  }
  if (e.method === 'Network.responseReceived' && e.params.response.status >= 400) {
    const url = e.params.response.url || '';
    if (!BENIGN.test(url)) events.bad.push(e.params.response.status + ' ' + url.slice(-90));
  }
});

try {
  for (const course of courses) {
    current = course.id;
    events.errors.length = 0; events.failed.length = 0; events.bad.length = 0;
    const url = BASE + '/' + String(course.launchUrl).replace(/^\/+/, '');
    await cdp.goto(url);
    await sleep(WAIT);
    let info = { text: 0, canvases: 0, snippet: '' };
    try {
      info = await cdp.evaluate(`(() => {
        const body = (document.body && document.body.innerText || '').trim();
        let text = body, canvases = document.querySelectorAll('canvas').length;
        /* 有些课件外面只是一层壳，真正内容在同源 iframe 里。 */
        for (const f of document.querySelectorAll('iframe')) {
          try {
            const d = f.contentDocument;
            if (!d) continue;
            text += ' ' + ((d.body && d.body.innerText) || '');
            canvases += d.querySelectorAll('canvas').length;
          } catch (e) {}
        }
        text = text.trim();
        return { text: text.length, canvases, images: document.images.length, snippet: text.slice(0, 70) };
      })()`);
    } catch (e) {
      events.errors.push('evaluate: ' + e.message);
    }
    const issues = [...new Set([...events.errors, ...events.failed, ...events.bad])].slice(0, 6);
    const blank = info.text < 30 && info.canvases === 0 && info.images === 0;
    const errorText = /加载失败|not found|404|无法打开|初始化失败|Error loading/i.test(info.snippet);
    if (issues.length || blank || errorText) {
      problems.push({ id: course.id, subject: course.subject, url, blank, errorText, text: info.text, canvases: info.canvases, issues });
      console.log('✗', course.subject, course.id, blank ? '[blank]' : '', issues[0] || '');
    } else {
      console.log('·', course.id);
    }
  }
} finally {
  await cdp.close();
}

console.log('\nchecked', courses.length, 'problems', problems.length);
if (problems.length) {
  fs.writeFileSync('work/course-audit.json', JSON.stringify(problems, null, 2));
  console.log('saved work/course-audit.json');
}
