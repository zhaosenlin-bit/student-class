#!/usr/bin/env node
/*
 * 检查「直流电动机 · 原理一课」四页与网站目录的接入。
 *
 *   node tools/check-dc-motor.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MAIN = 'motor'
const SUBS = ['motor-why-it-turns', 'motor-anatomy', 'motor-factory']
const IDS = [MAIN, ...SUBS]
const failures = []
const fail = (message) => failures.push(message)
const read = (file) => fs.readFileSync(file, 'utf8')

const files = new Map([
  [MAIN, path.join(ROOT, 'custom', 'motor', 'index.html')],
  ...SUBS.map((id) => [id, path.join(ROOT, 'custom', id, 'index.html')]),
])

for (const [id, file] of files) {
  if (!fs.existsSync(file)) {
    fail(`${id}: 缺少 index.html`)
    continue
  }
  const html = read(file)
  if (!/^<!doctype html>/i.test(html)) fail(`${id}: 缺少 doctype`)
  if (!/<html lang="zh-CN">/.test(html)) fail(`${id}: 缺少 lang="zh-CN"`)
  if (Buffer.byteLength(html) < 10000) fail(`${id}: 页面小于 10 KB`)
  const external = [...html.matchAll(/https?:\/\/(?!www\.w3\.org)[^\s"'<>]+/g)]
    .map((match) => match[0])
    .filter((url) =>
      !url.startsWith('https://dl.polyhaven.org/file/ph-assets/HDRIs/') &&
      !url.startsWith('https://jcgt.org/published/0007/04/01/')
    )
  if (external.length) fail(`${id}: 外部地址 ${[...new Set(external)].slice(0, 3).join(', ')}`)
}

if (fs.existsSync(files.get(MAIN))) {
  const html = read(files.get(MAIN))
  for (const id of SUBS) {
    if (!html.includes(`/courseware/${id}.html`)) fail(`总览：缺少 ${id} 的入口`)
  }
}

const catalog = JSON.parse(read(path.join(ROOT, 'catalog', 'catalog.json')))
for (const id of IDS) {
  const product = catalog.products?.find((item) => item.id === id)
  if (!product) fail(`目录：缺少 ${id}`)
  else {
    if (product.launchUrl !== `courseware/${id}/index.html`) fail(`${id}: launchUrl 不正确`)
    if (!product.localInstalled || !product.onlineAccessible) fail(`${id}: 未标成可用课件`)
  }
}
const main = catalog.products?.find((item) => item.id === MAIN)
if (main?.edition !== 'integrated') fail('motor: 总览课需要标为 integrated')
if (JSON.stringify(main?.replacementIds || []) !== JSON.stringify(SUBS)) fail('motor: replacementIds 不完整')
if (JSON.stringify(catalog.courseReplacements?.[MAIN]?.productIds || []) !== JSON.stringify(SUBS)) {
  fail('courseReplacements.motor 不完整')
}

for (const id of SUBS) {
  const product = catalog.products?.find((item) => item.id === id)
  if (product?.splitFrom !== MAIN) fail(`${id}: splitFrom 不是 motor`)
}

const chapter = catalog.curriculum?.chapters?.find((item) => item.id === 'physics-chapter-20')
const chapterIds = chapter?.topics?.flatMap((topic) => topic.courseIds || []) || []
if (!IDS.every((id) => chapterIds.includes(id))) fail('九年级「电与磁」章节没有完整登记四页')

const scope = catalog.downloadScopes?.find((item) => item.id === 'physics-complete')
if (!IDS.every((id) => scope?.productIds?.includes(id))) fail('physics-complete 没有包含四页')

const app = read(path.join(ROOT, 'site', 'app.js'))
if (!app.includes('|lab-|motor|game-block-')) fail('site/app.js 未把 motor 系列按 plain 课件加载')
const guides = read(path.join(ROOT, 'site', 'course-operation-guides.js'))
for (const id of IDS) {
  const key = id === MAIN ? 'motor' : `'${id}'`
  if (!guides.includes(`${key}: {`)) fail(`操作指南缺少 ${id}`)
}

for (const id of IDS) {
  const product = catalog.products?.find((item) => item.id === id)
  const cover = String(product?.cover || '').replace(/^\/+/, '')
  const file = path.join(ROOT, 'custom', 'resourse-batch', 'covers', path.basename(cover))
  if (!cover || !fs.existsSync(file)) fail(`${id}: 封面缺失`)
}

if (failures.length) {
  for (const message of failures) console.log('× ' + message)
  process.exit(1)
}
console.log('检查通过：总览、三节分课、目录、章节、下载范围、封面与操作指南一致。')
