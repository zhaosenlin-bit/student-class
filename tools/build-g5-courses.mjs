/* Build all sixteen Grade-5 3D courseware documents and their covers.
 *
 *   node tools/build-g5-courses.mjs
 *
 * Sources (tools/g5-templates/):
 *   engine3d.js   inline perspective renderer (canvas 2D, no libraries)
 *   lessons.js    model / 3D scene / sliders / quiz for 15 lessons
 *   shell.html    shared 3D lesson shell (DOM, camera, handshake)
 *   hub3d.html    science experiment centre (rotating stage + 7 cards)
 * Output:
 *   mirror/leqixiang/courseware/<id>.html          16 self-contained pages
 *   mirror/xbjiaoyu/assets/images/<id>.svg        16 matching covers
 * The catalogue is refreshed separately by tools/register-g5-courses.mjs.
 * The old 2D templates (math.html / science.html / science-hub.html) are kept
 * for reference but are no longer part of the build.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TPL = path.join(ROOT, 'tools', 'g5-templates');
const CW = path.join(ROOT, 'mirror', 'leqixiang', 'courseware');
const IMG = path.join(ROOT, 'mirror', 'xbjiaoyu', 'assets', 'images');

const read = (f) => fs.readFileSync(path.join(TPL, f), 'utf8');
const ENGINE = read('engine3d.js').replace(/<\/script>/gi, '<\\/script>');
const LESSON_SRC = read('lessons.js').replace(/<\/script>/gi, '<\\/script>');
const SHELL = read('shell.html');
const HUB = read('hub3d.html');

/* lessons.js is a plain browser script; running it in a sandbox gives us the
 * authoritative id/title/fig/corner/aria/hint/back list without duplicating it. */
function loadLessons() {
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(LESSON_SRC, sandbox, { filename: 'lessons.js' });
  return sandbox.window.G5_LESSONS;
}
const LESSONS = loadLessons();
const HUB_ID = 'lq-science-g5-units';

function fill(tpl, vars) {
  const out = tpl.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) =>
    Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : m);
  const left = out.match(/\{\{[A-Z_]+\}\}/);
  if (left) throw new Error(`unfilled template token: ${left[0]}`);
  return out;
}
const inline = (f) => ({ ENGINE, LESSONS: LESSON_SRC, ...f });

/* ---------- 15 lesson pages ---------- */
const jobs = [];
for (const id of Object.keys(LESSONS)) {
  const L = LESSONS[id];
  const back = L.back
    ? `<a class="back" href="${L.back}">← 返回${L.subject === '数学' ? '面积合集' : '实验中心'}</a>`
    : '';
  jobs.push({
    id,
    html: fill(SHELL, inline({
      TITLE: L.title, FIG: L.fig, HINT: L.hint, ARIA: L.aria,
      CORNER: L.corner, ACTIVE: id, BACKHTML: back,
    })),
  });
}
/* ---------- experiment centre ---------- */
jobs.push({ id: HUB_ID, html: fill(HUB, inline({})) });

/* ---------- covers: realistic instruments on an isometric lab bench ---------- */
const COVER_DEFS = `<defs>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c69a"/><stop offset="1" stop-color="#a9824f"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f6f4"/><stop offset=".5" stop-color="#c7d2ca"/><stop offset="1" stop-color="#97a79c"/></linearGradient>
  <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7e8c85"/><stop offset="1" stop-color="#39463f"/></linearGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".5" stop-color="#e2f1f2" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity=".7"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfeaf0"/><stop offset="1" stop-color="#89bccb"/></linearGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe9a3" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></linearGradient>
  <linearGradient id="soil1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecdfc2"/><stop offset="1" stop-color="#d7c097"/></linearGradient>
  <linearGradient id="soil2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9bd91"/><stop offset="1" stop-color="#bd9566"/></linearGradient>
  <linearGradient id="soil3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c09a6e"/><stop offset="1" stop-color="#976f47"/></linearGradient>
  <radialGradient id="brass" cx=".35" cy=".3"><stop offset="0" stop-color="#fff4cd"/><stop offset=".5" stop-color="#d7ad52"/><stop offset="1" stop-color="#8c6520"/></radialGradient>
  <radialGradient id="lamp"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff2b0" stop-opacity="0"/></radialGradient>
  <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d6e5"/><stop offset="1" stop-color="#5e9fbb"/></linearGradient>
  <linearGradient id="blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9eff3"/><stop offset="1" stop-color="#a9d2dc"/></linearGradient>
  <linearGradient id="orange" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe3c1"/><stop offset="1" stop-color="#efb979"/></linearGradient>
  <linearGradient id="purple" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7e0f7"/><stop offset="1" stop-color="#c4b7e8"/></linearGradient>
  <linearGradient id="green3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9efdd"/><stop offset="1" stop-color="#8fc6a1"/></linearGradient>
  <linearGradient id="fishO" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd09a"/><stop offset="1" stop-color="#e1914c"/></linearGradient>
  <linearGradient id="fishR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8b3ae"/><stop offset="1" stop-color="#b97070"/></linearGradient>
  <pattern id="graph" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M 18 0 L 0 0 0 18" fill="none" stroke="#d7e2df" stroke-width=".7"/></pattern>
  <pattern id="gravel" width="20" height="14" patternUnits="userSpaceOnUse"><rect width="20" height="14" fill="#d9c9a7"/><circle cx="5" cy="4" r="2" fill="#b9a17b"/><circle cx="14" cy="10" r="2.4" fill="#c8b18c"/></pattern>
  <filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#2c4032" flood-opacity=".22"/></filter>
</defs>`;

/* Isometric cube used as the shared "3D" badge + a few on each cover. */
function cube(x, y, s, top, left, right) {
  const w = s, h = s * 0.5;
  return `<g><polygon points="${x},${y} ${x + w},${y - h} ${x + 2 * w},${y} ${x + w},${y + h}" fill="${top}"/>
    <polygon points="${x},${y} ${x + w},${y + h} ${x + w},${y + h + s * 0.8} ${x},${y + s * 0.8}" fill="${left}"/>
    <polygon points="${x + w},${y + h} ${x + 2 * w},${y} ${x + 2 * w},${y + s * 0.8} ${x + w},${y + h + s * 0.8}" fill="${right}"/></g>`;
}

const PAPER = (inner, note) => `<g filter="url(#sh)"><rect x="6" y="14" width="408" height="122" rx="6" fill="#fffdf6" stroke="#dcd6c7"/></g>
  <rect x="6" y="14" width="408" height="122" rx="6" fill="url(#graph)"/>${inner}
  <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#7d807c">${note}</text>`;

const ART = {
  'lq-math-g5-polygon-area': PAPER(
    `<polygon points="24,118 118,118 142,40 48,40" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.4"/>
     <polygon points="160,118 254,118 207,40" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.4"/>
     <polygon points="270,118 392,118 366,40 296,40" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.4"/>
     <rect x="404" y="76" width="12" height="42" fill="url(#orange)" stroke="#c9752f" stroke-width="2"/>
     <polygon points="404,76 416,30 428,76" fill="url(#orange)" stroke="#c9752f" stroke-width="2"/>`,
    '1 格 = 1 cm · 3D 纸片剪一剪，拼一拼'),

  'lq-g5-math-para': PAPER(
    `<polygon points="30,118 180,118 220,40 70,40" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.6"/>
     <polygon points="30,118 70,118 70,40" fill="url(#orange)" stroke="#c9752f" stroke-width="2.4"/>
     <path d="M 238 80 L 278 80" stroke="#c9752f" stroke-width="3"/><polygon points="282,80 300,68 300,92" fill="#c9752f"/>
     <rect x="312" y="40" width="112" height="78" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.6"/>
     <rect x="312" y="40" width="40" height="78" fill="url(#orange)" stroke="#c9752f" stroke-width="2.2"/>`,
    '沿高剪下三角片 → 平移 b → 长方形'),

  'lq-g5-math-tri': PAPER(
    `<polygon points="24,118 174,118 99,36" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.6"/>
     <polygon points="99,36 174,118 249,36" fill="url(#purple)" stroke="#6b5ca5" stroke-width="2.4" stroke-dasharray="6 4"/>
     <path d="M 266 78 L 304 78" stroke="#c9752f" stroke-width="3"/><polygon points="308,78 326,66 326,90" fill="#c9752f"/>
     <polygon points="336,118 424,118 462,36 374,36" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.2" opacity=".85"/>`,
    '两个全等三角形 → 平行四边形'),

  'lq-g5-math-trap': PAPER(
    `<polygon points="26,118 176,118 146,40 56,40" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.6"/>
     <polygon points="146,40 176,118 236,40 206,40" fill="url(#purple)" stroke="#6b5ca5" stroke-width="2.2" stroke-dasharray="6 4"/>
     <path d="M 252 78 L 288 78" stroke="#c9752f" stroke-width="3"/><polygon points="292,78 310,66 310,90" fill="#c9752f"/>
     <polygon points="326,118 424,118 400,40 350,40" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.2"/>`,
    '上底 a · 下底 b · 高 h'),

  'lq-g5-math-combo': PAPER(
    `<rect x="30" y="72" width="140" height="60" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.6"/>
     <polygon points="30,72 100,28 170,72" fill="url(#orange)" stroke="#c9752f" stroke-width="2.6"/>
     <line x1="30" y1="72" x2="170" y2="72" stroke="#c9752f" stroke-width="1.8" stroke-dasharray="6 5"/>
     <path d="M 196 80 L 236 80" stroke="#c9752f" stroke-width="3"/><polygon points="240,80 258,68 258,92" fill="#c9752f"/>
     <rect x="272" y="72" width="88" height="60" fill="url(#blue)" stroke="#1d6f85" stroke-width="2.2"/>
     <polygon points="368,72 412,28 456,72" fill="url(#orange)" stroke="#c9752f" stroke-width="2.2"/>`,
    '沿屋檐画分割线 → 分别求再相加'),

  'lq-g5-sci-light': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f4f9f4"/>
    <polygon points="86,118 344,50 344,132 86,132" fill="url(#beam)"/>
    <circle cx="86" cy="118" r="28" fill="url(#lamp)"/>
    <rect x="30" y="106" width="50" height="24" rx="7" fill="url(#dark)"/>
    <path d="M 80 104 L 94 110 L 94 126 L 80 132 Z" fill="url(#dark)"/>
    <ellipse cx="94" cy="118" rx="5" ry="9" fill="#e8c85a" stroke="#a37f1e"/>
    <rect x="192" y="72" width="16" height="60" rx="2" fill="url(#wood)" stroke="#8a663a"/>
    <rect x="344" y="34" width="12" height="98" fill="#fff" stroke="#9aa99d" stroke-width="1.5"/>
    <rect x="356" y="52" width="26" height="80" fill="#2a3a30" opacity=".62"/>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#75877a">手电筒 · 木块 · 白屏 · 卷尺（3D）</text>`,

  'lq-g5-sci-time': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f4f9f4"/>
    <rect x="70" y="24" width="180" height="11" rx="4" fill="url(#wood)"/>
    <rect x="84" y="35" width="10" height="98" rx="3" fill="url(#wood)"/>
    <rect x="226" y="35" width="10" height="98" rx="3" fill="url(#wood)"/>
    <rect x="68" y="132" width="184" height="8" rx="3" fill="url(#wood)"/>
    <path d="M 106 112 A 88 88 0 0 0 282 112" fill="none" stroke="#c3d3c5" stroke-width="1.3" stroke-dasharray="4 5"/>
    <line x1="160" y1="30" x2="192" y2="106" stroke="#6f7a72" stroke-width="1.8"/>
    <circle cx="192" cy="106" r="15" fill="url(#brass)" stroke="#7b5a1e" filter="url(#sh)"/>
    <rect x="240" y="28" width="13" height="78" rx="3" fill="url(#metal)" stroke="#9aa6a0"/>
    <circle cx="354" cy="80" r="42" fill="url(#metal)" stroke="#8e9a93" stroke-width="2" filter="url(#sh)"/>
    <circle cx="354" cy="80" r="34" fill="#fbfdf9" stroke="#cbd8ce"/>
    <line x1="354" y1="80" x2="372" y2="58" stroke="#2f7d68" stroke-width="2.4" stroke-linecap="round"/>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#75877a">木架单摆 · 秒表 · 钢尺（3D）</text>`,

  'lq-g5-sci-earth': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#eef5f7"/>
    <g fill="#dfe9ee" stroke="#b9cbd3"><ellipse cx="196" cy="30" rx="48" ry="13"/><ellipse cx="230" cy="26" rx="34" ry="15"/></g>
    <rect x="20" y="58" width="312" height="22" fill="url(#soil1)" stroke="#a8906d"/>
    <rect x="20" y="80" width="312" height="22" fill="url(#soil2)" stroke="#a8906d"/>
    <rect x="20" y="102" width="312" height="22" fill="url(#soil3)" stroke="#a8906d"/>
    <polygon points="140,58 178,108 216,58" fill="#eef5ee" stroke="#9c8762" stroke-width="1.2"/>
    <path d="M 174 106 Q 164 126 172 136 L 186 136 Q 192 124 182 106 Z" fill="url(#river)" opacity=".9"/>
    <g stroke="#78aed2" stroke-width="1.8" stroke-linecap="round"><line x1="152" y1="38" x2="147" y2="52"/><line x1="176" y1="36" x2="171" y2="50"/><line x1="200" y1="38" x2="195" y2="52"/></g>
    <rect x="356" y="58" width="32" height="70" rx="4" fill="url(#glass)" stroke="#9fbec4" stroke-width="1.4"/>
    <rect x="359" y="90" width="26" height="36" fill="url(#river)" opacity=".85"/>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#5c4a31">分层岩层 · 雨量计 · 毫米刻度（3D）</text>`,

  'lq-g5-sci-eco': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f1f9f8"/>
    <rect x="64" y="20" width="248" height="118" rx="18" fill="url(#glass)" stroke="#9fbec4" stroke-width="2"/>
    <rect x="72" y="52" width="232" height="78" rx="9" fill="url(#water)"/>
    <rect x="72" y="122" width="232" height="11" rx="5" fill="url(#gravel)"/>
    <rect x="80" y="30" width="7" height="100" rx="3" fill="#fff" opacity=".38"/>
    <rect x="158" y="14" width="60" height="9" rx="3" fill="url(#metal)" stroke="#a7b5ac"/>
    <g stroke="#2f7a4b" stroke-width="2.3" fill="none"><path d="M 100 122 Q 88 92 104 68"/><path d="M 140 122 Q 130 88 144 64"/><path d="M 180 122 Q 172 94 184 70"/></g>
    <g fill="#4a9b60"><ellipse cx="94" cy="98" rx="6" ry="3"/><ellipse cx="134" cy="92" rx="6" ry="3"/><ellipse cx="178" cy="96" rx="6" ry="3"/></g>
    <g fill="url(#fishO)" stroke="#b3763c"><ellipse cx="120" cy="82" rx="11" ry="6"/><polygon points="109,82 101,76 101,88"/></g>
    <g fill="url(#fishR)" stroke="#965858"><ellipse cx="238" cy="112" rx="17" ry="9"/><polygon points="221,112 210,104 210,120"/></g>
    <rect x="340" y="44" width="38" height="72" rx="6" fill="url(#metal)" stroke="#9aa6a0"/>
    <rect x="346" y="54" width="26" height="26" rx="3" fill="#d7ecdc" stroke="#a9c3b2"/>
    <text x="359" y="72" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" fill="#174a38">1.5</text>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#75877a">玻璃生态瓶 · 溶氧仪 mg/L（3D）</text>`,

  /* ---- six new lessons ---- */
  'lq-g5-math-box': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f2f7f5"/>
    ${cube(28, 74, 30, '#e3f0f4', '#a9d2dc', '#7fb0c1')}${cube(88, 74, 30, '#e3f0f4', '#a9d2dc', '#7fb0c1')}
    ${cube(28, 32, 30, '#e3f0f4', '#a9d2dc', '#7fb0c1')}${cube(88, 32, 30, '#e3f0f4', '#a9d2dc', '#7fb0c1')}
    ${cube(148, 116, 30, '#fbe3c1', '#efb979', '#d79b53')}${cube(208, 116, 30, '#fbe3c1', '#efb979', '#d79b53')}
    ${cube(148, 74, 30, '#fbe3c1', '#efb979', '#d79b53')}${cube(208, 74, 30, '#fbe3c1', '#efb979', '#d79b53')}
    <line x1="286" y1="112" x2="342" y2="112" stroke="#c9752f" stroke-width="2"/><text x="350" y="116" font-family="ui-monospace,monospace" font-size="11" fill="#a35b23">a</text>
    <line x1="286" y1="112" x2="286" y2="46" stroke="#c9752f" stroke-width="2"/><text x="268" y="46" font-family="ui-monospace,monospace" font-size="11" fill="#a35b23">c</text>
    <line x1="286" y1="112" x2="252" y2="94" stroke="#c9752f" stroke-width="2"/><text x="238" y="92" font-family="ui-monospace,monospace" font-size="11" fill="#a35b23">b</text>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#7d807c">1 cm³ 单位方块堆成长方体 · 可旋转数层</text>`,

  'lq-g5-math-factor': `<g filter="url(#sh)"><rect x="6" y="14" width="408" height="122" rx="6" fill="#fffdf6" stroke="#dcd6c7"/></g>
    <g fill="url(#blue)" stroke="#1d6f85" stroke-width="1.4">${Array.from({ length: 3 }, (_, r) =>
      Array.from({ length: 4 }, (_, c) => `<rect x="${34 + c * 34}" y="${30 + r * 30}" width="26" height="22" rx="3"/>`).join('')).join('')}</g>
    <path d="M 196 78 L 236 78" stroke="#c9752f" stroke-width="3"/><polygon points="240,78 258,66 258,90" fill="#c9752f"/>
    <g fill="url(#green3)" stroke="#2f7d68" stroke-width="1.4">${Array.from({ length: 2 }, (_, r) =>
      Array.from({ length: 6 }, (_, c) => `<rect x="${272 + c * 24}" y="${40 + r * 34}" width="19" height="27" rx="3"/>`).join('')).join('')}</g>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#7d807c">12 = 3 × 4 = 2 × 6 · 方块阵列找因数对</text>`,

  'lq-g5-math-frac': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f7f3ec"/>
    <ellipse cx="132" cy="78" rx="66" ry="50" fill="url(#wood)" stroke="#8a663a" stroke-width="1.6"/>
    <ellipse cx="132" cy="70" rx="66" ry="50" fill="#fff6e2" stroke="#c9a878" stroke-width="1.6"/>
    <path d="M 132 70 L 198 70 A 66 50 0 0 1 132 120 Z" fill="url(#orange)" stroke="#c9752f" stroke-width="2"/>
    <path d="M 132 70 L 132 20 A 66 50 0 0 1 198 70 Z" fill="url(#orange)" stroke="#c9752f" stroke-width="2" opacity=".55"/>
    <g stroke="#c9a878" stroke-width="1.2"><line x1="66" y1="70" x2="198" y2="70"/><line x1="132" y1="20" x2="132" y2="120"/>
      <line x1="85" y1="35" x2="179" y2="105"/><line x1="179" y1="35" x2="85" y2="105"/></g>
    ${cube(268, 62, 26, '#fbe3c1', '#efb979', '#d79b53')}${cube(320, 62, 26, '#fbe3c1', '#efb979', '#d79b53')}
    <text x="270" y="126" font-family="ui-monospace,monospace" font-size="12" fill="#a35b23">k / n = 3 / 8 = 37.5 %</text>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#7d807c">把一个整体平均分成 n 份，取走 k 份</text>`,

  'lq-g5-sci-heat': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f6f4ee"/>
    <rect x="46" y="104" width="100" height="12" rx="3" fill="url(#metal)"/>
    <path d="M 78 104 L 66 74 L 110 74 Z" fill="url(#dark)"/>
    <polygon points="88,74 96,50 104,74" fill="#e8943d"/><polygon points="92,72 96,56 100,72" fill="#ffe08a"/>
    <rect x="60" y="42" width="72" height="8" rx="2" fill="url(#metal)"/>
    <path d="M 138 34 L 138 50 L 208 50 L 208 34" fill="none" stroke="#9aa6a0" stroke-width="3"/>
    <rect x="158" y="50" width="80" height="62" rx="4" fill="url(#glass)" stroke="#9fbec4" stroke-width="1.6"/>
    <rect x="161" y="74" width="74" height="35" rx="3" fill="url(#water)" opacity=".9"/>
    <rect x="272" y="24" width="22" height="102" rx="4" fill="#eef2ea" stroke="#b7c3bc" stroke-width="1.4"/>
    <rect x="278" y="52" width="10" height="68" fill="#c9736a"/>
    <ellipse cx="283" cy="122" rx="9" ry="7" fill="#c9736a"/>
    <g stroke="#8b9a8e" stroke-width="1"><line x1="294" y1="34" x2="302" y2="34"/><line x1="294" y1="56" x2="302" y2="56"/><line x1="294" y1="78" x2="302" y2="78"/><line x1="294" y1="100" x2="302" y2="100"/></g>
    <text x="322" y="72" font-family="ui-monospace,monospace" font-size="13" fill="#b0503c">°C</text>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#75877a">酒精灯 · 烧杯 · 温度计液柱（3D）</text>`,

  'lq-g5-sci-elec': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f2f7f2"/>
    <rect x="24" y="96" width="372" height="10" rx="3" fill="#e2ece2"/>
    <path d="M 70 96 L 70 44 L 340 44 L 340 96" fill="none" stroke="#d07a3c" stroke-width="3"/>
    <rect x="52" y="76" width="42" height="28" rx="4" fill="url(#dark)"/><rect x="68" y="70" width="14" height="7" rx="2" fill="url(#brass)"/>
    <rect x="160" y="86" width="34" height="10" rx="3" fill="url(#metal)"/>
    <line x1="178" y1="86" x2="196" y2="70" stroke="#8b9a8e" stroke-width="3"/>
    <circle cx="248" cy="56" r="24" fill="url(#brass)" opacity=".35"/>
    <circle cx="248" cy="56" r="20" fill="#ffe49a" stroke="#d7ad52" stroke-width="2"/>
    <rect x="238" y="76" width="20" height="14" rx="2" fill="url(#metal)"/>
    <circle cx="324" cy="86" r="16" fill="url(#metal)" stroke="#8e9a93" stroke-width="2"/>
    <line x1="324" y1="86" x2="334" y2="76" stroke="#2f7d68" stroke-width="2"/>
    <text x="52" y="124" font-family="ui-monospace,monospace" font-size="11" fill="#a35b23">U</text>
    <text x="240" y="112" font-family="ui-monospace,monospace" font-size="11" fill="#a35b23">I = U / R</text>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#75877a">电池 · 开关 · 灯泡 · 电流表（3D）</text>`,

  'lq-g5-sci-float': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#eef6f7"/>
    <path d="M 40 40 L 40 124 L 292 124 L 292 40" fill="none" stroke="#9fbec4" stroke-width="3"/>
    <rect x="42" y="62" width="248" height="60" fill="url(#water)" opacity=".8"/>
    <line x1="42" y1="62" x2="290" y2="62" stroke="#7fb9cf" stroke-width="2"/>
    ${cube(90, 74, 22, '#f0dcb4', '#c9a06a', '#a87f4a')}
    ${cube(190, 100, 22, '#dce7e8', '#7d8b92', '#5e6d73')}
    <rect x="336" y="24" width="12" height="84" rx="3" fill="url(#metal)"/>
    <line x1="342" y1="34" x2="342" y2="94" stroke="#8b9a8e" stroke-width="1.5"/>
    <circle cx="342" cy="108" r="9" fill="none" stroke="#8b9a8e" stroke-width="2"/>
    <text x="356" y="70" font-family="ui-monospace,monospace" font-size="11" fill="#1d6f85">N</text>
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#75877a">水槽 · 弹簧秤 · ρ物 与 ρ液（3D）</text>`,

  'lq-science-g5-units': `<rect x="6" y="14" width="408" height="122" rx="6" fill="#f2f8f3"/>
    ${cube(20, 68, 22, '#fbe3c1', '#efb979', '#d79b53')}${cube(78, 68, 22, '#e7e0f7', '#c4b7e8', '#9a8ac4')}
    ${cube(136, 68, 22, '#d9eff3', '#a9d2dc', '#7fb0c1')}${cube(194, 68, 22, '#d9efdd', '#8fc6a1', '#4f9c68')}
    ${cube(252, 68, 22, '#fbe3c1', '#efb979', '#d79b53')}${cube(310, 68, 22, '#e7e0f7', '#c4b7e8', '#9a8ac4')}
    ${cube(368, 68, 22, '#d9eff3', '#a9d2dc', '#7fb0c1')}
    <text x="12" y="158" font-family="ui-monospace,monospace" font-size="11" fill="#75877a">实验中心 · 7 个独立 3D 实验</text>`,
};

const COVER_META = {
  'lq-math-g5-polygon-area': { subject: '数学', name: '多边形的面积', formula: 'S = b×h · b×h÷2 · (a+b)×h÷2' },
  'lq-science-g5-units': { subject: '科学', name: '3D 实验中心', formula: '7 个独立 3D 实验 · 可拖动旋转' },
  'lq-g5-math-para': { subject: '数学', name: '平行四边形的面积', formula: 'S = b × h' },
  'lq-g5-math-tri': { subject: '数学', name: '三角形的面积', formula: 'S = b × h ÷ 2' },
  'lq-g5-math-trap': { subject: '数学', name: '梯形的面积', formula: 'S = (a + b) × h ÷ 2' },
  'lq-g5-math-combo': { subject: '数学', name: '组合图形的面积', formula: 'S = 长方形 + 三角形' },
  'lq-g5-math-box': { subject: '数学', name: '长方体与正方体', formula: 'V = a × b × c · cm³' },
  'lq-g5-math-factor': { subject: '数学', name: '因数与倍数', formula: '行数 × 列数 = n · 质数判定' },
  'lq-g5-math-frac': { subject: '数学', name: '分数的意义', formula: 'k / n = 小数 = 百分数' },
  'lq-g5-sci-light': { subject: '科学', name: '光与影', formula: '影子高 = 物高 × (d₁+d₂) ÷ d₁' },
  'lq-g5-sci-time': { subject: '科学', name: '计量时间（摆）', formula: 'T = 2π√(L/g)' },
  'lq-g5-sci-earth': { subject: '科学', name: '地球表面的变化', formula: '侵蚀深度 ≈ 0.8 mm/年 × 雨量 × 年数' },
  'lq-g5-sci-eco': { subject: '科学', name: '生物与环境', formula: '溶氧 = 2×水草 − (小鱼 + 1.5×大鱼)' },
  'lq-g5-sci-heat': { subject: '科学', name: '热与温度', formula: '水温 = 20 + 火力 × 时间 × 2.4 °C' },
  'lq-g5-sci-elec': { subject: '科学', name: '简单电路', formula: 'I = U ÷ R · P = I²R' },
  'lq-g5-sci-float': { subject: '科学', name: '沉浮与浮力', formula: 'F浮 = ρ液 · g · V排' },
};

function cover(id) {
  const c = COVER_META[id];
  const art = ART[id];
  if (!c) throw new Error(`cover meta missing: ${id}`);
  if (!art) throw new Error(`cover art missing: ${id}`);
  const math = c.subject === '数学';
  const bg = math ? '#eef4f5' : '#edf5ee';
  const panel = math ? '#cddde1' : '#cfe2d6';
  const accent = math ? '#12566a' : '#205a4b';
  const cleaned = art.replace(/<text x="12" y="158"[^>]*>[^<]*<\/text>/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
  ${COVER_DEFS}
  <rect width="480" height="300" rx="18" fill="${bg}"/>
  <rect x="18" y="18" width="444" height="264" rx="12" fill="#fffdf9" stroke="${panel}" stroke-width="2"/>
  <text x="38" y="54" font-family="ui-monospace,Consolas,monospace" font-size="12" fill="#7c838a" letter-spacing="2">${math ? 'FIG 1 · 五年级数学' : 'FIG 2 · 五年级科学'}</text>
  <text x="38" y="88" font-family="system-ui,'Microsoft YaHei',sans-serif" font-size="25" font-weight="700" fill="${accent}">${c.name}</text>
  <text x="38" y="110" font-family="ui-monospace,Consolas,monospace" font-size="11" fill="#5b6769">3D 交互实验 · 拖动旋转 / 滚轮缩放</text>
  <g transform="translate(24,112)">${cleaned}</g>
  <g transform="translate(392,32)">${cube(0, 12, 13, '#fbe3c1', '#efb979', '#d79b53')}
    <text x="13" y="48" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="13" font-weight="700" fill="${accent}">3D</text></g>
  <text x="38" y="268" font-family="ui-monospace,Consolas,monospace" font-size="12" fill="${accent}">${c.formula}</text>
</svg>
`;
}

/* ---------- write ---------- */
for (const j of jobs) {
  fs.writeFileSync(path.join(CW, `${j.id}.html`), j.html);
  console.log(`${j.id}.html  ${j.html.length}B`);
}
for (const id of Object.keys(COVER_META)) {
  fs.writeFileSync(path.join(IMG, `${id}.svg`), cover(id));
}
console.log(`generated ${jobs.length} 3D lessons + ${Object.keys(COVER_META).length} covers`);
