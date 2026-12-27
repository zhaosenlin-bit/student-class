/* Static + Chromium verification for the twenty rebuilt Grade-5 courseware pages.
 *
 *   node tools/verify-g5-skills.mjs
 *   node tools/verify-g5-skills.mjs --shots
 */
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import crypto from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '../../node_modules/playwright/index.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CW = path.join(ROOT, 'mirror', 'leqixiang', 'courseware')
const CATALOG = path.join(ROOT, 'mirror', 'leqixiang', 'catalog.json')
const SHOT_DIR = process.env.G5_SHOT_DIR || ''
const WANT_SHOTS = process.argv.includes('--shots') && !!SHOT_DIR
const CHROME = 'C:/Users/Administrator/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe'

const TITLES = {
  'lq-math-g5-polygon-area': '五年级数学 · 多边形的面积｜3D 等积割补台',
  'lq-science-g5-units': '五年级科学 · 3D 实验中心（11 个独立实验）',
  'lq-g5-math-para': '五年级数学 · 平行四边形的面积（3D）',
  'lq-g5-math-tri': '五年级数学 · 三角形的面积（3D）',
  'lq-g5-math-trap': '五年级数学 · 梯形的面积（3D）',
  'lq-g5-math-combo': '五年级数学 · 组合图形的面积（3D）',
  'lq-g5-math-box': '五年级数学 · 长方体与正方体（3D）',
  'lq-g5-math-factor': '五年级数学 · 因数与倍数（3D）',
  'lq-g5-math-frac': '五年级数学 · 分数的意义（3D）',
  'lq-g5-sci-light': '五年级科学 · 光与影（3D）',
  'lq-g5-sci-time': '五年级科学 · 计量时间（摆）（3D）',
  'lq-g5-sci-earth': '五年级科学 · 地球表面的变化（3D）',
  'lq-g5-sci-eco': '五年级科学 · 生物与环境（生态瓶）（3D）',
  'lq-g5-sci-heat': '五年级科学 · 热与温度（3D）',
  'lq-g5-sci-elec': '五年级科学 · 简单电路（3D）',
  'lq-g5-sci-float': '五年级科学 · 沉浮与浮力（3D）',
  'lq-g5-sci-sound': '五年级科学 · 声音与振动（3D）',
  'lq-g5-sci-friction': '五年级科学 · 摩擦力（3D）',
  'lq-g5-sci-lever': '五年级科学 · 杠杆平衡（3D）',
  'lq-g5-sci-magnet': '五年级科学 · 磁铁与电磁铁（3D）',
}
const IDS = Object.keys(TITLES)

const DEFAULTS = {
  'lq-math-g5-polygon-area': ['7', '个'],
  'lq-science-g5-units': ['11', '个'],
  'lq-g5-math-para': ['24', 'cm²'],
  'lq-g5-math-tri': ['12', 'cm²'],
  'lq-g5-math-trap': ['18', 'cm²'],
  'lq-g5-math-combo': ['24', 'cm²'],
  'lq-g5-math-box': ['12', 'cm³'],
  'lq-g5-math-factor': ['6', '个'],
  'lq-g5-math-frac': ['37.5', '%'],
  'lq-g5-sci-light': ['70.00', 'cm'],
  'lq-g5-sci-earth': ['7.20', 'mm'],
  'lq-g5-sci-eco': ['3.5', 'mg/L'],
  'lq-g5-sci-heat': ['48.80', '°C'],
  'lq-g5-sci-elec': ['1.50', 'A'],
  'lq-g5-sci-float': ['0.03', 'N'],
  'lq-g5-sci-sound': ['256', 'Hz'],
  'lq-g5-sci-friction': ['0.70', 'N'],
  'lq-g5-sci-lever': ['20', 'cm'],
  'lq-g5-sci-magnet': ['1.20', 'N'],
}

const failures = []
function check(ok, msg) {
  if (!ok) {
    failures.push(msg)
    console.log('  FAIL ' + msg)
  }
}
function stat(ok, msg) { console.log((ok ? '  PASS ' : '  FAIL ') + msg) }

function staticChecks() {
  console.log('== static checks ==')
  const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'))
  const products = Array.isArray(catalog.products) ? catalog.products : Object.values(catalog.products || {})
  const byId = new Map(products.filter((p) => p && p.id).map((p) => [p.id, p]))
  for (const id of IDS) {
    const file = path.join(CW, `${id}.html`)
    check(fs.existsSync(file), `${id}: file missing`)
    if (!fs.existsSync(file)) continue
    const html = fs.readFileSync(file, 'utf8')
    check(html.length > 30000, `${id}: file unexpectedly small (${html.length})`)
    check(html.includes(`<title>${TITLES[id]}</title>`), `${id}: title mismatch`)
    check(byId.get(id) && byId.get(id).title === TITLES[id], `${id}: catalog title mismatch`)
    check(html.includes('xiaobai:courseware-startup'), `${id}: handshake missing`)
    check(!/\{\{[A-Z_]+\}\}/.test(html), `${id}: unfilled template token`)
    check(!/<(?:script|link|img)[^>]+(?:src|href)=["'](?:https?:)?\/\//i.test(html), `${id}: external tag reference`)
    const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
    check(scripts.length >= 2, `${id}: expected inline scripts`)
    for (let i = 0; i < scripts.length; i++) {
      try { new Function(scripts[i][1]) } catch (err) { check(false, `${id}: script ${i} syntax: ${err.message}`) }
    }
    if (id === 'lq-g5-sci-time') {
      check(!/src=["']\.\/pendulum-clock\.bundle\.js/.test(html), 'sci-time: old bundle src still present')
      check(!/href=["']\.\/vendor\/fonts\/fonts\.css/.test(html), 'sci-time: old font link still present')
      check(html.includes('data:font/woff2;base64,'), 'sci-time: fonts not embedded')
      check(html.includes('window.LabKit'), 'sci-time: machine lab kit not inlined')
    }
    stat(true, `${id} static OK (${scripts.length} scripts)`)
  }
  console.log(`catalog sha256 ${crypto.createHash('sha256').update(fs.readFileSync(CATALOG)).digest('hex').slice(0, 16)}`)
}

async function text(page, sel) {
  return (await page.locator(sel).first().innerText()).trim()
}
async function setRange(page, sel, value) {
  await page.locator(sel).evaluate((el, v) => {
    el.value = String(v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
  await page.waitForTimeout(60)
}
async function dragCanvas(page, sel) {
  const box = await page.locator(sel).boundingBox()
  if (!box) return false
  const x = box.x + box.width * 0.46
  const y = box.y + box.height * 0.48
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 42, y + 16, { steps: 5 })
  await page.mouse.up()
  await page.waitForTimeout(80)
  return true
}

async function overflowProbe(page, mobile) {
  return page.evaluate((isMobile) => {
    const vw = window.innerWidth
    const docOverflow = document.documentElement.scrollWidth - vw
    const bad = []
    for (const el of document.querySelectorAll('.a-page *, .lab-ui *')) {
      if (el.closest('.sc-stage-box') || el.closest('.a-3d-host')) continue
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) continue
      const cs = getComputedStyle(el)
      if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') continue
      if (r.right > vw + 2 || r.left < -2) {
        bad.push(`${el.tagName.toLowerCase()}.${String(el.className || '').slice(0, 30)}[${Math.round(r.left)},${Math.round(r.right)}]`)
        if (bad.length >= 5) break
      }
    }
    return { docOverflow, bad, vw }
  }, mobile)
}

async function runPageChecks(browser, id) {
  console.log(`== ${id} ==`)
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
  const errors = []
  const external = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)) })
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)))
  page.on('request', (r) => {
    const u = r.url()
    if (!/^(file:|data:|blob:)/i.test(u)) external.push(u)
  })
  await page.route(/^https?:/, (route) => route.abort())
  await page.addInitScript(() => {
    window.__g5msgs = []
    window.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'xiaobai:courseware-startup') window.__g5msgs.push(ev.data)
    })
  })

  const url = pathToFileURL(path.join(CW, `${id}.html`)).href
  await page.goto(url, { waitUntil: 'load', timeout: 30000 })
  await page.waitForTimeout(id === 'lq-g5-sci-time' ? 2800 : 850)

  check(await page.title() === TITLES[id], `${id}: DOM title mismatch`)
  const msgs = await page.evaluate(() => window.__g5msgs || [])
  check(msgs.some((m) => m.version === 1 && m.courseId === id && m.phase === 'document-loaded'), `${id}: document-loaded handshake missing`)
  check(msgs.some((m) => m.version === 1 && m.courseId === id && m.phase === 'ready'), `${id}: ready handshake missing`)

  if (id === 'lq-g5-sci-time') {
    const big = await text(page, '.lab-big')
    check(big.includes('33.4') && big.includes('次/分'), `sci-time: default cycle expected 33.4 次/分, got ${big}`)
  } else {
    const metric = await text(page, '#a-metric-value')
    const unit = await text(page, '.a-metric i')
    const expected = DEFAULTS[id]
    check(metric === expected[0] && unit === expected[1], `${id}: default metric expected ${expected.join(' ')}, got ${metric} ${unit}`)
  }

  for (const [w, h, mobile] of [[1600, 900, false], [1440, 900, false], [390, 844, true]]) {
    await page.setViewportSize({ width: w, height: h })
    await page.waitForTimeout(mobile ? 260 : 120)
    const probe = await overflowProbe(page, mobile)
    check(probe.docOverflow <= 1 && probe.bad.length === 0, `${id}: overflow at ${w}x${h}: doc=${probe.docOverflow} bad=${probe.bad.join(', ')}`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(180)

  if (id === 'lq-math-g5-polygon-area') {
    await page.locator('#hubModeBtns button[data-mode="tri"]').click()
    check((await text(page, '#hubPreviewTag')).includes('三角形'), 'math-hub: tri mode tag')
    check((await page.locator('#hubOpenBtn').getAttribute('href')) === 'lq-g5-math-tri.html', 'math-hub: tri open link')
    await page.locator('#hubStepBtns button[data-step="3"]').click()
    check((await text(page, '#hubCaption')).includes('12 cm²'), 'math-hub: tri final caption')
    await page.locator('#hubNextBtn').click()
    await page.locator('.hub-card[data-card="combo"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#hubPreviewTag')).includes('组合图形'), 'math-hub: card selection')
    check((await page.locator('#hubOpenBtn').getAttribute('href')) === 'lq-g5-math-combo.html', 'math-hub: combo open link')
  } else if (id === 'lq-science-g5-units') {
    check(await page.locator('#sciHubStations .hub-station').count() === 11, 'science-hub: station count')
    check(await page.locator('#sciHubCards .hub-card').count() === 11, 'science-hub: card count')
    await page.locator('#sciHubStations .hub-station[data-idx="4"]').click()
    await page.waitForTimeout(160)
    check((await text(page, '#sciHubCorner')).includes('热与温度'), 'science-hub: station 4 corner')
    check((await page.locator('#sciHubOpen').getAttribute('href')).includes('lq-g5-sci-heat.html'), 'science-hub: station 4 open link')
    await page.locator('#sciHubSpin').click()
    check((await page.locator('#sciHubSpin').getAttribute('aria-pressed')) === 'true', 'science-hub: spin on')
    await page.locator('#sciHubReset').click()
    await page.locator('#sciHubNext').click()
    check((await text(page, '#sciHubReadName')).includes('简单电路'), 'science-hub: next station')
    await page.locator('#sciHubPrev').click()
    await page.locator('#sciHubCards .hub-card[data-idx="2"]').click()
    await page.waitForTimeout(160)
    check((await text(page, '#sciHubReadName')).includes('地球表面的变化'), 'science-hub: card selection')
    await page.keyboard.press('ArrowRight')
    check((await text(page, '#sciHubReadName')).includes('生物与环境'), 'science-hub: keyboard next')
    await page.locator('#sciHubStations .hub-station[data-idx="7"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#sciHubCorner')).includes('声音与振动'), 'science-hub: station 7 corner')
    check((await page.locator('#sciHubOpen').getAttribute('href')).includes('lq-g5-sci-sound.html'), 'science-hub: station 7 open link')
    await page.locator('#sciHubStations .hub-station[data-idx="8"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#sciHubCorner')).includes('摩擦力'), 'science-hub: station 8 corner')
    check((await page.locator('#sciHubOpen').getAttribute('href')).includes('lq-g5-sci-friction.html'), 'science-hub: station 8 open link')
    await page.locator('#sciHubStations .hub-station[data-idx="9"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#sciHubCorner')).includes('杠杆平衡'), 'science-hub: station 9 corner')
    check((await page.locator('#sciHubOpen').getAttribute('href')).includes('lq-g5-sci-lever.html'), 'science-hub: station 9 open link')
    await page.locator('#sciHubStations .hub-station[data-idx="10"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#sciHubCorner')).includes('磁铁与电磁铁'), 'science-hub: station 10 corner')
    check((await page.locator('#sciHubOpen').getAttribute('href')).includes('lq-g5-sci-magnet.html'), 'science-hub: station 10 open link')
    await page.locator('#sciHubSpin').click()
    check((await page.locator('#sciHubSpin').getAttribute('aria-pressed')) === 'false', 'science-hub: spin off')
    await dragCanvas(page, '#scienceHubHost canvas')
  } else if (id === 'lq-g5-math-para') {
    await setRange(page, '#bRange', 8)
    check((await text(page, '#a-metric-value')) === '32', 'math-para: b=8 metric 32')
    await page.locator('#stepBtns button[data-step="2"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#shapeOut')).includes('长方形'), 'math-para: assembled shape')
  } else if (id === 'lq-g5-math-tri') {
    await setRange(page, '#triBRange', 8)
    await setRange(page, '#triHRange', 6)
    check((await text(page, '#a-metric-value')) === '24', 'math-tri: area 24')
    await page.locator('#triStepBtns button[data-step="2"]').click()
    await page.waitForTimeout(750)
    check((await text(page, '#triRelationOut')).includes('一半'), 'math-tri: rotate/join state')
  } else if (id === 'lq-g5-math-trap') {
    await setRange(page, '#trapARange', 2)
    await setRange(page, '#trapBRange', 8)
    await setRange(page, '#trapHRange', 5)
    check((await text(page, '#a-metric-value')) === '25', 'math-trap: area 25')
    await page.locator('#trapStepBtns button[data-step="2"]').click()
    await page.waitForTimeout(750)
    check((await text(page, '#trapRelationOut')).includes('一半'), 'math-trap: rotate/join state')
  } else if (id === 'lq-g5-math-combo') {
    await setRange(page, '#comboBRange', 8)
    await setRange(page, '#comboH1Range', 4)
    await setRange(page, '#comboH2Range', 2)
    check((await text(page, '#a-metric-value')) === '40', 'math-combo: area 40')
    await page.locator('#comboStepBtns button[data-step="3"]').click()
    await page.waitForTimeout(450)
    check((await text(page, '#comboTotalOut')).includes('40'), 'math-combo: total readout')
  } else if (id === 'lq-g5-math-box') {
    await setRange(page, '#boxARange', 4)
    check((await text(page, '#boxVolumeOut')) === '16 cm³', 'math-box: volume 16')
    await page.locator('.a-preset-row button[data-a="3"][data-b="3"][data-c="3"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#boxVolumeOut')) === '27 cm³' && (await text(page, '#boxTypeOut')) === '正方体', 'math-box: cube preset')
    await page.locator('#boxStepBtns button[data-step="1"]').click()
    check((await text(page, '#boxCorner')).includes('分层'), 'math-box: layer step')
    await dragCanvas(page, '#boxHost canvas')
  } else if (id === 'lq-g5-math-factor') {
    await page.locator('.a-preset-row button[data-n="17"]').click()
    check((await text(page, '#a-metric-value')) === '2' && (await text(page, '#factorTypeOut')).includes('质数'), 'math-factor: 17 prime')
    await page.locator('.a-preset-row button[data-n="24"]').click()
    check((await text(page, '#a-metric-value')) === '8', 'math-factor: 24 has 8 factors')
    const pairs = page.locator('#factorPairBtns button')
    check(await pairs.count() >= 2, 'math-factor: factor pair buttons')
    await pairs.nth(1).click()
    await page.waitForTimeout(80)
    check((await text(page, '#factorPairLabel')).length > 0, 'math-factor: pair switch')
  } else if (id === 'lq-g5-math-frac') {
    await page.locator('#fracAddBtn').click()
    check((await text(page, '#fracFracOut')) === '4/8' && (await text(page, '#fracPctOut')) === '50%', 'math-frac: add')
    await page.locator('#fracClearBtn').click()
    check((await text(page, '#fracPctOut')) === '0%', 'math-frac: clear')
    await page.locator('#fracAllBtn').click()
    check((await text(page, '#fracPctOut')) === '100%', 'math-frac: all')
    await setRange(page, '#fracNRange', 10)
    await setRange(page, '#fracKRange', 3)
    check((await text(page, '#fracPctOut')) === '30%', 'math-frac: 3/10 = 30%')
  } else if (id === 'lq-g5-sci-light') {
    await page.locator('.a-preset-row button[data-d1="60"]').click()
    await page.waitForTimeout(100)
    check((await text(page, '#a-metric-value')) === '83.33', 'sci-light: near preset 83.33')
    await page.locator('.a-preset-row button[data-d1="100"][data-d2="40"]').click()
    await page.waitForTimeout(100)
    check((await text(page, '#a-metric-value')) === '70.00', 'sci-light: default preset 70.00')
    await setRange(page, '#lightD2Range', 80)
    check((await text(page, '#a-metric-value')) === '90.00', 'sci-light: d2=80 -> 90.00')
    await page.locator('.a-preset-row button[data-d1="100"][data-d2="80"][data-ho="60"]').click()
    await page.waitForTimeout(100)
    check((await text(page, '#a-metric-value')) === '108.00', 'sci-light: far preset 108.00')
    await dragCanvas(page, '#lightHost canvas')
  } else if (id === 'lq-g5-sci-earth') {
    await page.locator('.a-preset-row button[data-rain="5"]').click()
    await page.waitForTimeout(180)
    check((await text(page, '#a-metric-value')) === '20.00', 'sci-earth: storm 20.00')
    check((await text(page, '#earthReadSediment')).includes('32.00'), 'sci-earth: sediment 32.00 g')
    await page.locator('.a-preset-row button[data-rain="1"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#a-metric-value')) === '0.80', 'sci-earth: light rain 0.80')
    await page.locator('.a-preset-row button[data-rain="3"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#a-metric-value')) === '7.20', 'sci-earth: default back 7.20')
    await dragCanvas(page, '#earthHost canvas')
  } else if (id === 'lq-g5-sci-eco') {
    await page.locator('.a-preset-row button[data-plants="1"][data-fish="2"][data-big="0"]').click()
    await page.waitForTimeout(150)
    check((await text(page, '#a-metric-value')) === '0', 'sci-eco: balanced oxy 0')
    check((await text(page, '#ecoReadStable')).includes('95.2'), 'sci-eco: stable 95.2%')
    await page.locator('.a-preset-row button[data-plants="4"][data-fish="3"][data-big="1"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#a-metric-value')) === '3.5', 'sci-eco: default 3.5')
    check(await page.locator('#ecoFlowSvg .sc-node').count() === 8, 'sci-eco: 8 flow nodes')
    check(await page.locator('#ecoFlowSvg .sc-edge').count() === 12, 'sci-eco: 12 flow edges')
    await page.locator('#ecoFlowNext').click()
    check((await text(page, '#ecoFlowStep')).includes('FLOW 01'), 'sci-eco: flow next')
    await page.locator('#ecoFlowSvg .sc-node').first().click()
    check((await text(page, '#ecoFlowTitle')).includes('阳光'), 'sci-eco: flow node click')
    await page.locator('#ecoFlowPlay').click()
    check((await page.locator('#ecoFlowPlay').getAttribute('aria-pressed')) === 'true', 'sci-eco: flow auto on')
    await page.waitForTimeout(2300)
    await page.locator('#ecoFlowPlay').click()
    check((await page.locator('#ecoFlowPlay').getAttribute('aria-pressed')) === 'false', 'sci-eco: flow auto off')
    await page.locator('#ecoFlowReset').click()
    await dragCanvas(page, '#ecoHost canvas')
  } else if (id === 'lq-g5-sci-heat') {
    await page.locator('.a-preset-row button[data-power="1"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#a-metric-value')) === '24.80', 'sci-heat: small fire 24.80')
    await page.locator('.a-preset-row button[data-power="3"]').click()
    await page.waitForTimeout(120)
    check((await text(page, '#a-metric-value')) === '48.80', 'sci-heat: default 48.80')
    await page.locator('#heatRunBtn').click()
    await page.waitForTimeout(250)
    check((await text(page, '#heatStateOut')) === '热胀上升', 'sci-heat: heating state')
    await dragCanvas(page, '#heatHost canvas')
  } else if (id === 'lq-g5-sci-elec') {
    await page.locator('#elecSwitchBtn').click()
    check((await text(page, '#a-metric-value')) === '0.00' && (await text(page, '#elecCorner')) === '开关断开', 'sci-elec: button open circuit')
    await page.locator('#elecSwitchBtn').click()
    check((await text(page, '#a-metric-value')) === '1.50', 'sci-elec: button closed circuit')
    await page.locator('.a-preset-row button[data-volt="9"]').click()
    await page.waitForTimeout(100)
    check((await text(page, '#a-metric-value')) === '4.50', 'sci-elec: 9V / 2Ω -> 4.50A')
    await page.locator('#elecResetBtn').click()
    await page.waitForTimeout(100)
    check((await text(page, '#a-metric-value')) === '1.50', 'sci-elec: reset 1.50A')
    let hit3d = false
    const box = await page.locator('#elecHost canvas').boundingBox()
    if (box) {
      for (const fy of [0.68, 0.62, 0.74, 0.56, 0.80]) {
        for (const fx of [0.55, 0.60, 0.65, 0.50, 0.70]) {
          await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy)
          await page.waitForTimeout(55)
          if ((await text(page, '#a-metric-value')) === '0.00') { hit3d = true; break }
        }
        if (hit3d) break
      }
    }
    check(hit3d, 'sci-elec: clicking 3D knife switch toggles circuit')
    await page.locator('#elecResetBtn').click()
    await dragCanvas(page, '#elecHost canvas')
  } else if (id === 'lq-g5-sci-float') {
    await page.locator('.a-preset-row button[data-rho="2"]').click()
    await page.waitForTimeout(130)
    check((await text(page, '#floatStateOut')) === '下沉', 'sci-float: iron sinks')
    await page.locator('.a-preset-row button[data-rho="1.1"]').click()
    await page.waitForTimeout(130)
    check((await text(page, '#floatStateOut')) === '悬浮', 'sci-float: egg suspends')
    await page.locator('.a-preset-row button[data-rho="0.6"]').click()
    await setRange(page, '#floatVolRange', 5)
    check((await text(page, '#a-metric-value')) === '0.05' && (await text(page, '#floatStateOut')) === '上浮', 'sci-float: vol=5 -> 0.05N floats')
    await page.locator('#floatDropBtn').click()
    await page.waitForTimeout(200)
    await dragCanvas(page, '#floatHost canvas')
  } else if (id === 'lq-g5-sci-sound') {
    await page.locator('.a-preset-row button[data-freq="480"]').click()
    await page.waitForTimeout(80)
    check((await text(page, '#a-metric-value')) === '480', 'sci-sound: high-frequency preset 480Hz')
    await setRange(page, '#soundAmpRange', 100)
    check((await text(page, '#soundReadAmp')) === '1.20 mm' && (await text(page, '#soundReadDb')) === '80.0 dB', 'sci-sound: amp=100 -> 1.20mm / 80.0dB')
    await page.locator('#soundStrikeBtn').click()
    await page.waitForTimeout(80)
    check((await text(page, '#soundCorner')).includes('音叉正在振动'), 'sci-sound: strike keeps fork vibrating')
    await dragCanvas(page, '#soundHost canvas')
  } else if (id === 'lq-g5-sci-friction') {
    await page.locator('.a-preset-row button[data-mu="0.6"]').click()
    await page.waitForTimeout(80)
    check((await text(page, '#a-metric-value')) === '2.40', 'sci-friction: rough surface 2.40N')
    await page.locator('#frictionPullBtn').click()
    await page.waitForTimeout(60)
    check((await text(page, '#frictionReadState')) === '匀速拉动中', 'sci-friction: pull state active')
    await dragCanvas(page, '#frictionHost canvas')
  } else if (id === 'lq-g5-sci-lever') {
    await page.locator('.a-preset-row button[data-f1="3"]').click()
    await page.waitForTimeout(80)
    check((await text(page, '#a-metric-value')) === '45', 'sci-lever: 3N x 30cm / 2N -> 45cm')
    await page.locator('#leverResetBtn').click()
    await page.waitForTimeout(80)
    check((await text(page, '#a-metric-value')) === '20', 'sci-lever: reset to 20cm')
    await dragCanvas(page, '#leverHost canvas')
  } else if (id === 'lq-g5-sci-magnet') {
    check((await text(page, '#magnetReadClips')) === '15 枚', 'sci-magnet: default attracts 15 clips')
    await page.locator('#magnetSwitchBtn').click()
    check((await text(page, '#a-metric-value')) === '0.00' && (await text(page, '#magnetReadClips')) === '0 枚', 'sci-magnet: open circuit removes magnetism')
    await page.locator('#magnetSwitchBtn').click()
    await page.locator('#magnetCoreBtn').click()
    check((await text(page, '#a-metric-value')) === '0.42' && (await text(page, '#magnetReadClips')) === '5 枚', 'sci-magnet: removing core -> 0.42N / 5 clips')
    await page.locator('.a-preset-row button[data-turns="120"]').click()
    await page.waitForTimeout(80)
    check((await text(page, '#a-metric-value')) === '4.80', 'sci-magnet: 120 turns / 2A -> 4.80N')
    await dragCanvas(page, '#magnetHost canvas')
  } else if (id === 'lq-g5-sci-time') {
    await page.locator('.g5-presets button[data-l="1"]').click()
    await page.waitForTimeout(260)
    const one = await text(page, '.lab-big')
    check(one.includes('29.9') && one.includes('次/分'), `sci-time: 1.00m cycle 29.9, got ${one}`)
    await page.locator('.g5-presets button[data-l="0.5"]').click()
    await page.waitForTimeout(260)
    const half = await text(page, '.lab-big')
    check(half.includes('42.3'), `sci-time: 0.50m cycle 42.3, got ${half}`)
    await page.locator('.g5-presets button[data-l="0.8"]').click()
    await page.waitForTimeout(260)
    check((await text(page, '.lab-big')).includes('33.4'), 'sci-time: back to 0.80m 33.4')
    for (const k of ['explode', 'cut', 'xray', 'slow', 'labels']) {
      await page.locator(`.lab-modes button[data-k="${k}"]`).click()
      await page.waitForTimeout(80)
      check(((await page.locator(`.lab-modes button[data-k="${k}"]`).getAttribute('class')) || '').includes('act'), `sci-time: mode ${k} active`)
    }
    await page.locator('.lab-modes button[data-k="break"]').click()
    await page.waitForTimeout(100)
    check(((await page.locator('.lab-modes button[data-k="break"]').getAttribute('class')) || '').includes('act'), 'sci-time: break mode active')
    await dragCanvas(page, '#lab-gl')
  }

  check(errors.length === 0, `${id}: runtime errors: ${errors.join(' | ')}`)
  check(external.length === 0, `${id}: external requests: ${external.join(', ')}`)

  if (WANT_SHOTS && ['lq-math-g5-polygon-area', 'lq-science-g5-units', 'lq-g5-math-para', 'lq-g5-math-box', 'lq-g5-sci-light', 'lq-g5-sci-eco', 'lq-g5-sci-elec', 'lq-g5-sci-time', 'lq-g5-sci-sound', 'lq-g5-sci-friction', 'lq-g5-sci-lever', 'lq-g5-sci-magnet'].includes(id)) {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(350)
    await page.screenshot({ path: path.join(SHOT_DIR, `${id}.png`) })
  }
  if (WANT_SHOTS && id === 'lq-science-g5-units') {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(SHOT_DIR, 'science-hub-mobile.png') })
  }
  await page.close()
}

async function httpIframeChecks(browser) {
  console.log('== HTTP /courseware iframe handshake ==')
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1')
    if (u.pathname.startsWith('/courseware/')) {
      const id = u.pathname.slice('/courseware/'.length).replace(/\.html$/, '')
      const file = path.join(CW, `${id}.html`)
      if (!IDS.includes(id) || !fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(fs.readFileSync(file))
      return
    }
    if (u.pathname === '/test-frame') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end('<!doctype html><meta charset="utf-8"><body style="margin:0"><script>window.__msgs=[];addEventListener("message",e=>{if(e.data&&e.data.type==="xiaobai:courseware-startup")window.__msgs.push(e.data)})</script></body>')
      return
    }
    res.writeHead(404); res.end('not found')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const context = await browser.newContext({ viewport: { width: 1100, height: 760 } })
  const page = await context.newPage()
  const external = []
  page.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${port}/`)) external.push(r.url()) })
  await page.goto(`http://127.0.0.1:${port}/test-frame`, { waitUntil: 'load' })
  for (const id of IDS) {
    const msgs = await page.evaluate((courseId) => new Promise((resolve) => {
      window.__msgs = []
      const old = document.getElementById('frame')
      if (old) old.remove()
      const frame = document.createElement('iframe')
      frame.id = 'frame'
      frame.style.cssText = 'width:1000px;height:700px;border:0'
      frame.onload = () => setTimeout(() => resolve(window.__msgs.slice()), 420)
      frame.src = `/courseware/${courseId}?local=1`
      document.body.appendChild(frame)
    }), id)
    const loaded = msgs.some((m) => m.courseId === id && m.phase === 'document-loaded')
    const ready = msgs.some((m) => m.courseId === id && m.phase === 'ready')
    check(loaded && ready, `iframe ${id}: handshake loaded=${loaded} ready=${ready} msgs=${JSON.stringify(msgs)}`)
    stat(loaded && ready, `iframe ${id} handshake`)
  }
  check(external.length === 0, `HTTP test external requests: ${external.join(', ')}`)
  await context.close()
  await new Promise((resolve) => server.close(resolve))
}

staticChecks()
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--do-not-de-elevate'],
})
try {
  for (const id of IDS) await runPageChecks(browser, id)
  await httpIframeChecks(browser)
} finally {
  await browser.close()
}

if (failures.length) {
  console.log(`\nFAILED: ${failures.length} problem(s)`)
  process.exitCode = 1
} else {
  console.log('\nALL CHECKS PASSED')
}
