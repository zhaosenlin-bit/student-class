/*
 * Remove visible creator marks and promotion blocks from imported lessons.
 *
 * Exact source text and replacement rules stay in a local, Git-ignored file.
 * The public repository only carries the generic cleanup mechanism, so it
 * does not publish personal account names or contact details.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..');
const rulesPath = path.join(root, 'work', 'dewatermark-rules.mjs');

const emptyRules = { REMOVE: {}, REPLACE: {}, REMOVE_PATTERNS: {} };
let rules = emptyRules;
try {
  const loaded = await import(`${pathToFileURL(rulesPath).href}?v=${Date.now()}`);
  rules = {
    REMOVE: loaded.REMOVE || {},
    REPLACE: loaded.REPLACE || {},
    REMOVE_PATTERNS: loaded.REMOVE_PATTERNS || {},
  };
} catch (error) {
  if (error?.code !== 'ERR_MODULE_NOT_FOUND') {
    console.warn('水印规则读取失败：', error.message);
  }
}

const STYLE_ID = 'lq-credit-clean';
const KILL_CSS = [
  '#author-watermark',
  '.site-watermark',
  '.credit-badge',
  '#global-watermark',
  '#anti-fake-label',
  'html body #copyright-notice',
  '#watermark-canvas',
  '.watermark',
  '.watermark-overlay',
  '.hidden-copyright',
  '.全屏水印',
  '.底部防伪文本',
  '#layer1-watermark',
  '#layer2-watermark',
  '#watermark-ui',
  '#watermark-bg',
  '.watermark-fixed',
  '._security_watermark_layer',
]
  .map((selector) => `${selector}{display:none!important;visibility:hidden!important}`)
  .join('');

const STYLE = `<style id="${STYLE_ID}">${KILL_CSS}</style>`;
const GENERIC_REPLACE = [
  [/<div[^>]+(?:watermark|credit|anti-fake)[^>]*>[\s\S]*?<\/div>\s*/gi, ''],
  [/<p[^>]+(?:credit|watermark)[^>]*>[\s\S]*?<\/p>\s*/gi, ''],
];

const walk = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_ext') continue;
      walk(target, out);
    } else if (/\.(html?|js|css)$/i.test(entry.name)) {
      out.push(target);
    }
  }
  return out;
};

const looseRe = (text) =>
  new RegExp(
    text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\r?\\n'),
    'g'
  );

export function stripWatermarks(courseDir) {
  const id = path.basename(courseDir);
  const remove = rules.REMOVE[id] || [];
  const patterns = rules.REMOVE_PATTERNS[id] || [];
  const replace = rules.REPLACE[id] || [];
  let touched = 0;

  for (const file of walk(courseDir)) {
    const before = fs.readFileSync(file, 'utf8');
    let text = before;

    for (const needle of remove) text = text.replace(looseRe(needle), '');
    for (const pattern of patterns) text = text.replace(pattern, '');
    for (const [from, to] of replace) text = text.replace(looseRe(from), to);
    for (const [pattern, to] of GENERIC_REPLACE) text = text.replace(pattern, to);

    if (/\.html?$/i.test(file) && !text.includes(`id="${STYLE_ID}"`)) {
      text = text.replace(/<\/head>/i, `${STYLE}</head>`);
    }

    if (id === 'game-math-party' && file.endsWith('global-features.js')) {
      text = text.split('document.body.appendChild(watermark);').join('/* 水印已移除 */');
    }

    if (text !== before) {
      fs.writeFileSync(file, text, 'utf8');
      touched++;
    }
  }

  return touched;
}
