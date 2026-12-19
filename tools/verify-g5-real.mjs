/* Static + model/scene checks for the sixteen Grade-5 3D lessons.
 *   node tools/verify-g5-real.mjs
 * The old checks targeted the 2D SVG stage; this version validates the canvas
 * 3D stage, the lesson registry, the model outputs and every generated face.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TPL = path.join(ROOT, 'tools', 'g5-templates');
const CW = path.join(ROOT, 'mirror', 'leqixiang', 'courseware');
const IMG = path.join(ROOT, 'mirror', 'xbjiaoyu', 'assets', 'images');
const CAT = path.join(ROOT, 'mirror', 'leqixiang', 'catalog.json');
const HUB = 'lq-science-g5-units';

const ENGINE = fs.readFileSync(path.join(TPL, 'engine3d.js'), 'utf8');
const LESSON_SRC = fs.readFileSync(path.join(TPL, 'lessons.js'), 'utf8');
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(ENGINE, sandbox, { filename: 'engine3d.js' });
vm.runInContext(LESSON_SRC, sandbox, { filename: 'lessons.js' });
const LESSONS = sandbox.window.G5_LESSONS;
const Builder = sandbox.window.G5V.Builder;
const rigItems = sandbox.window.G5V.rig;
const rigOmega = sandbox.window.G5V.omega;

const IDS = [...Object.keys(LESSONS), HUB];
const problems = [];
const note = (id, msg) => problems.push(`${id}: ${msg}`);
const DIRTY = /NaN|undefined|Infinity/;

/* ---------- static checks on the generated pages ---------- */
for (const id of IDS) {
  const file = path.join(CW, `${id}.html`);
  if (!fs.existsSync(file)) { note(id, 'HTML missing'); continue; }
  const html = fs.readFileSync(file, 'utf8');

  if (/\{\{[A-Z_]+\}\}/.test(html)) note(id, 'unfilled template token');
  if (!html.includes('xiaobai:courseware-startup')) note(id, 'handshake missing');
  if (/localStorage|sessionStorage|document\.cookie/.test(html)) note(id, 'forbidden storage API');
  if (/\bfetch\s*\(/.test(html)) note(id, 'fetch() not allowed');
  if (/<(script|link|img)[^>]+(src|href)\s*=\s*["']https?:/i.test(html)) note(id, 'external CDN reference');
  if (!/<canvas\b/.test(html)) note(id, 'no 3D canvas stage');
  if (!html.includes('G5V.mount')) note(id, '3D renderer not mounted');
  if (!html.includes('G5_LESSONS')) note(id, 'lesson registry missing');
  if (id !== HUB && !html.includes(`G5_LESSONS['${id}']`)) note(id, 'ACTIVE id mismatch');
  if (/id="scene"|id="shape"/.test(html)) note(id, 'old 2D SVG stage still present');

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (scripts.length !== 3) note(id, `expected 3 inline scripts, got ${scripts.length}`);
  scripts.forEach((src, i) => {
    try { new Function(src); } catch (e) { note(id, `script ${i} syntax: ${e.message}`); }
  });

  if (id === HUB) {
    if (html.includes('id="units"')) note(id, 'old unit tab bar still present');
    if (!html.includes('id="heroCv"')) note(id, 'rotating hero stage missing');
    /* the hrefs are built at runtime from the CARDS array, so count the ids */
    const cardIds = (html.match(/id:'lq-g5-sci-[a-z]+'/g) || []).length;
    if (cardIds !== 7) note(id, `hub cards != 7 (got ${cardIds})`);
    for (const b of ['heroAssembled', 'heroXray', 'heroExplode']) {
      if (!html.includes(`id="${b}"`)) note(id, `missing ${b} view button`);
    }
    if (!html.includes('机械层 · 零件剖视')) note(id, 'mechanical-layer note missing');
  } else {
    for (const b of ['btnAssembled', 'btnXray', 'btnExplode', 'flow', 'fMech', 'modeTag']) {
      if (!html.includes(`id="${b}"`)) note(id, `missing ${b}`);
    }
    if (!html.includes('工位流水线')) note(id, 'process line missing');
    if (!html.includes('机械层 · 计算依据')) note(id, 'mech rationale card missing');
    if (!LESSONS[id].back && html.includes('class="back"')) {
      note(id, 'unexpected back link on the collection');
    }
  }

  const cover = path.join(IMG, `${id}.svg`);
  if (!fs.existsSync(cover)) note(id, 'cover missing');
  else {
    const svg = fs.readFileSync(cover, 'utf8');
    if (!svg.startsWith('<svg') || !svg.includes('</svg>')) note(id, 'cover malformed');
    if (/&(?!amp;|lt;|gt;|quot;|#)/.test(svg)) note(id, 'cover has unescaped &');
    if (!svg.includes('<linearGradient') || !svg.includes('>3D<')) note(id, 'cover not 3D styled');
  }
}

/* ---------- model / scene / quiz over every state combination ---------- */
let states = 0, faces = 0, rigStates = 0, rigFaces = 0;
for (const id of Object.keys(LESSONS)) {
  const L = LESSONS[id];
  const st0 = {};
  for (const k in L.state) st0[k] = L.state[k];

  const ds = L.sliders(st0);
  if (!Array.isArray(ds) || !ds.length) note(id, 'no sliders');
  for (const d of ds) {
    if (!(d[2] < d[3])) note(id, `slider ${d[0]} min>=max`);
    if (!(d[0] in st0)) note(id, `slider ${d[0]} not in state`);
  }

  /* each slider at min, max and default -> up to 3^n combinations */
  const axes = ds.map((d) => [d[2], d[3], st0[d[0]]]);
  const combos = axes.reduce((acc, vals) => {
    const out = [];
    for (const a of acc) for (const v of vals) out.push([...a, v]);
    return out;
  }, [[]]);

  for (const combo of combos) {
    const st = { ...st0 };
    ds.forEach((d, i) => { st[d[0]] = combo[i]; });
    for (let step = 0; step < 4; step++) {
      st.step = step;
      st.t = step >= 2 ? 0.55 : 0;
      for (const clock of [0, 1.7, 8.3]) {
        st.clock = clock;
        states++;
        let m;
        try { m = L.model(st); } catch (e) { note(id, `model threw (${JSON.stringify(combo)} step ${step}): ${e.message}`); continue; }
        for (const field of ['key', 'value', 'unit', 'lead', 'eq', 'why', 'real', 'stamp']) {
          if (m[field] == null) note(id, `model.${field} missing`);
          else if (DIRTY.test(String(m[field]))) note(id, `model.${field} = ${m[field]}`);
        }
        if (!Array.isArray(m.rows) || m.rows.length < 2) note(id, 'model.rows too short');
        else for (const r of m.rows) if (DIRTY.test(String(r[0])) || DIRTY.test(String(r[1]))) note(id, `row dirty: ${r}`);
        if (!isFinite(Number(String(m.value).replace(/[^\d.\-]/g, '')))) note(id, `model.value not numeric: ${m.value}`);

        let b;
        try { b = new Builder(); L.scene(st, m, b); }
        catch (e) { note(id, `scene threw (${JSON.stringify(combo)} step ${step} clock ${clock}): ${e.message}`); continue; }
        if (!b.items.length) note(id, 'scene produced no faces');
        faces += b.items.length;
        for (const it of b.items) {
          for (const p of it.p) for (const n of p) {
            if (!isFinite(n)) { note(id, `non-finite vertex ${n} in ${it.k}`); break; }
          }
          if (!Array.isArray(it.c) || it.c.length !== 3 || it.c.some((n) => !isFinite(n))) note(id, `bad colour in ${it.k}`);
          if (it.s != null && DIRTY.test(String(it.s))) note(id, `label dirty: ${it.s}`);
          if (it.o != null && (!isFinite(it.o) || it.o < 0 || it.o > 1)) note(id, `bad opacity ${it.o}`);
        }
      }
    }
  }

  for (let i = 0; i < 40; i++) {
    let q;
    try { q = L.quiz(st0); } catch (e) { note(id, `quiz threw: ${e.message}`); break; }
    if (!Array.isArray(q.opts) || q.opts.length !== 4) note(id, `quiz opts = ${q.opts && q.opts.length}`);
    else if (q.opts.some((v) => !isFinite(v))) note(id, 'quiz option not finite');
    if (!isFinite(q.right)) note(id, `quiz right = ${q.right}`);
    if (DIRTY.test(String(q.q))) note(id, 'quiz question dirty');
  }
}

/* ---------- shared mechanical layer (anatomy / machine / factory craft) ---------- */
if (typeof rigItems !== 'function' || typeof rigOmega !== 'function') {
  problems.push('engine: G5V.rig / G5V.omega not exported');
} else {
  const steps = ['准备', '操作', '读数', '结论'];
  for (const value of ['0', '0.8', '24', '-3.6']) {
    for (let step = 0; step < 4; step++) {
      for (const clock of [0, 1.7, 8.3]) {
        const v = { meta: { value, unit: 'cm²', key: 'S', step, steps }, clock, mode: 'assembled' };
        const w = rigOmega(v);
        if (!isFinite(w) || w < 0.35 || w > 2.1) problems.push(`engine: omega out of range (${w})`);
        const b = new Builder();
        try { rigItems(b, v); } catch (e) { problems.push(`engine: rig threw: ${e.message}`); continue; }
        rigStates++; rigFaces += b.items.length;
        if (b.items.length < 200) problems.push(`engine: rig has only ${b.items.length} parts`);
        for (const it of b.items) {
          for (const p of it.p) for (const n of p) if (!isFinite(n)) problems.push('engine: rig vertex not finite');
          if (it.s != null && DIRTY.test(String(it.s))) problems.push(`engine: rig label dirty: ${it.s}`);
          if (it.o != null && (!isFinite(it.o) || it.o < 0 || it.o > 1)) problems.push('engine: rig opacity bad');
        }
      }
    }
  }
  const w0 = rigOmega({ meta: { value: '0' } });
  const wBig = rigOmega({ meta: { value: '24' } });
  if (!(wBig > w0)) problems.push('engine: gear speed does not track the live readout');
}

/* ---------- catalogue ---------- */
const catalog = JSON.parse(fs.readFileSync(CAT, 'utf8'));
const g5 = catalog.products.filter((p) => IDS.includes(p.id));
if (g5.length !== 16) note('catalog', `expected 16 g5 entries, got ${g5.length}`);
for (const p of g5) if (!/3D/.test(p.title)) note('catalog', `${p.id} title not marked 3D`);

console.log(JSON.stringify({
  files: IDS.length, states, faces, rigStates, rigFaces, catalogEntries: catalog.products.length,
  g5: g5.length, problems,
}, null, 2));
if (problems.length) process.exitCode = 1;
