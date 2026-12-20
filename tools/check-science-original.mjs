#!/usr/bin/env node
/*
 * 检查乐启享原创科学实验三页、封面、许可说明和网站接入。
 *
 *   node tools/check-science-original.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'custom', 'science-original')
const IDS = ['science-sound-travel', 'science-water-states', 'science-solar-system']
const SOURCES = ['sound-travel.html', 'water-states.html', 'solar-system.html']
const failures = []
const fail = (message) => failures.push(message)
const read = (file) => fs.readFileSync(file, 'utf8')

IDS.forEach((id, index) => {
  const file = path.join(DIR, SOURCES[index])
  if (!fs.existsSync(file)) {
    fail(`缺少 ${SOURCES[index]}`)
    return
  }
  const html = read(file)
  if (!/^<!doctype html>/i.test(html)) fail(`${id}: 缺少 doctype`)
  if (!/<html lang="zh-CN">/.test(html)) fail(`${id}: 缺少 lang="zh-CN"`)
  if (!html.includes(`<title>`) || !html.includes('乐启享互动课件</title>')) fail(`${id}: 标题不正确`)
  if (Buffer.byteLength(html) < 12000) fail(`${id}: 页面过小`)
  if (/<script[^>]+src=|<link[^>]+stylesheet[^>]+href="https?:/i.test(html)) fail(`${id}: 含外部依赖`)
  const external = [...html.matchAll(/https?:\/\/(?!www\.w3\.org)[^\s"'<>]+/g)].map((match) => match[0])
  if (external.length) fail(`${id}: 外部地址 ${external[0]}`)
  if (!/<canvas\b/.test(html) || !/<input[^>]+type="range"/.test(html) || !/<button\b/.test(html)) {
    fail(`${id}: 缺少画布、滑块或按钮交互`)
  }
  const cover = path.join(DIR, 'covers', `${id}.svg`)
  if (!fs.existsSync(cover) || !read(cover).includes('<svg')) fail(`${id}: 封面缺失`)
})

if (!read(path.join(DIR, 'README.md')).includes('可离线打开')) fail('README 缺少离线说明')
if (!read(path.join(DIR, 'install.mjs')).includes('course-covers-v13')) fail('安装脚本没有复制封面')

const catalog = JSON.parse(read(path.join(ROOT, 'catalog', 'catalog.json')))
for (const id of IDS) {
  const product = catalog.products?.find((item) => item.id === id)
  if (!product) fail(`主目录没有登记 ${id}`)
  else {
    if (product.launchUrl !== `courseware/${id}/index.html`) fail(`${id}: launchUrl 不正确`)
    if (product.cover !== `/images/course-covers-v13/${id}.svg`) fail(`${id}: 封面路径不正确`)
    if (!product.localInstalled || !product.onlineAccessible) fail(`${id}: 未标为可用课件`)
  }
}
if (catalog.localReplica?.totalCount !== catalog.products.length) fail('目录总数与实际条目不一致')

const app = read(path.join(ROOT, 'site', 'app.js'))
if (!app.includes('|lightlab|science-|game-block-')) fail('site/app.js 没有按 plain 课件加载 science 系列')
const guides = read(path.join(ROOT, 'site', 'course-operation-guides.js'))
for (const id of IDS) {
  if (!guides.includes(`'${id}': {`)) fail(`操作指南缺少 ${id}`)
}

if (failures.length) {
  for (const message of failures) console.log('× ' + message)
  process.exit(1)
}
console.log('检查通过：三节原创科学实验、封面、目录、离线说明与站点接入一致。')
