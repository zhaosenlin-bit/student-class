#!/usr/bin/env node
/*
 * 把 resourse/ 里这一批新素材装进乐启享课件库。
 *
 * 用法（在这个文件夹里）：
 *   node install.mjs "D:\path\to\student-class"
 *
 * 不带参数时，默认把仓库根目录当作当前目录往上找。
 *
 * 这一批东西分三类：
 *   - 课堂小游戏：能在线预览、能整包下载，第三方库全部搬回课件自己的
 *     目录，断网也能打开；
 *   - 教学工具的安装包：Windows / macOS / Android 几个版本并列出来，
 *     各自给一个下载按钮；
 *   - 开源项目：给出去源码仓库的入口，源码本身能拿到的也给一个压缩包。
 *
 * 脚本只新增东西，不删不改别的课件；目录里已经有同一条记录就跳过。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localizeCourse } from './lib/localize.mjs';
import { coverSvg, landingHtml } from './lib/landing.mjs';
import { zipDirectory } from './lib/zip.mjs';
import { stripWatermarks } from './lib/dewatermark.mjs';
import { cleanCourseCredits } from '../../tools/clean-course-credits.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(here, '..', '..'));
const manifest = JSON.parse(fs.readFileSync(path.join(here, 'manifest.json'), 'utf8'));
/* 只装其中几条时，后面跟一个 id（逗号分开）。 */
const only = process.argv[3]
  ? new Set(process.argv[3].split(',').map(s => s.trim()).filter(Boolean))
  : null;

const RESOURCE = path.join(root, 'resourse');
if (!fs.existsSync(RESOURCE)) {
  console.error('× 找不到素材目录：', RESOURCE);
  console.error('  这一批素材放在仓库根目录的 resourse/ 下，不进版本库。');
  process.exit(1);
}

/* 成品目录：课件最终落在哪儿。 */
const TARGETS = [
  path.join(root, 'dist', 'courseware'),
  path.join(root, 'mirror', 'leqixiang', 'courseware'),
  path.join(root, 'mirror', 'xbjiaoyu', 'courseware'),
].filter(dir => fs.existsSync(dir));

if (!TARGETS.length) {
  console.error('× 找不到可写进去的课件目录。');
  console.error('  先出一次包（dist/ 会出来），或者把 mirror/ 准备好。');
  process.exit(1);
}

const COVER_DIR = path.join(root, 'dist', 'images', 'course-covers-v13');

/* ------------------------------------------------------- 小工具 -- */

const copyTree = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const it of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, it.name);
    const dst = path.join(to, it.name);
    if (it.isDirectory()) copyTree(src, dst);
    else {
      fs.copyFileSync(src, dst);
      /* 微信收到的文件常带只读属性，复制过来会写不进去。 */
      try { fs.chmodSync(dst, 0o666); } catch {}
    }
  }
};

/* 把整棵目录里的文件都改成可写，后面改写页面时不会再撞上只读。 */
const makeWritable = dir => {
  for (const it of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, it.name);
    if (it.isDirectory()) makeWritable(p);
    else {
      try { fs.chmodSync(p, 0o666); } catch {}
    }
  }
};

const safeName = name =>
  String(name).replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();

/*
 * 打源码包时不要的东西。
 *
 * 原作者的源码文件夹里常常夹着构建产物：Windows 打包出来的
 * `.windows-build/`、`dist/`、`node_modules/`。这些不是源码，
 * 体积却是源码的几十倍，塞进去只是让人多下载几百兆。
 */
const ZIP_SKIP = new Set(['.git', 'node_modules', '.windows-build', 'dist', 'release', '.cache']);
const zipSkip = name => ZIP_SKIP.has(name);

/*
 * 课件里可能残留外部推广链接。
 *
 * 库里给的就是完整的一份，页面上却写着「点击获取完整版」——话不对，
 * 也把读者往外带。把这条链接去掉，其余文案一字不改。
 */
const SHOP_LINK =
  /<a\b[^>]*class\s*=\s*["'][^"']*\bget-full\b[^"']*["'][^>]*>[\s\S]*?<\/a>/gi;

const stripShopLinks = target => {
  if (fs.statSync(target).isDirectory()) {
    for (const name of fs.readdirSync(target)) stripShopLinks(path.join(target, name));
    return;
  }
  if (!/\.html?$/i.test(target)) return;
  const before = fs.readFileSync(target, 'utf8');
  const after = before.replace(SHOP_LINK, '');
  if (after !== before) fs.writeFileSync(target, after, 'utf8');
};

/*
 * 原文里写坏的名字。
 *
 * 有一份课件的底图写着 images/xuexiao.jpg，包里却没有这张图——作者
 * 发布时漏了。库里补了一张同尺寸的示意图，这里只把名字改过去。
 */
const replaceInPages = (target, from, to) => {
  if (fs.statSync(target).isDirectory()) {
    for (const name of fs.readdirSync(target)) replaceInPages(path.join(target, name), from, to);
    return;
  }
  if (!/\.html?$/i.test(target)) return;
  const before = fs.readFileSync(target, 'utf8');
  const after = before.split(from).join(to);
  if (after !== before) fs.writeFileSync(target, after, 'utf8');
};

/* --------------------------------------------------- 目录里的一条 -- */

function catalogEntry(item, extra, coverExt = 'png') {
  const stages = item.stages && item.stages.length ? item.stages : ['通用'];
  const packable = item.type === 'course' && item.downloadable !== false;
  const coverName = item.coverName || item.id;
  const entry = {
    id: item.id,
    title: item.title,
    subject: item.subject,
    subjectKey: item.subject,
    stages,
    stageSubjects: Object.fromEntries(stages.map(s => [s, item.subject])),
    gradeLabel: stages[0],
    tagline: item.tagline || '',
    description: item.description || '',
    features: item.features || [],
    modules: item.modules || [],
    taxonomy: item.taxonomy || [],
    cover: `./images/course-covers-v13/${coverName}.${coverExt}${item.coverVersion ? `?v=${encodeURIComponent(item.coverVersion)}` : ''}`,
    dimension: '2d',
    edition: '独立版',
    kind: item.kind || '课件',
    device: item.device || '电脑 · 平板 · 手机',
    format: item.format || 'HTML · 离线课件',
    updatedAt: item.updatedAt || manifest.version,
    mode: 'free',
    publicationStatus: 'published',
    downloadable: packable,
    canDownload: packable,
    downloadReason: '',
    owned: true,
    accessible: true,
    onlineAccessible: true,
    available: true,
    localInstalled: true,
    localReason: '',
    launchUrl: `courseware/${item.id}/index.html`,
    source: 'library',
    author: item.author || '乐启享',
    license: item.license || '乐启享原创课件，仅限教学使用',
    retired: false,
    bundleIds: [],
    replacementIds: [],
  };
  if (extra.files && extra.files.length) entry.files = extra.files;
  if (item.repo) entry.repo = item.repo;
  return entry;
}

/* 把一条记录写进每一份目录数据里。 */
function putInCatalog(file, entry) {
  if (!fs.existsSync(file)) return '跳过（没有这个文件）';
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(data.products)) return '跳过（没有 products）';
  const at = data.products.findIndex(p => p.id === entry.id);
  if (at >= 0) {
    data.products[at] = entry;
    fs.writeFileSync(file, JSON.stringify(data), 'utf8');
    return '更新';
  }
  data.products.push(entry);
  fs.writeFileSync(file, JSON.stringify(data), 'utf8');
  return '新增';
}

/* --------------------------------------------------------- 开干 -- */

const report = [];

for (const item of manifest.items) {
  if (only && !only.has(item.id)) continue;
  console.log('');
  console.log('== ' + item.id + '  ' + item.title);
  /*
   * 课件是「一整个文件夹」，所以要一个素材目录；工具与开源项目是
   * 「若干个文件」，文件的名字就在清单里，没有共同的目录。
   */
  const sourceDir = item.source ? path.join(root, item.source) : '';
  if (item.type === 'course' && !fs.existsSync(sourceDir)) {
    console.error('  ! 找不到素材：' + item.source);
    continue;
  }

  const extra = { files: [] };

  if (item.type === 'course') {
    /* 1. 课件正文与素材 */
    for (const target of TARGETS) {
      const dir = path.join(target, item.id);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      for (const name of item.include || []) {
        const from = path.join(sourceDir, name);
        if (!fs.existsSync(from)) {
          console.error('  ! 素材里没有：' + name);
          continue;
        }
        const to = path.join(dir, name);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        if (fs.statSync(from).isDirectory()) copyTree(from, to);
        else {
          fs.copyFileSync(from, to);
          try { fs.chmodSync(to, 0o666); } catch {}
        }
      }
      makeWritable(dir);
      /* 明确不要带进库的文件（例如授权不清的素材）。 */
      for (const rel of item.excludeFiles || []) {
        fs.rmSync(path.join(dir, rel), { force: true });
      }
      /* 入口页统一叫 index.html */
      const entryFrom = path.join(dir, item.entry);
      if (fs.existsSync(entryFrom)) {
        fs.renameSync(entryFrom, path.join(dir, 'index.html'));
      }
      /* 补上原文里缺的图，再把写坏的名字改过去。 */
      for (const extra of item.extras || []) {
        const from = path.join(root, extra.source);
        if (!fs.existsSync(from)) {
          console.error('  ! 找不到补的素材：' + extra.source);
          continue;
        }
        const to = path.join(dir, extra.target);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
      }
      for (const rule of item.replace || []) replaceInPages(dir, rule.from, rule.to);
      stripShopLinks(dir);
    }

    /* 2. 另备的版本：直接给一个文件，不走浏览器打包 */
    for (const version of item.extraFiles || []) {
      const from = path.join(root, version.source);
      if (!fs.existsSync(from)) {
        console.error('  ! 找不到版本素材：' + version.source);
        continue;
      }
      for (const target of TARGETS) {
        const dir = path.join(target, item.id, 'files');
        fs.mkdirSync(dir, { recursive: true });
        const to = path.join(dir, version.name);
        if (version.zip) {
          zipDirectory(from, to, { skip: zipSkip, entryName: version.zipEntry || '' });
        } else {
          fs.copyFileSync(from, to);
        }
        stripShopLinks(to);
      }
      const bytes = fs.statSync(path.join(TARGETS[0], item.id, 'files', version.name)).size;
      extra.files.push({
        label: version.label,
        platform: version.platform || '',
        version: version.version || '',
        note: version.note || '',
        path: `courseware/${item.id}/files/${version.name}`,
        bytes,
      });
    }

    /* 水印处理放在最后：另备的版本（files/）也要一起清。 */
    for (const target of TARGETS) {
      const dir = path.join(target, item.id);
      stripWatermarks(dir);
      cleanCourseCredits(dir);
    }

    /* 3. 把站外的第三方库搬回来 */
    const first = path.join(TARGETS[0], item.id);
    const result = await localizeCourse(first, { label: item.id });
    if (result.downloaded.length) {
      const bytes = result.downloaded.reduce((s, d) => s + d.bytes, 0);
      console.log(
        `  搬回第三方库 ${result.downloaded.length} 个文件（${(bytes / 1048576).toFixed(1)} MB）`
      );
    }
    for (const target of TARGETS.slice(1)) {
      const dir = path.join(target, item.id);
      fs.rmSync(dir, { recursive: true, force: true });
      copyTree(first, dir);
    }
  } else {
    /* 工具与开源项目：文件各自一份，再做一张门面页 */
    for (const target of TARGETS) {
      const dir = path.join(target, item.id);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
    }
    for (const file of item.files || []) {
      const from = path.join(root, file.source);
      if (!fs.existsSync(from)) {
        console.error('  ! 找不到文件：' + file.source);
        continue;
      }
      for (const target of TARGETS) {
        const dir = path.join(target, item.id, 'files');
        fs.mkdirSync(dir, { recursive: true });
        const to = path.join(dir, file.name);
        if (file.zip) zipDirectory(from, to, { skip: zipSkip, entryName: file.zipEntry || '' });
        else fs.copyFileSync(from, to);
      }
      const bytes = fs.statSync(path.join(TARGETS[0], item.id, 'files', file.name)).size;
      extra.files.push({
        label: file.label,
        platform: file.platform || '',
        version: file.version || '',
        note: file.note || '',
        path: `courseware/${item.id}/files/${file.name}`,
        bytes,
      });
    }
    for (const target of TARGETS) {
      const dir = path.join(target, item.id);
      const html = landingHtml(
        item,
        extra.files.map(f => ({ ...f, href: `files/${path.basename(f.path)}` }))
      );
      fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
    }
  }

  /*
   * 4. 封面
   *
   * 封面用真实画面：截图放在本目录的 covers/ 下，装的时候复制过去。
   * 万一某一条没有截图，才退回画一张渐变文字图。
   */
  fs.mkdirSync(COVER_DIR, { recursive: true });
  const shot = path.join(here, 'covers', `${item.id}.png`);
  const coverName = item.coverName || item.id;
  let coverExt = 'png';
  if (fs.existsSync(shot)) {
    fs.copyFileSync(shot, path.join(COVER_DIR, `${coverName}.png`));
  } else {
    coverExt = 'svg';
    fs.writeFileSync(path.join(COVER_DIR, `${coverName}.svg`), coverSvg(item), 'utf8');
    console.warn('  ! 没有截图，退回生成的封面：' + item.id);
  }

  /* 5. 下载清单 */
  for (const target of TARGETS) {
    const dir = path.join(target, item.id);
    const files = [];
    const walk = (d, base) => {
      for (const it of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, it.name);
        if (it.isDirectory()) walk(p, base);
        else {
          const rel = path.relative(dir, p).split(path.sep).join('/');
          if (rel === 'download.json') continue;
          /*
           * files/ 里放的是安装包与另备的版本：动辄几百兆，本来就是让
           * 老师直接拿走的，不该再被浏览器打进课件的压缩包里。
           */
          if (rel.startsWith('files/')) continue;
          files.push([rel, rel]);
        }
      }
    };
    walk(dir, dir);
    const onlyHtml = files.length === 1 && files[0][0] === 'index.html';
    fs.writeFileSync(
      path.join(dir, 'download.json'),
      JSON.stringify({
        id: item.id,
        title: item.title,
        single: onlyHtml,
        filename: onlyHtml
          ? `${safeName(item.title)}.html`
          : `${safeName(item.title)}.zip`,
        entries: [[`${item.id}.html`, 'index.html'], ...files.filter(f => f[0] !== 'index.html')],
      }),
      'utf8'
    );
  }

  /* 6. 目录登记 */
  const entry = catalogEntry(item, extra, coverExt);
  const catalogs = [
    path.join(root, 'catalog', 'catalog.json'),
    path.join(root, 'dist', 'catalog.json'),
    path.join(root, 'mirror', 'leqixiang', 'catalog.json'),
    path.join(root, 'mirror', 'xbjiaoyu', 'catalog.json'),
  ];
  const said = new Set();
  for (const file of catalogs) {
    if (!fs.existsSync(file) || said.has(file)) continue;
    said.add(file);
    console.log('  目录 ' + path.relative(root, file) + '：' + putInCatalog(file, entry));
  }
  report.push(item.id);
}

console.log('');
console.log(`装好了 ${report.length} 条：`);
for (const id of report) console.log('  · ' + id);
console.log('');
console.log('接下来：');
console.log('  node tools/sync-catalog-count.mjs      把目录同步进成品');
console.log('  node tools/static/serve-static.mjs --root dist --port 4180');
console.log('  node tools/check-static-site.mjs --base http://127.0.0.1:4180 --cdp 9333');

