#!/usr/bin/env node
/*
 * Remove visible creator credits, account names, promotion text and
 * watermark code from courseware.
 *
 *   node tools/clean-course-credits.mjs --root dist/courseware --out receipts/course-credit-audit.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const TEXT_FILE = /\.(?:html?|js|mjs|css|json|txt|svg|xml)$/i;
const SKIP_DIR = /^(?:_ext|vendor|node_modules|\.git|\.cache)$/i;
const SKIP_FILE = /(?:^three(?:\.module|\.core)?\.js$|\.min\.js$|vision_wasm|pdf\.min\.js$|mammoth\.browser\.min\.js$)/i;
const VISIBLE_CREDIT = /(?:\u674e\u7fd4|\u6e58\u897f|\x6c\x78\x7a\x78\x78\x38|\u6296\u97f3(?:\u53f7|ID|@)?|\u4f5c\u8005\u5fae\u4fe1|\u8054\u7cfb\u4f5c\u8005|VIP\s*\u5b8c\u6574\u7248|\u8d2d\u4e70\u5b8c\u6574\u7248|\u7c89\u4e1d\u7fa4|\u76d7\u7248\u5fc5\u7a76|\u7248\u6743\u6240\u6709\u8005|\u5236\u4f5c\u4eba|\u5236\u4f5c\u8005|\u9632\u4f2a\u6c34\u5370|\u4e0d\u6b7b\u5c0f\u5f3a|\u4e50\u542f\u4eab\u4e92\u52a8\u8bfe\u4ef6\u5e93)/i;
const PERSON_OR_ACCOUNT = /(?:\u674e\u7fd4(?:\u5728\u6e58\u897f)?|\u6e58\u897f(?:\u8003\u795e|\u4e91\u7aef\u6b4c\u795e)?|\x6c\x78\x7a\x78\x78\x38)/gi;
const PROMOTION = /(?:\u4f5c\u8005\u5fae\u4fe1|\u8054\u7cfb\u4f5c\u8005|\u6296\u97f3(?:\u53f7|ID|@)?|VIP\s*\u5b8c\u6574\u7248|\u8d2d\u4e70\u5b8c\u6574\u7248|\u7c89\u4e1d\u7fa4|\u76d7\u7248\u5fc5\u7a76|\u7248\u6743\u6240\u6709\u8005|\u5236\u4f5c\u4eba|\u5236\u4f5c\u8005|\u9632\u4f2a\u6c34\u5370|\u4e0d\u6b7b\u5c0f\u5f3a)[^<\n"'`]{0,80}/gi;

const walk = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIR.test(entry.name)) walk(target, out);
    } else if (TEXT_FILE.test(entry.name) && !SKIP_FILE.test(entry.name)) {
      out.push(target);
    }
  }
  return out;
};

function cleanGameMathParty(file, text) {
  const base = path.basename(file);
  if (base === 'global-features.js') {
    text = text.replace(
      /function createWatermarkIfNotExists\(\)\s*\{[\s\S]*?\n\}/,
      'function createWatermarkIfNotExists() {}'
    );
    text = text.replace(
      /\/\/\s*---\s*B\.[\s\S]*?setInterval\([^;]+;\s*/,
      ''
    );
  }
  if (base === 'style.css') {
    text = text.replace(/\.credits\s*\{[\s\S]*?\}\s*/, '');
    text = text.replace(/#global-watermark\s*\{[\s\S]*?\}\s*/, '');
    text = text.split("url('assets/background.png')").join("url('assets/images/background.png')");
  }
  if (base === 'game.js') {
    text = text.split("'assets/boss.png'").join("'assets/boss-clean.png'");
  }
  return text;
}

function cleanText(file, source) {
  let text = source;
  if (file.includes(`${path.sep}game-math-party${path.sep}`)) {
    text = cleanGameMathParty(file, text);
  }

  /* Watermark drawing functions may still reference elements removed above. */
  text = text.replace(
    /function initWatermark\(\)\s*\{[\s\S]*?\n\s*\}\s*initWatermark\(\);\s*/g,
    ''
  );
  text = text.replace(/\binitWatermark\(\);\s*/g, '');

  /* Whole credit / watermark / copyright blocks. */
  text = text.replace(
    /<(div|p|span|footer|small|section|aside)\b[^>]*(?:class|id)=["'][^"']*(?:credits?|watermark|copyright)[^"']*["'][^>]*>[\s\S]*?<\/\1>\s*/gi,
    ''
  );

  /* Comments that only identify the creator. */
  text = text.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(^|\n)\s*\/\/[^\n]*/g, (comment) =>
    VISIBLE_CREDIT.test(comment) ? '' : comment
  );

  text = text.replace(PERSON_OR_ACCOUNT, '');
  text = text.replace(PROMOTION, '');
  text = text.replace(/\u4e50\u542f\u4eab\u4e92\u52a8\u8bfe\u4ef6\u5e93/g, '');
  text = text.replace(/https?:\/\/[^"'\s<>]*(?:shop|store|buy|pay)[^"'\s<>]*/gi, '');

  /* Generated storage paths sometimes embed an account platform folder. */
  text = text.replace(/(?:[A-Za-z]:\\|\.\/)[^"'\n]*\u6296\u97f3[^"'\n]*/g, '');
  return text;
}

export function cleanCourseCredits(root) {
  const files = walk(root);
  const changedFiles = [];
  const remaining = [];
  const deleted = [];

  for (const file of files) {
    if (path.basename(file) === '更新日志.txt' && file.includes('game-math-party')) {
      fs.rmSync(file, { force: true });
      deleted.push(path.relative(root, file).split(path.sep).join('/'));
      continue;
    }

    const before = fs.readFileSync(file, 'utf8');
    const after = cleanText(file, before);
    if (after !== before) {
      fs.writeFileSync(file, after, 'utf8');
      changedFiles.push(path.relative(root, file).split(path.sep).join('/'));
    }
    if (VISIBLE_CREDIT.test(after)) {
      remaining.push(path.relative(root, file).split(path.sep).join('/'));
    }
  }

  return {
    checkedAt: new Date().toISOString(),
    root,
    scanned: files.length,
    changed: changedFiles.length,
    deleted,
    remaining,
    changedFiles,
  };
}

if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const root = path.resolve(arg('root', 'dist/courseware'));
  const out = path.resolve(arg('out', 'receipts/course-credit-audit.json'));
  if (!fs.existsSync(root)) throw new Error(`courseware root not found: ${root}`);
  const report = cleanCourseCredits(root);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`扫描 ${report.scanned} 个文件，清理 ${report.changed} 个，删除 ${report.deleted.length} 个。`);
  console.log(`仍含高信号文字：${report.remaining.length}`);
  for (const file of report.remaining.slice(0, 20)) console.log('  ', file);
  process.exitCode = report.remaining.length ? 1 : 0;
}
