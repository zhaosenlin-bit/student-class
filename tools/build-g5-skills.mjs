/* Build the twenty Grade-5 courseware pages from the local skill templates.
 *
 *   node tools/build-g5-skills.mjs
 *
 * Sources: tools/g5-skill-templates/ (anatomy, hubs, machine, fonts, bundles)
 * Output:  mirror/leqixiang/courseware/<id>.html
 * Every output is self-contained: CSS, JS, Three.js, fonts and machine lab kit
 * are inlined so the pages work from file:// without any network request.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TPL = path.join(ROOT, 'tools', 'g5-skill-templates')
const OUT = path.join(ROOT, 'mirror', 'leqixiang', 'courseware')
const CATALOG = path.join(ROOT, 'mirror', 'leqixiang', 'catalog.json')

const read = (rel) => fs.readFileSync(path.join(TPL, rel), 'utf8')
const escapeScript = (src) => src.replace(/<\/script>/gi, '<\\/script>')

const COMMON_CSS = read('anatomy/common.css')
const COMMON_JS = escapeScript(read('anatomy/common.js'))
const THREE_BUNDLE = escapeScript(read('three.bundle.js'))
const THREE_LAB = escapeScript(read('three-lab.js'))
const MACHINE_BUNDLE = escapeScript(read('machine-labkit.bundle.js'))

function fontFace(family, style, weight, file) {
  const b64 = fs.readFileSync(path.join(TPL, 'fonts', file)).toString('base64')
  return `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:swap;src:url("data:font/woff2;base64,${b64}") format("woff2")}`
}

const PENDULUM_FONT_CSS = [
  fontFace('Instrument Serif', 'italic', '400', 'instrument-serif-italic.woff2'),
  fontFace('Instrument Serif', 'normal', '400', 'instrument-serif-regular.woff2'),
  fontFace('Inter', 'normal', '400 700', 'inter-latin.woff2'),
  fontFace('JetBrains Mono', 'normal', '400 700', 'jetbrains-mono-latin.woff2'),
].join('\n')

const BACK_MATH = { href: 'lq-math-g5-polygon-area.html', text: '← 返回数学实验中心' }
const BACK_SCI = { href: 'lq-science-g5-units.html', text: '← 返回科学实验中心' }

const PAGES = [
  {
    id: 'lq-g5-math-para', kind: 'anatomy', js: 'anatomy/math-para.js', body: 'anatomy/math-para.html',
    title: '五年级数学 · 平行四边形的面积（3D）', subject: '数学', kicker: 'GRADE 5 MATH · 等积割补',
    sub: '沿高剪开平行四边形，把三角片平移拼成长方形；拖动底和高，面积与拼合过程实时联动。',
    metricLabel: '面积', metricValue: '24', unit: 'cm²', metricState: '拖动滑块或点击割补步骤',
    back: BACK_MATH, subjectEn: 'MATHEMATICS', three: false,
  },
  {
    id: 'lq-g5-math-tri', kind: 'anatomy', js: 'anatomy/math-tri.js', body: 'anatomy/math-tri.html',
    title: '五年级数学 · 三角形的面积（3D）', subject: '数学', kicker: 'GRADE 5 MATH · 倍拼法',
    sub: '复制一个完全一样的三角形，旋转 180° 拼成平行四边形，再取一半得到三角形面积。',
    metricLabel: '面积', metricValue: '12', unit: 'cm²', metricState: '点击“复制一个”开始倍拼',
    back: BACK_MATH, subjectEn: 'MATHEMATICS', three: false,
  },
  {
    id: 'lq-g5-math-trap', kind: 'anatomy', js: 'anatomy/math-trap.js', body: 'anatomy/math-trap.html',
    title: '五年级数学 · 梯形的面积（3D）', subject: '数学', kicker: 'GRADE 5 MATH · 倍拼法',
    sub: '复制全等梯形并旋转 180°，拼成底为 (a+b) 的平行四边形，理解梯形面积公式的由来。',
    metricLabel: '面积', metricValue: '18', unit: 'cm²', metricState: '点击“复制一个”开始倍拼',
    back: BACK_MATH, subjectEn: 'MATHEMATICS', three: false,
  },
  {
    id: 'lq-g5-math-combo', kind: 'anatomy', js: 'anatomy/math-combo.js', body: 'anatomy/math-combo.html',
    title: '五年级数学 · 组合图形的面积（3D）', subject: '数学', kicker: 'GRADE 5 MATH · 分割法',
    sub: '沿屋檐画出分割线，把房子形墙面分成长方形和三角形，分别求面积再相加。',
    metricLabel: '面积', metricValue: '24', unit: 'cm²', metricState: '拖动滑块或点击步骤开始分割',
    back: BACK_MATH, subjectEn: 'MATHEMATICS', three: false,
  },
  {
    id: 'lq-g5-math-box', kind: 'anatomy', js: 'anatomy/math-box.js', body: 'anatomy/math-box.html',
    title: '五年级数学 · 长方体与正方体（3D）', subject: '数学', kicker: 'GRADE 5 MATH · 三维体积',
    sub: '用 1 cm³ 单位方块堆成长方体：分层展开、整体堆叠，同时读出体积、表面积和棱长总和。',
    metricLabel: '体积', metricValue: '12', unit: 'cm³', metricState: '2 层 × 每层 6 个 = 12 个',
    back: BACK_MATH, subjectEn: 'MATHEMATICS', three: true,
  },
  {
    id: 'lq-g5-math-factor', kind: 'anatomy', js: 'anatomy/math-factor.js', body: 'anatomy/math-factor.html',
    title: '五年级数学 · 因数与倍数（3D）', subject: '数学', kicker: 'GRADE 5 MATH · 方块阵列',
    sub: '把 n 个小方块排成整齐矩形，每行个数与行数就是一对因数；换数字、换排法找因数。',
    metricLabel: '因数个数', metricValue: '6', unit: '个', metricState: '12 是合数 · 当前阵列 6 × 2',
    back: BACK_MATH, subjectEn: 'MATHEMATICS', three: false,
  },
  {
    id: 'lq-g5-math-frac', kind: 'anatomy', js: 'anatomy/math-frac.js', body: 'anatomy/math-frac.html',
    title: '五年级数学 · 分数的意义（3D）', subject: '数学', kicker: 'GRADE 5 MATH · 整体与部分',
    sub: '切分圆形蛋糕并取走若干份，把分数、小数和百分数放在同一个模型里对照理解。',
    metricLabel: '百分数', metricValue: '37.5', unit: '%', metricState: '3/8 = 0.375 · 分数单位 1/8',
    back: BACK_MATH, subjectEn: 'MATHEMATICS', three: false,
  },
  {
    id: 'lq-g5-sci-light', kind: 'anatomy', js: 'anatomy/sci-light.js', body: 'anatomy/sci-light.html',
    title: '五年级科学 · 光与影（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 光学实验',
    sub: '手电筒、木块、白屏与卷尺组成三维光路；调距离和物高，观察影子沿直线投到白屏上。',
    metricLabel: '影子高度', metricValue: '70.00', unit: 'cm', metricState: '光沿直线传播 · 相似三角形',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-time', kind: 'machine', title: '五年级科学 · 计量时间（摆）（3D）', subject: '科学',
  },
  {
    id: 'lq-g5-sci-earth', kind: 'anatomy', js: 'anatomy/sci-earth.js', body: 'anatomy/sci-earth.html',
    title: '五年级科学 · 地球表面的变化（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 地表演化',
    sub: '四层立体岩层接受人工降雨，调节雨量和年数，观察 V 形峡谷被切出、泥沙被带走。',
    metricLabel: '侵蚀深度', metricValue: '7.20', unit: 'mm', metricState: '3 级雨量 × 3 年 · 带走泥沙 11.52 g',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-eco', kind: 'anatomy', js: 'anatomy/sci-eco.js', body: 'anatomy/sci-eco.html',
    title: '五年级科学 · 生物与环境（生态瓶）（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 生态平衡',
    sub: '玻璃生态瓶里有水草、小鱼和大鱼；调节数量，读溶氧仪、食物余量与稳定度，再沿流程图追踪物质循环。',
    metricLabel: '溶氧余量', metricValue: '3.5', unit: 'mg/L', metricState: '食物余量 0.4 份/天 · 稳定度 65.3%',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-heat', kind: 'anatomy', js: 'anatomy/sci-heat.js', body: 'anatomy/sci-heat.html',
    title: '五年级科学 · 热与温度（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 热学实验',
    sub: '酒精灯加热烧杯，调火力与时间，观察火焰、温度计红色液柱和水温同步变化。',
    metricLabel: '水温', metricValue: '48.80', unit: '°C', metricState: '3 档 × 4 min · 液柱 2.58 cm',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-elec', kind: 'anatomy', js: 'anatomy/sci-elec.js', body: 'anatomy/sci-elec.html',
    title: '五年级科学 · 简单电路（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 电路实验',
    sub: '电池、导线、开关、灯泡和电流表连成一圈；点按钮或直接点 3D 开关，看电流与亮度变化。',
    metricLabel: '电流', metricValue: '1.50', unit: 'A', metricState: '电路闭合 · 灯泡亮度 75%',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-float', kind: 'anatomy', js: 'anatomy/sci-float.js', body: 'anatomy/sci-float.html',
    title: '五年级科学 · 沉浮与浮力（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 沉浮实验',
    sub: '调物体密度、体积和液体密度，放物入水后读重力与浮力，判断上浮、悬浮还是下沉。',
    metricLabel: '浮力', metricValue: '0.03', unit: 'N', metricState: '上浮 · ρ物 0.8 < ρ液 1.0',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-sound', kind: 'anatomy', js: 'anatomy/sci-sound.js', body: 'anatomy/sci-sound.html',
    title: '五年级科学 · 声音与振动（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 声学实验',
    sub: '敲击音叉使它振动，调节频率和振幅，观察叉股振动、声波光点与响度表，理解音调和响度的变化。',
    metricLabel: '频率', metricValue: '256', unit: 'Hz', metricState: '中音 · 振幅 0.72 mm · 68.0 dB',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-friction', kind: 'anatomy', js: 'anatomy/sci-friction.js', body: 'anatomy/sci-friction.html',
    title: '五年级科学 · 摩擦力（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 力学实验',
    sub: '把物块放在不同粗糙程度的接触面上，改变压力并用弹簧秤匀速拉动，比较滑动摩擦力的大小。',
    metricLabel: '滑动摩擦力', metricValue: '0.70', unit: 'N', metricState: '木板 · μ 0.35 × 压力 2.0 N',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-lever', kind: 'anatomy', js: 'anatomy/sci-lever.js', body: 'anatomy/sci-lever.html',
    title: '五年级科学 · 杠杆平衡（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 简单机械',
    sub: '在杠杆尺两侧挂上钩码，调钩码重和力臂，观察右侧钩码如何移动到使杠杆平衡的位置。',
    metricLabel: '右侧力臂', metricValue: '20', unit: 'cm', metricState: '2.0 N × 20 cm = 2.0 N × 20 cm',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-g5-sci-magnet', kind: 'anatomy', js: 'anatomy/sci-magnet.js', body: 'anatomy/sci-magnet.html',
    title: '五年级科学 · 磁铁与电磁铁（3D）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 电磁实验',
    sub: '给线圈通电，观察铁芯和回形针被吸引；改变匝数、电流与铁芯，比较电磁铁磁性的强弱。',
    metricLabel: '磁力', metricValue: '1.20', unit: 'N', metricState: '60 匝 × 1.0 A · 有铁芯 · 吸 15 枚',
    back: BACK_SCI, subjectEn: 'SCIENCE', three: true,
  },
  {
    id: 'lq-math-g5-polygon-area', kind: 'hub', js: 'hubs/math-hub.js', body: 'hubs/math-hub.html',
    title: '五年级数学 · 多边形的面积｜3D 等积割补台', subject: '数学', kicker: 'GRADE 5 MATH · 3D 等积割补台',
    sub: '先在上方互动预览里切换图形和步骤，再进入完整的 3D 等积割补、长方体、因数和分数实验。',
    metricLabel: '独立实验', metricValue: '7', unit: '个', metricState: '4 个割补实验 + 3 个延伸实验',
    back: { href: '../', text: '← 返回课件库' }, subjectEn: 'MATHEMATICS', three: false, hasOwnFooter: true,
  },
  {
    id: 'lq-science-g5-units', kind: 'hub', js: 'hubs/science-hub.js', body: 'hubs/science-hub.html',
    title: '五年级科学 · 3D 实验中心（11 个独立实验）', subject: '科学', kicker: 'GRADE 5 SCIENCE · 3D 实验中心',
    sub: '一个可旋转的科学展示台：点工位切换光、摆、岩层、生态瓶、热、电路、沉浮、声音、摩擦、杠杆和电磁铁 3D 模型，再进入完整实验。',
    metricLabel: '实验工位', metricValue: '11', unit: '个', metricState: '11 个独立 3D 实验 · 任选工位',
    back: { href: '../', text: '← 返回课件库' }, subjectEn: 'SCIENCE', three: true, hasOwnFooter: true,
  },
]

function verifyCatalogTitles() {
  const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'))
  const products = Array.isArray(catalog.products) ? catalog.products : Object.values(catalog.products || {})
  const byId = new Map(products.filter((p) => p && p.id).map((p) => [p.id, p]))
  for (const page of PAGES) {
    const item = byId.get(page.id)
    if (!item) throw new Error(`catalog entry missing: ${page.id}`)
    if (item.title !== page.title) {
      throw new Error(`title mismatch for ${page.id}:\n  catalog: ${item.title}\n  build:   ${page.title}`)
    }
  }
}

function footerHtml(page) {
  return `<footer class="a-foot"><span>ANATOMY 3D · 五年级${page.subject} · 离线交互课件</span><span>支持本地双击 / 触屏 / 键鼠操作</span></footer>`
}

function buildAnatomy(page) {
  const body = read(page.body).trim()
  const pageJs = escapeScript(read(page.js))
  const three = page.three
    ? `<script>${THREE_BUNDLE}</script>\n<script>${THREE_LAB}</script>`
    : ''
  const footer = page.hasOwnFooter ? '' : `\n${footerHtml(page)}`
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.sub}">
<style>
${COMMON_CSS}
</style>
</head>
<body>
<div class="a-page">
  <header class="a-top">
    <a class="a-back" href="${page.back.href}">${page.back.text}</a>
    <span class="a-brand">ANATOMY 3D · GRADE 5 · ${page.subjectEn}</span>
  </header>
  <div class="a-wrap">
    <div class="a-hero">
      <div>
        <p class="a-kicker">${page.kicker}</p>
        <h1>${page.title}</h1>
        <p class="a-sub">${page.sub}</p>
      </div>
      <div class="a-metric">
        <span>${page.metricLabel}</span>
        <div><strong id="a-metric-value">${page.metricValue}</strong><i>${page.unit}</i></div>
        <em id="a-metric-state">${page.metricState}</em>
      </div>
    </div>
${body}${footer}
  </div>
</div>
<script>${COMMON_JS}</script>
${three}
<script>${pageJs}</script>
</body>
</html>
`
}

function buildPendulum() {
  const file = path.join(TPL, 'machine', 'pendulum.html')
  let html = fs.readFileSync(file, 'utf8')
  const link = '<link rel="stylesheet" href="./vendor/fonts/fonts.css">'
  const script = '<script src="./pendulum-clock.bundle.js"></script>'
  if (!html.includes(link)) throw new Error('pendulum font link marker missing')
  if (!html.includes(script)) throw new Error('pendulum bundle script marker missing')
  html = html.replace(link, () => `<style>\n${PENDULUM_FONT_CSS}\n</style>`)
  html = html.replace(script, () => `<script>${MACHINE_BUNDLE}</script>`)
  return html
}

verifyCatalogTitles()
fs.mkdirSync(OUT, { recursive: true })

const written = []
for (const page of PAGES) {
  if (page.id === 'lq-g5-sci-time') continue
  const html = buildAnatomy(page)
  fs.writeFileSync(path.join(OUT, `${page.id}.html`), html)
  written.push([page.id, html.length])
}

const pendulum = buildPendulum()
fs.writeFileSync(path.join(OUT, 'lq-g5-sci-time.html'), pendulum)
written.push(['lq-g5-sci-time', pendulum.length])

written.sort((a, b) => a[0].localeCompare(b[0]))
for (const [id, size] of written) console.log(`${id}.html  ${size}B`)
console.log(`generated ${written.length} self-contained Grade-5 courseware pages`)
