#!/usr/bin/env node
/*
 * 检查开源课件「光实验室 LightLab」的源文件、许可、目录与预览接入。
 *
 *   node tools/check-lightlab.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'custom', 'lightlab')
const failures = []
const fail = (message) => failures.push(message)
const read = (file) => fs.readFileSync(file, 'utf8')

for (const name of ['LICENSE', 'NOTICE.txt', 'README.md', 'index.html', 'css/style.css', 'js/lib.js', 'js/main.js', 'js/physics.js']) {
  if (!fs.existsSync(path.join(DIR, name))) fail(`缺少 custom/lightlab/${name}`)
}

const scenes = path.join(DIR, 'js', 'scenes')
const sceneFiles = fs.existsSync(scenes)
  ? fs.readdirSync(scenes).filter((name) => name.endsWith('.js'))
  : []
if (sceneFiles.length !== 29) fail(`互动实验应有 29 个，实际 ${sceneFiles.length}`)

if (fs.existsSync(path.join(DIR, 'LICENSE')) && !/MIT License/i.test(read(path.join(DIR, 'LICENSE')))) {
  fail('原项目 LICENSE 不是 MIT')
}
if (fs.existsSync(path.join(DIR, 'NOTICE.txt'))) {
  const notice = read(path.join(DIR, 'NOTICE.txt'))
  if (!notice.includes('Explore0416/lightlab')) fail('NOTICE.txt 没有记录原仓库')
  if (!notice.includes('MIT')) fail('NOTICE.txt 没有记录 MIT 许可')
}

const cover = path.join(ROOT, 'custom', 'resourse-batch', 'covers', 'lightlab.png')
if (!fs.existsSync(cover)) fail('缺少 LightLab 封面')

const catalog = JSON.parse(read(path.join(ROOT, 'catalog', 'catalog.json')))
const product = catalog.products?.find((item) => item.id === 'lightlab')
if (!product) fail('主目录没有登记 lightlab')
else {
  if (product.launchUrl !== 'courseware/lightlab/index.html') fail('lightlab 的 launchUrl 不正确')
  if (product.license !== 'MIT') fail('lightlab 的许可没有标成 MIT')
  if (!product.localInstalled || !product.onlineAccessible) fail('lightlab 不是可用课件')
  if (product.cover !== '/images/course-covers-v13/lightlab.png') fail('lightlab 封面路径不正确')
}
if (!catalog.downloadScopes?.find((scope) => scope.id === 'physics-complete')?.productIds?.includes('lightlab')) {
  fail('初中物理下载范围没有包含 lightlab')
}

const g5Science = catalog.products.filter((item) =>
  item.id === 'lq-science-g5-units' || item.id.startsWith('lq-g5-sci-')
)
if (g5Science.length !== 8) fail(`五年级科学目录应有 8 条，实际 ${g5Science.length}`)
for (const item of g5Science) {
  if (item.launchUrl !== `courseware/${item.id}/index.html`) fail(`${item.id}: launchUrl 不正确`)
  if (!item.localInstalled || !item.onlineAccessible) fail(`${item.id}: 未标成可用课件`)
}

const preview = read(path.join(ROOT, 'site', 'lq-preview.js'))
if (!preview.includes('function lessonUrl(id)')) fail('预览层没有按目录式 launchUrl 解析地址')
if (!preview.includes('/^courseware\\/[^?]+\\/index\\.html$/')) fail('预览层目录式地址判断缺失')
const app = read(path.join(ROOT, 'site', 'app.js'))
if (!app.includes('|lightlab|science-|game-block-')) fail('site/app.js 没有按 plain 课件加载 LightLab')

if (failures.length) {
  for (const message of failures) console.log('× ' + message)
  process.exit(1)
}
console.log(`检查通过：LightLab 29 个实验、原许可、封面、目录与目录式预览接入一致。`);
