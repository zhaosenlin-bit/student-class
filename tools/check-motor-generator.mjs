#!/usr/bin/env node
/*
 * 检查「电动机与发电机」单元的源文件、目录记录和站点接入。
 *
 *   node tools/check-motor-generator.mjs
 *
 * 这一项只看仓库里能重跑的东西：六页 HTML、五讲链接、封面、目录、
 * 章节、下载范围和静态外壳的 plain 课件判断。三维运行态另由浏览器检查。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'custom', 'motor-generator')
const IDS = [
  'motor-generator',
  'motor-generator-force',
  'motor-generator-motor',
  'motor-generator-induction',
  'motor-generator-generator',
  'motor-generator-diagnosis',
]
const SUBS = IDS.slice(1)
const failures = []
const notes = []

const fail = (message) => failures.push(message)
const read = (file) => fs.readFileSync(file, 'utf8')

for (const id of IDS) {
  const file = path.join(DIR, `${id}.html`)
  if (!fs.existsSync(file)) {
    fail(`${id}: 缺少课件正文`)
    continue
  }
  const html = read(file)
  if (!/^<!doctype html>/i.test(html)) fail(`${id}: 缺少 doctype`)
  if (!/<html lang="zh-CN">/.test(html)) fail(`${id}: 缺少 lang="zh-CN"`)
  if (!/<title>[^<]+ · 乐启享互动课件<\/title>/.test(html)) fail(`${id}: 标题格式不正确`)
  if (html.length < 30000) fail(`${id}: 页面小于 30 KB，可能不是完整成品`)

  const external = [...html.matchAll(/https?:\/\/(?!www\.w3\.org)[^\s"'<>]+/g)]
    .map((match) => match[0])
    .filter((url) => !url.startsWith('https://dl.polyhaven.org/file/ph-assets/HDRIs/'))
  if (external.length) fail(`${id}: 发现外部地址 ${[...new Set(external)].slice(0, 3).join(', ')}`)
}

const mainFile = path.join(DIR, 'motor-generator.html')
if (fs.existsSync(mainFile)) {
  const html = read(mainFile)
  const links = [...html.matchAll(/class="lq-card" href="\.\/(motor-generator-[a-z-]+\.html)"/g)].map(
    (match) => match[1],
  )
  if (links.length !== SUBS.length) fail(`主课：应有 ${SUBS.length} 个分课入口，实际 ${links.length}`)
  for (const id of SUBS) {
    if (!links.includes(`${id}.html`)) fail(`主课：缺少入口 ${id}.html`)
  }
  if (!html.includes('data-energy-mode="motor"') || !html.includes('data-energy-mode="generator"')) {
    fail('主课：缺少电动机/发电机能量方向切换')
  }
}

const entriesFile = path.join(DIR, 'catalog-entries.json')
if (!fs.existsSync(entriesFile)) fail('缺少 custom/motor-generator/catalog-entries.json')
const entries = fs.existsSync(entriesFile) ? JSON.parse(read(entriesFile)).products : []
if (entries.length !== IDS.length) fail(`条目文件：应有 ${IDS.length} 条，实际 ${entries.length}`)
if (new Set(entries.map((entry) => entry.id)).size !== IDS.length) fail('条目文件：存在重复 id')
for (const id of IDS) {
  const entry = entries.find((item) => item.id === id)
  if (!entry) {
    fail(`条目文件：缺少 ${id}`)
    continue
  }
  if (!entry.localInstalled || !entry.accessible || !entry.onlineAccessible) {
    fail(`${id}: 没有标成可在线使用的本地课件`)
  }
  if (entry.launchUrl !== `courseware/${id}/index.html`) fail(`${id}: launchUrl 不符合静态目录结构`)
}

for (const [name, file, folder] of [
  ['motor-generator.png', 'covers/motor-generator.png', 'course-covers-v13'],
  ...SUBS.map((id) => [`${id}.webp`, `covers/${id}.webp`, 'resource-covers']),
]) {
  const cover = path.join(DIR, file)
  if (!fs.existsSync(cover)) fail(`封面：缺少 ${file}`)
  const entry = entries.find((item) => item.cover?.endsWith(name))
  if (!entry) fail(`封面：目录里没有引用 ${name}`)
  if (entry && !entry.cover.includes(`/images/${folder}/`)) fail(`${name}: 封面路径不正确`)
}

const catalog = JSON.parse(read(path.join(ROOT, 'catalog', 'catalog.json')))
for (const id of IDS) {
  const product = catalog.products?.find((item) => item.id === id)
  if (!product) fail(`catalog/catalog.json：缺少 ${id}`)
  else if (product.launchUrl !== `courseware/${id}/index.html`) fail(`catalog/catalog.json：${id} 的 launchUrl 不正确`)
}
const chapter = catalog.curriculum?.chapters?.find((item) => item.id === 'physics-chapter-20')
if (!chapter) fail('catalog/catalog.json：缺少九年级「电与磁」章节')
else {
  const ids = chapter.topics?.flatMap((topic) => topic.courseIds || []) || []
  for (const id of SUBS) if (!ids.includes(id)) fail(`章节：缺少 ${id}`)
}
const scope = catalog.downloadScopes?.find((item) => item.id === 'physics-complete')
if (!scope) fail('catalog/catalog.json：缺少 physics-complete 下载范围')
else if (!IDS.every((id) => scope.productIds?.includes(id))) fail('physics-complete：单元没有完整加入')

const app = read(path.join(ROOT, 'site', 'app.js'))
if (!app.includes('motor-generator|game-block-')) fail('site/app.js：motor-generator 没有按 plain 课件加载')
const guide = read(path.join(ROOT, 'site', 'course-operation-guides.js'))
if (!guide.includes("'motor-generator': {")) fail('操作指南：缺少 motor-generator')
if (!guide.includes('电流天平页')) fail('操作指南：没有说明三维页的实际控件')

const install = read(path.join(DIR, 'install.mjs'))
if (!install.includes('`${mainId}.assets`')) fail('install.mjs：没有为主课打包五节分课')
if (!install.includes("'catalog', 'catalog.json'")) fail('install.mjs：没有写入主目录')

notes.push(`六页共 ${(IDS.reduce((sum, id) => sum + fs.statSync(path.join(DIR, `${id}.html`)).size, 0) / 1024 / 1024).toFixed(2)} MB`)
notes.push(`目录 ${catalog.products.length} 门，本地可用 ${catalog.localReplica?.installedCount ?? '?'} 门`)

for (const note of notes) console.log('· ' + note)
if (failures.length) {
  console.log('\n检查未通过：')
  for (const message of failures) console.log('  × ' + message)
  process.exit(1)
}
console.log('\n检查通过：主课、五节分课、目录、章节、下载范围与站点接入一致。')
