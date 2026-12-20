#!/usr/bin/env node
/*
 * 把三节乐启享原创科学实验装进课件库。
 *
 *   node install.mjs "D:\student-class"
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(process.argv[2] || process.cwd())
const entries = JSON.parse(fs.readFileSync(path.join(here, 'catalog-entries.json'), 'utf8')).products
const ids = entries.map((item) => item.id)
const targets = [
  path.join(root, 'mirror', 'leqixiang', 'courseware'),
  path.join(root, 'mirror', 'xbjiaoyu', 'courseware'),
  path.join(root, 'dist', 'courseware'),
].filter((dir) => fs.existsSync(dir))

if (!targets.length) {
  console.error('找不到可写入的课件目录，请先准备 mirror/ 或 dist/。')
  process.exit(1)
}

const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.copyFileSync(from, to)
}

for (const target of targets) {
  for (const id of ids) {
    /* 静态站的入口是 courseware/<id>/index.html，不能平铺成 <id>.html。 */
    copy(path.join(here, `${id.replace(/^science-/, '')}.html`), path.join(target, id, 'index.html'))
  }
}

const coverDir = path.join(root, 'mirror', 'library', 'assets', 'images', 'course-covers-v13')
if (fs.existsSync(coverDir)) {
  for (const id of ids) {
    copy(path.join(here, 'covers', `${id}.svg`), path.join(coverDir, `${id}.svg`))
  }
}
/* 成品里的封面目录也要有，不然线上是 404。 */
const distCoverDir = path.join(root, 'dist', 'images', 'course-covers-v13')
if (fs.existsSync(distCoverDir)) {
  for (const id of ids) {
    copy(path.join(here, 'covers', `${id}.svg`), path.join(distCoverDir, `${id}.svg`))
  }
}

const catalogs = [
  path.join(root, 'catalog', 'catalog.json'),
  path.join(root, 'mirror', 'leqixiang', 'catalog.json'),
  path.join(root, 'mirror', 'xbjiaoyu', 'catalog.json'),
].filter((file) => fs.existsSync(file))

for (const file of catalogs) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!Array.isArray(data.products)) continue
  for (const original of entries) {
    const entry = JSON.parse(JSON.stringify(original))
    if (!file.includes(`${path.sep}catalog${path.sep}catalog.json`)) {
      entry.launchUrl = `/api/launch/${entry.id}`
    }
    const at = data.products.findIndex((item) => item.id === entry.id)
    if (at >= 0) data.products[at] = { ...data.products[at], ...entry }
    else data.products.push(entry)
  }
  if (data.localReplica) {
    data.localReplica.installedCount = data.products.filter((item) => item.localInstalled).length
    data.localReplica.totalCount = data.products.length
  }
  fs.writeFileSync(file, JSON.stringify(data), 'utf8')
}

console.log(`已安装 ${ids.length} 节原创科学实验：${ids.join('、')}`)
