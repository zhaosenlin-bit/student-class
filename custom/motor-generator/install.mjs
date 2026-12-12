#!/usr/bin/env node
/*
 * 把《电动机与发电机》单元装进乐启享课件库。
 *
 *   node install.mjs "D:\student-class"
 *
 * 主课是一页单元导览，五节分课各自也能独立打开。主课的下载包
 * 额外带着五节分课，所以老师只下载一次也能从单元主页走完整条路线。
 * 脚本只更新本单元自己的目录记录，不碰别的课件。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || process.cwd());
const lessonFile = path.join(here, 'catalog-entries.json');
const covers = path.join(here, 'covers');
const source = JSON.parse(fs.readFileSync(lessonFile, 'utf8'));
const products = source.products;
const mainId = 'motor-generator';
const subIds = products.filter((p) => p.splitFrom === mainId).map((p) => p.id);
const ids = [mainId, ...subIds];

const lessonTargets = [
  path.join(root, 'mirror', 'leqixiang', 'courseware'),
  path.join(root, 'mirror', 'xbjiaoyu', 'courseware'),
  path.join(root, 'dist', 'courseware'),
].filter((dir) => fs.existsSync(dir));

if (!lessonTargets.length) {
  console.error('× 找不到课件目录。先把 mirror/ 或 dist/ 准备好。');
  process.exit(1);
}

const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};

const copied = [];
for (const target of lessonTargets) {
  for (const id of ids) {
    /* 静态站的入口统一是 courseware/<id>/index.html，不能平铺成 <id>.html。 */
    copy(path.join(here, `${id}.html`), path.join(target, id, 'index.html'));
  }
  /* 放进主课自己的目录，随主课一起打包下载，不在站上留无主目录。 */
  const bundle = path.join(target, mainId, 'lessons');
  for (const id of subIds) {
    copy(path.join(here, `${id}.html`), path.join(bundle, `${id}.html`));
  }
  copied.push(path.relative(root, target));
}

const coverDir = path.join(root, 'mirror', 'library', 'assets', 'images', 'resource-covers');
const mainCoverDir = path.join(root, 'mirror', 'library', 'assets', 'images', 'course-covers-v13');
if (fs.existsSync(coverDir)) {
  for (const id of subIds) {
    copy(path.join(covers, `${id}.webp`), path.join(coverDir, `${id}.webp`));
  }
}
if (fs.existsSync(mainCoverDir)) {
  copy(path.join(covers, `${mainId}.png`), path.join(mainCoverDir, `${mainId}.png`));
}

function updateCatalog(file, finalUrls) {
  if (!fs.existsSync(file)) return false;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(data.products)) return false;

  for (const original of products) {
    const entry = JSON.parse(JSON.stringify(original));
    if (!finalUrls) entry.launchUrl = `/api/launch/${entry.id}`;
    const at = data.products.findIndex((p) => p.id === entry.id);
    if (at >= 0) data.products[at] = { ...data.products[at], ...entry };
    else {
      const anchor = data.products.findIndex((p) => p.id === 'afe-664');
      data.products.splice(anchor >= 0 ? anchor + 1 : data.products.length, 0, entry);
    }
  }

  if (data.courseReplacements) {
    data.courseReplacements[mainId] = {
      title: '电动机与发电机',
      productIds: subIds,
    };
  }

  if (data.curriculum && Array.isArray(data.curriculum.chapters)) {
    let chapter = data.curriculum.chapters.find((c) => c.id === 'physics-chapter-20');
    if (!chapter) {
      chapter = {
        id: 'physics-chapter-20',
        order: 20,
        domain: '九年级全一册',
        title: '电与磁',
        topics: [],
      };
      data.curriculum.chapters.push(chapter);
      data.curriculum.chapters.sort((a, b) => Number(a.order) - Number(b.order));
    }
    chapter.topics = [
      {
        id: '20.4',
        title: '电动机',
        courseIds: ['motor-generator-force', 'motor-generator-motor'],
        status: 'available',
        note: '从通电导线受力到换向器，完整走一遍电动机的工作过程。',
      },
      {
        id: '20.5',
        title: '磁生电',
        courseIds: ['motor-generator-induction', 'motor-generator-generator', 'motor-generator-diagnosis'],
        status: 'available',
        note: '电磁感应、手摇发电机，以及电动机与发电机的比较和排故。',
      },
    ];
  }

  if (Array.isArray(data.downloadScopes)) {
    for (const scope of data.downloadScopes) {
      if (scope.id !== 'physics-complete') continue;
      const merged = [...new Set([...(scope.productIds || []), mainId, ...subIds])];
      scope.productIds = merged;
      scope.count = merged.length;
    }
  }

  if (data.localReplica) {
    data.localReplica.installedCount = data.products.filter((p) => p.localInstalled).length;
    data.localReplica.totalCount = data.products.length;
  }

  fs.writeFileSync(file, JSON.stringify(data), 'utf8');
  return true;
}

const catalogs = [
  [path.join(root, 'catalog', 'catalog.json'), true],
  [path.join(root, 'mirror', 'leqixiang', 'catalog.json'), false],
  [path.join(root, 'mirror', 'xbjiaoyu', 'catalog.json'), false],
].filter(([file]) => fs.existsSync(file));

for (const [file, finalUrls] of catalogs) {
  updateCatalog(file, finalUrls);
}

console.log('✔ 《电动机与发电机》已装进课件库：');
console.log(`  · 主课与 ${subIds.length} 节分课：${ids.join(', ')}`);
console.log(`  · 课件目录：${copied.join('、')}`);
console.log(`  · 目录记录：${catalogs.map(([file]) => path.relative(root, file)).join('、')}`);
console.log('\n重新出包：node tools/export-static.mjs --out dist --slim');
console.log('本地预览：node tools/launch-library.mjs');
