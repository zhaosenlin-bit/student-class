/* Runtime probe for the sixteen Grade-5 3D lessons.
 * Executes each page's inline scripts against a DOM/canvas shim, then drives
 * every step, slider extreme, quiz option, switcher and camera button.
 * A mock 2D context makes the real perspective renderer run, so projection,
 * shading and label drawing are exercised too.
 *   node tools/probe-g5-real.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CW = path.join(ROOT, 'mirror', 'leqixiang', 'courseware');
const TPL = path.join(ROOT, 'tools', 'g5-templates');
const HUB = 'lq-science-g5-units';

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(TPL, 'lessons.js'), 'utf8'), sandbox, { filename: 'lessons.js' });
const IDS = [...Object.keys(sandbox.window.G5_LESSONS), HUB];
const CONTAINERS = ['sliders', 'steps', 'qOpts', 'tabs', 'grid'];

function mockCtx() {
  return {
    canvas: null,
    createLinearGradient() { return { addColorStop() {} }; },
    setTransform() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    closePath() {}, fill() {}, stroke() {}, strokeText() {}, fillText() {},
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
  };
}

function makeDoc() {
  const els = new Map();
  const registry = Object.fromEntries(CONTAINERS.map((c) => [c, []]));

  function parse(container, html) {
    const out = [];
    const re = /<(\w+)([^>]*)>/g;
    let m;
    while ((m = re.exec(html))) {
      const tag = m[1], attrs = m[2];
      const node = { tagName: tag, dataset: {}, value: '', min: '', max: '', textContent: '', _listeners: {},
        classList: { add() {}, remove() {}, contains() { return false; } },
        addEventListener(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); },
        fire(ev) { (this._listeners[ev] || []).forEach((f) => f.call(this, { target: this })); },
        setAttribute() {}, getContext: () => mockCtx(), style: {} };
      const ar = /([\w-]+)\s*=\s*"([^"]*)"/g;
      let a;
      while ((a = ar.exec(attrs))) {
        const k = a[1], v = a[2];
        if (k.startsWith('data-')) node.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = v;
        else if (k === 'value') node.value = v;
        else if (k === 'min') node.min = v;
        else if (k === 'max') node.max = v;
        else if (k === 'id') node.id = v;
      }
      out.push(node);
    }
    registry[container] = out;
  }

  function el(id) {
    if (els.has(id)) return els.get(id);
    const obj = { id, textContent: '', className: '', value: '', max: '', style: {}, dataset: {},
      width: 0, height: 0, getContext: () => mockCtx(),
      classList: { add() {}, remove() {}, contains() { return false; } }, _listeners: {},
      addEventListener(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); },
      fire(ev) { (this._listeners[ev] || []).forEach((f) => f.call(this, { target: this })); },
      setAttribute() {} };
    let html = '';
    Object.defineProperty(obj, 'innerHTML', {
      get() { return html; },
      set(v) { html = String(v); if (CONTAINERS.includes(id)) parse(id, html); },
    });
    els.set(id, obj);
    return obj;
  }

  const doc = {
    getElementById: el,
    querySelector(sel) {
      const o = sel.match(/\[data-o="([^"]+)"\]/);
      if (o) return registry.sliders.find((n) => n.dataset.o === o[1]) || null;
      const k = sel.match(/\[data-k="([^"]+)"\]/);
      if (k) return registry.sliders.find((n) => n.dataset.k === k[1]) || null;
      return null;
    },
    querySelectorAll(sel) {
      const list = (c) => registry[c] || [];
      if (sel.includes('#sliders input')) return list('sliders').filter((n) => n.tagName === 'input');
      if (sel.includes('#steps button[data-s]')) return list('steps').filter((n) => n.tagName === 'button' && n.dataset.s !== undefined);
      if (sel.includes('#qOpts button')) return list('qOpts').filter((n) => n.tagName === 'button');
      if (sel.includes('#tabs button')) return list('tabs').filter((n) => n.tagName === 'button');
      return [];
    },
    addEventListener() {},
  };
  return { doc, els, registry };
}

function rendered(els) {
  let s = '';
  for (const [id, e] of els) s += id + '=' + (e.innerHTML || '') + (e.textContent || '') + '\n';
  return s;
}

let bad = 0;
for (const id of IDS) {
  const html = fs.readFileSync(path.join(CW, `${id}.html`), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const problems = [];
  const { doc, els, registry } = makeDoc();
  const win = { addEventListener() {}, devicePixelRatio: 1, requestAnimationFrame() { return 0; } };
  const parent = { postMessage() {} };
  const location = { pathname: `/courseware/${id}` };
  const errors = [];
  try {
    for (const src of scripts) {
      new Function('document', 'window', 'parent', 'location', 'setTimeout', 'requestAnimationFrame', 'console', src)(
        doc, win, parent, location, () => 0, () => 0, { log() {}, warn() {}, error(...a) { errors.push(a.join(' ')); } }
      );
    }
  } catch (e) {
    problems.push(`init threw: ${e.message}`);
  }

  const check = (label) => {
    const out = rendered(els);
    if (/NaN|undefined|Infinity/.test(out)) problems.push(`${label}: NaN/undefined/Infinity in output`);
  };
  check('initial');

  /* the renderer must actually have drawn faces */
  const stat = id === HUB ? els.get('heroStat') : els.get('vstat');
  const faces = stat ? Number((String(stat.textContent).match(/3D 多边形 (\d+) 面/) || [])[1]) : 0;
  if (!faces) problems.push(`3D renderer drew no faces (stat="${stat ? stat.textContent : 'missing'}")`);
  if (id !== HUB && (els.get('readout') || {}).textContent === '—') problems.push('readout stayed empty');

  try {
    for (const b of registry.steps.filter((n) => n.tagName === 'button' && n.dataset.s !== undefined)) b.fire('click');
    check('steps');
  } catch (e) { problems.push(`step threw: ${e.message}`); }

  try {
    for (const inp of registry.sliders.filter((n) => n.tagName === 'input')) {
      for (const v of [inp.min !== undefined ? inp.min : '0', inp.max || '5']) {
        if (v === undefined || v === '') continue;
        inp.value = v; inp.fire('input');
      }
    }
    check('sliders');
  } catch (e) { problems.push(`slider threw: ${e.message}`); }

  try {
    const opts = registry.qOpts.filter((n) => n.tagName === 'button');
    if (opts.length) opts[0].fire('click');
    check('quiz');
  } catch (e) { problems.push(`quiz threw: ${e.message}`); }

  try {
    for (const b of registry.tabs.filter((n) => n.tagName === 'button' && n.dataset.m)) b.fire('click');
    check('switchers');
  } catch (e) { problems.push(`switcher threw: ${e.message}`); }

  /* camera buttons */
  try {
    for (const key of ['btnReset', 'btnSpin', 'heroReset', 'heroSpin']) {
      const b = els.get(key);
      if (b) b.fire('click');
    }
    check('camera');
  } catch (e) { problems.push(`camera threw: ${e.message}`); }

  /* three mechanical views + the process line must really be wired up */
  if (id === HUB) {
    try {
      for (const key of ['heroAssembled', 'heroXray', 'heroExplode']) {
        const b = els.get(key);
        if (!b) { problems.push(`missing ${key}`); continue; }
        b.fire('click');
        const st = String((els.get('heroStat') || {}).textContent || '');
        if (!/3D 多边形 \d+ 面/.test(st)) problems.push(`${key}: hero faces missing`);
      }
    } catch (e) { problems.push(`hero view threw: ${e.message}`); }
  } else {
    try {
      const seen = new Set();
      for (const key of ['btnAssembled', 'btnXray', 'btnExplode']) {
        const b = els.get(key);
        if (!b) { problems.push(`missing ${key}`); continue; }
        b.fire('click');
        seen.add(String((els.get('modeTag') || {}).textContent || ''));
        if (/NaN|undefined|Infinity/.test(rendered(els))) problems.push(`${key}: dirty output`);
        const st = String((els.get('vstat') || {}).textContent || '');
        if (!/3D 多边形 \d+ 面/.test(st)) problems.push(`${key}: no faces after view swap`);
      }
      if (seen.size !== 3) problems.push(`view tag did not change (${[...seen].join('/')})`);
      const flow = String((els.get('flow') || {}).innerHTML || '');
      const stations = (flow.match(/<div class="st(?: on)?"/g) || []).length;
      if (stations !== 4) problems.push(`process line has ${stations} stations, expected 4`);
      if (!/ω = \d/.test(flow)) problems.push('process line has no derived gear speed');
      if (!String((els.get('fMech') || {}).textContent || '').includes('传动比')) {
        problems.push('mechanical rationale empty');
      }
    } catch (e) { problems.push(`view threw: ${e.message}`); }
  }

  if (id === HUB) {
    const grid = (els.get('grid') || {}).innerHTML || '';
    const cards = (grid.match(/class="enter"/g) || []).length;
    if (cards !== 7) problems.push(`hub rendered ${cards} cards, expected 7`);
  }

  if (errors.length) problems.push(`console errors: ${errors.join(' | ')}`);
  if (problems.length) { bad++; console.log('BAD', id, problems.join('; ')); }
  else console.log('OK ', id, `faces=${faces} steps=${registry.steps.filter((n) => n.dataset.s !== undefined).length} sliders=${registry.sliders.filter((n) => n.tagName === 'input').length} quiz=${registry.qOpts.length}`);
}
console.log('BAD total', bad);
if (bad) process.exitCode = 1;
