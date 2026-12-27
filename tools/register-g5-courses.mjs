/* Register the twenty Grade-5 3D lessons in the merged catalogue.
 * Idempotent: re-run after build-leqixiang.mjs regenerates catalog.json.
 *   node tools/register-g5-courses.mjs
 * The bodies must exist as mirror/leqixiang/courseware/<id>.html, otherwise
 * the server filters the entry out of /api/catalog.
 * Titles/subjects come from tools/g5-templates/lessons.js so they cannot
 * drift away from the generated pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LQ = path.join(ROOT, 'mirror', 'leqixiang');
const CATALOG = path.join(LQ, 'catalog.json');
const TPL = path.join(ROOT, 'tools', 'g5-templates');
const HUB = 'lq-science-g5-units';

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(TPL, 'lessons.js'), 'utf8'), sandbox, { filename: 'lessons.js' });
const LESSONS = sandbox.window.G5_LESSONS;
const EXTRA = {
  'lq-g5-sci-sound': { subject: '科学', title: '五年级科学 · 声音与振动（3D）' },
  'lq-g5-sci-friction': { subject: '科学', title: '五年级科学 · 摩擦力（3D）' },
  'lq-g5-sci-lever': { subject: '科学', title: '五年级科学 · 杠杆平衡（3D）' },
  'lq-g5-sci-magnet': { subject: '科学', title: '五年级科学 · 磁铁与电磁铁（3D）' },
};

const base = {
  stages: ['小学'],
  kind: '课件',
  device: '电脑 · 平板 · 手机',
  format: 'HTML · 离线课件',
  mode: 'free',
  publicationStatus: 'published',
  updatedAt: '2026-11-27',
  bundleIds: [],
  onlineOnly: false,
  downloadable: true,
  edition: 'integrated',
  retired: false,
  replacementIds: [],
  canDownload: true,
  downloadReason: '',
  owned: true,
  accessible: true,
  onlineAccessible: true,
  available: true,
  canPurchase: false,
  canFeedback: false,
  feedbackRequiresPurchase: false,
  localReason: '',
  localInstalled: true,
  source: 'xbjiaoyu',
};

const HUB_TITLE = '五年级科学 · 3D 实验中心（11 个独立实验）';

/* id -> catalogue copy. Public fields are filled in below. */
const META = {
  'lq-math-g5-polygon-area': {
    tagline: '3D 等积割补台 · 拖动旋转看纸片拼合',
    description: '四合一的 3D 等积割补台：木桌、1 cm 方格纸、钢尺和立体彩色纸片都是可旋转的三维几何体。切换平行四边形、三角形、梯形和组合图形，拖动底和高，看纸片剪开、平移、倍拼的全过程；面积、公式与练习读数由同一套模型实时算出，单位统一为 cm / cm²。',
    features: ['可拖动旋转的 3D 纸片', '平行四边形 / 三角形 / 梯形', '组合图形分割', 'S = b×h 系列推导'],
    taxonomy: [{ domain: '五年级上册', chapter: '多边形的面积', topics: ['平行四边形的面积', '三角形的面积', '梯形的面积', '组合图形的面积'] }],
    modules: [
      { title: '平行四边形', description: '沿高剪下三角形并平移，拼成长方形，得到 S = b × h。' },
      { title: '三角形', description: '两个全等三角形倍拼成平行四边形，得到 S = b × h ÷ 2。' },
      { title: '梯形', description: '两个全等梯形旋转拼成平行四边形，得到 S = (a+b) × h ÷ 2。' },
      { title: '组合图形', description: '分割成学过的图形，分别求面积再相加。' },
    ],
  },
  [HUB]: {
    tagline: '3D 实验索引 · 11 个独立课件',
    description: '科学合集已改成 11 工位 3D 实验中心：上方是可拖动旋转的立体器材展示台，下方十一张卡片各用对应课件的真实 3D 场景作缩略图，点卡片进入独立实验。原有光、计量时间、地球表面、生物与环境、热、电、沉浮与浮力之外，新增声音与振动、摩擦力、杠杆平衡、磁铁与电磁铁四个 3D 实验，读数统一用 cm、s、mm、mg/L、°C、A、N、Hz、dB 等真实单位。',
    features: ['旋转 3D 主舞台', '11 张实时 3D 缩略图', '7 个原单元 + 4 个新实验', '点击进入独立课件'],
    taxonomy: [{ domain: '五年级', chapter: '核心单元', topics: ['光', '计量时间', '地球表面的变化', '生物与环境', '热', '电', '沉浮与浮力', '声音与振动', '摩擦力', '杠杆平衡', '磁铁与电磁铁'] }],
    modules: [
      { title: '光与影', description: '手电筒、木块、白屏与卷尺，用相似三角形算影子高度（cm）。' },
      { title: '计量时间（摆）', description: '木架单摆、黄铜摆球与秒表，读周期 T 与每分钟摆动次数。' },
      { title: '地球表面的变化', description: '分层岩层、人工降雨与雨量计，读侵蚀深度（mm）。' },
      { title: '生物与环境', description: '玻璃生态瓶与溶氧仪，读溶氧（mg/L）和稳定度。' },
      { title: '热 · 电 · 沉浮', description: '酒精灯与温度计、电池与电流表、水槽与弹簧秤三组新 3D 实验。' },
      { title: '声音与振动', description: '音叉、声波光点与响度表，读频率（Hz）和响度（dB）。' },
      { title: '摩擦力', description: '物块、接触面与弹簧秤，用 f = μ × N 读滑动摩擦力（N）。' },
      { title: '杠杆平衡', description: '杠杆尺与两侧钩码，按 F₁L₁ = F₂L₂ 自动调平。' },
      { title: '磁铁与电磁铁', description: '电池、线圈、铁芯与回形针，比较匝数、电流和铁芯的影响。' },
    ],
  },

  'lq-g5-math-para': {
    tagline: '3D 纸片沿高剪开 · 平移拼成长方形',
    description: '只做平行四边形一个 3D 实验：拖动旋转立体纸片，调底和高，沿高剪下直角三角形再平移，看它拼成长方形。面积、公式与练习读数都由同一套模型实时算出（cm / cm²）。',
    features: ['割补法', '等积变换', 'S = b × h', '可旋转 3D 纸片'],
    taxonomy: [{ domain: '五年级上册', chapter: '多边形的面积', topics: ['平行四边形的面积'] }],
    modules: [
      { title: '沿高剪开', description: '找到高，把左侧直角三角形剪下来。' },
      { title: '平移拼合', description: '向右平移 b，拼成长 b 宽 h 的长方形，得到 S = b × h。' },
    ],
  },
  'lq-g5-math-tri': {
    tagline: '两个 3D 全等三角形倍拼成平行四边形',
    description: '只做三角形一个 3D 实验：复制一张全等三角形纸片并旋转 180°，倍拼成平行四边形。拖动旋转视角、调底和高，观察面积为什么恰好是一半。',
    features: ['倍拼法', '旋转 180°', 'S = b × h ÷ 2', '可旋转 3D 纸片'],
    taxonomy: [{ domain: '五年级上册', chapter: '多边形的面积', topics: ['三角形的面积'] }],
    modules: [
      { title: '复制全等图形', description: '再拿一张完全一样的三角形纸。' },
      { title: '旋转倍拼', description: '旋转 180° 拼成平行四边形，一个三角形占一半。' },
    ],
  },
  'lq-g5-math-trap': {
    tagline: '3D 梯形旋转倍拼 · 上底 a 下底 b 高 h',
    description: '只做梯形一个 3D 实验：调节上底、下底和高，复制全等梯形旋转拼成平行四边形，推出 S = (a + b) × h ÷ 2。视角可拖动旋转、滚轮缩放。',
    features: ['倍拼法', '上底与下底', 'S = (a+b) × h ÷ 2', '可旋转 3D 纸片'],
    taxonomy: [{ domain: '五年级上册', chapter: '多边形的面积', topics: ['梯形的面积'] }],
    modules: [
      { title: '认清 a、b、h', description: '上底、下底和高分别在哪里。' },
      { title: '旋转倍拼', description: '两个全等梯形拼成底 (a+b) 的平行四边形。' },
    ],
  },
  'lq-g5-math-combo': {
    tagline: '3D 房子形墙面 · 画分割线分别求面积',
    description: '只做组合图形一个 3D 实验：在立体房子形墙面上画出分割线，把它拆成长方形和三角形，分别算面积再相加。',
    features: ['分割法', '长方形', '三角形', '可旋转 3D 模型'],
    taxonomy: [{ domain: '五年级上册', chapter: '多边形的面积', topics: ['组合图形的面积'] }],
    modules: [
      { title: '画出分割线', description: '把没学过的图形拆成学过的图形。' },
      { title: '分别求再相加', description: '长方形面积 + 三角形面积 = 总面积。' },
    ],
  },
  'lq-g5-math-box': {
    tagline: '3D 单位方块堆成长方体 · V = a×b×c',
    description: '新增数学实验：把 1 cm³ 的立体小方块一层层堆成长方体，拖动旋转数清每层 a×b 个、共 c 层。调长宽高，实时读出体积 V（cm³）与表面积 S（cm²），并判断什么时候变成正方体。',
    features: ['单位方块堆叠', '体积与表面积', '正方体特例', '可旋转 3D 方块阵列'],
    taxonomy: [{ domain: '五年级下册', chapter: '长方体和正方体', topics: ['体积', '表面积', '体积单位'] }],
    modules: [
      { title: '数单位方块', description: '每层有 a×b 个 1 cm³ 小方块。' },
      { title: '堆 c 层', description: 'V = a×b×c，S = 2(ab+ac+bc)。' },
    ],
  },
  'lq-g5-math-factor': {
    tagline: '3D 方块阵列排矩形 · 找因数对判质数',
    description: '新增数学实验：把 n 个立体小方块试着排成整齐的矩形，行数×列数=n 就是一对因数。换数字看所有因数、因数个数，并判断 n 是质数还是合数。',
    features: ['因数与倍数', '矩形阵列', '质数与合数', '可旋转 3D 方块阵列'],
    taxonomy: [{ domain: '五年级下册', chapter: '因数与倍数', topics: ['因数', '倍数', '质数与合数'] }],
    modules: [
      { title: '排成矩形', description: '能排成几行几列，就找到一对因数。' },
      { title: '判断质数合数', description: '只有 1 和它本身两个因数的是质数。' },
    ],
  },
  'lq-g5-math-frac': {
    tagline: '3D 分块蛋糕 · k/n 与小数百分数',
    description: '新增数学实验：一个立体蛋糕被平均分成 n 份，取走其中 k 份。调分子分母，实时读出分数 k/n、对应小数和百分数，理解分母、分子与「整体 1」的关系。',
    features: ['分数的意义', '整体与部分', '分数化百分数', '可旋转 3D 分块'],
    taxonomy: [{ domain: '五年级下册', chapter: '分数的意义和性质', topics: ['分数的意义', '分数与除法', '百分数'] }],
    modules: [
      { title: '平均分成 n 份', description: '分母表示把整体平均分成几份。' },
      { title: '取走 k 份', description: '分子表示取了几份，k/n 也能写成小数和百分数。' },
    ],
  },

  'lq-g5-sci-light': {
    tagline: '3D 手电筒 · 白屏 · 卷尺（cm）',
    description: '只做「光」这一个 3D 实验：手电筒、木块、白屏和卷尺都是立体器材，可拖动旋转。调节光源到木块、木块到白屏的距离与木块高度，用相似三角形实时算出影子高度（cm），配四步光路演示。',
    features: ['3D 光源与光屏', '直线传播', '影子长短', '真实单位 cm'],
    taxonomy: [{ domain: '五年级上册', chapter: '光', topics: ['光的直线传播', '影子'] }],
    modules: [
      { title: '光沿直线传播', description: '观察从光源出发的两条光线。' },
      { title: '影子的长短', description: '影子高 = 物高 × (d₁ + d₂) ÷ d₁。' },
    ],
  },
  'lq-g5-sci-time': {
    tagline: '3D 木架单摆 · 黄铜摆球 · 秒表（s）',
    description: '只做「计量时间」这一个 3D 实验：木架、黄铜摆球、钢尺与秒表连续摆动，拖动摆长 L，摆绳长度、周期 T（s）和每分钟摆动次数一起变化，理解摆钟为什么能计时。',
    features: ['3D 连续摆动', '摆的等时性', '周期公式', '真实单位 s'],
    taxonomy: [{ domain: '五年级下册', chapter: '计量时间', topics: ['摆的等时性', '摆长与周期'] }],
    modules: [
      { title: '同一个摆', description: '每次来回用的时间几乎一样。' },
      { title: '改变摆长', description: '摆长变长，周期变长，1 分钟摆动次数变少。' },
    ],
  },
  'lq-g5-sci-earth': {
    tagline: '3D 分层岩层 · 雨量计 · 峡谷（mm）',
    description: '只做「地球表面的变化」这一个 3D 实验：四层立体岩层标本、人工降雨与雨量计，调节雨量（级）和时间（年），看峡谷被切出、泥沙被带走，侵蚀深度以 mm 实时给出。',
    features: ['3D 岩层与雨滴', '流水侵蚀', '峡谷形成', '真实单位 mm / 年'],
    taxonomy: [{ domain: '五年级上册', chapter: '地球表面的变化', topics: ['流水侵蚀', '地形演变'] }],
    modules: [
      { title: '沉积与抬升', description: '岩层一层层堆起来，再被地壳抬起。' },
      { title: '流水侵蚀', description: '侵蚀深度 ≈ 0.8 mm/年 × 雨量 × 年数。' },
    ],
  },
  'lq-g5-sci-eco': {
    tagline: '3D 玻璃生态瓶 · 溶氧仪（mg/L）',
    description: '只做「生物与环境」这一个 3D 实验：立体玻璃生态瓶、砂石、水草、游鱼与气泡，增减生物数量，读溶氧仪（mg/L）、食物余量与稳定度，找出让瓶子保持平衡的数量搭配。',
    features: ['3D 生态瓶', '生产者与消费者', '氧气与食物', '真实单位 mg/L'],
    taxonomy: [{ domain: '五年级下册', chapter: '生物与环境', topics: ['生态瓶', '食物与氧气'] }],
    modules: [
      { title: '配一配数量', description: '水草制造氧气与食物，鱼消耗它们。' },
      { title: '读稳定度', description: '任何一边过多都会打破平衡。' },
    ],
  },
  'lq-g5-sci-heat': {
    tagline: '3D 酒精灯 · 烧杯 · 温度计（°C）',
    description: '新增科学实验：立体酒精灯加热烧杯，温度计液柱随热胀上升、水面冒出蒸汽。调节火力（档）和加热时间（min），实时读水温（°C）与液柱高度（cm），理解液体热胀冷缩。',
    features: ['3D 加热装置', '热胀冷缩', '温度与液柱', '真实单位 °C / cm'],
    taxonomy: [{ domain: '五年级', chapter: '热', topics: ['热传导', '温度计', '热胀冷缩'] }],
    modules: [
      { title: '点燃酒精灯', description: '热量从高温处传向低温处。' },
      { title: '读温度计', description: '水温 = 20 °C + 火力 × 时间 × 2.4，液柱随之升高。' },
    ],
  },
  'lq-g5-sci-elec': {
    tagline: '3D 电池 · 开关 · 灯泡 · 电流表（A）',
    description: '新增科学实验：立体电池、导线、开关、灯泡和电流表连成一圈。闭合开关后灯亮、指针偏转，用 I = U/R 与 P = I²R 实时读电流（A）、功率（W）和亮度（%）。',
    features: ['3D 闭合电路', 'I = U/R', '开关与亮度', '真实单位 V / Ω / A'],
    taxonomy: [{ domain: '五年级', chapter: '电', topics: ['简单电路', '电流与电压', '开关'] }],
    modules: [
      { title: '接通电路', description: '电路必须闭合才有电流。' },
      { title: '读电流表', description: '电压越高、电阻越小，电流越大，灯泡越亮。' },
    ],
  },
  'lq-g5-sci-float': {
    tagline: '3D 水槽 · 弹簧秤 · 沉浮判断（N）',
    description: '新增科学实验：把不同密度的立体物块放进水槽，比较 ρ物 与 ρ液，读弹簧秤与浮力（N），判断上浮、悬浮还是下沉；调物体密度、体积和液体密度看状态怎么变。',
    features: ['3D 水槽与物块', '密度比较', '浮力 F = ρ液gV排', '真实单位 g/cm³ / N'],
    taxonomy: [{ domain: '五年级', chapter: '沉浮与浮力', topics: ['浮力', '密度', '沉浮条件'] }],
    modules: [
      { title: '比较密度', description: 'ρ物 < ρ液 上浮，> 下沉，接近则悬浮。' },
      { title: '读弹簧秤', description: '浮力等于排开液体的重力，用 N 作单位。' },
    ],
  },
  'lq-g5-sci-sound': {
    tagline: '3D 音叉 · 声波 · 响度表（Hz / dB）',
    description: '只做「声音与振动」这一个 3D 实验：金属音叉、木共鸣箱、拾音器、声波光点和声级表组成可旋转的三维实验台。点音叉或按按钮重新敲击，调频率和振幅，实时读频率（Hz）、周期（ms）、振幅（mm）与响度（dB），理解振动产生声音以及音调、响度的区别。',
    features: ['3D 音叉与共鸣箱', '振动产生声音', '频率决定音调', '振幅决定响度'],
    taxonomy: [{ domain: '五年级上册', chapter: '声音', topics: ['声音的产生', '振动与频率', '音调与响度'] }],
    modules: [
      { title: '敲击音叉', description: '敲击让音叉振动，振动在空气中形成声波。' },
      { title: '调频率与振幅', description: '频率越高音调越高，振幅越大声音越响。' },
    ],
  },
  'lq-g5-sci-friction': {
    tagline: '3D 物块 · 接触面 · 弹簧秤（N）',
    description: '只做「摩擦力」这一个 3D 实验：立体物块、可更换粗糙程度的木板、砂纸和毛巾接触面、拉力与摩擦力箭头、弹簧秤和砝码组成三维实验台。调节 μ 与压力，点“匀速拉动”看物块沿接触面移动，读滑动摩擦力（N），理解 f = μ × N。',
    features: ['3D 物块与接触面', '匀速拉动演示', '粗糙程度与压力', 'f = μ × N'],
    taxonomy: [{ domain: '五年级上册', chapter: '摩擦力', topics: ['滑动摩擦力', '接触面粗糙程度', '压力'] }],
    modules: [
      { title: '换接触面', description: '接触面越粗糙，μ 越大，滑动摩擦力越大。' },
      { title: '改变压力', description: '压力越大，滑动摩擦力越大，f = μ × N。' },
    ],
  },
  'lq-g5-sci-lever': {
    tagline: '3D 杠杆尺 · 支点 · 钩码（cm / N）',
    description: '只做「杠杆平衡」这一个 3D 实验：木质杠杆尺、三角支点、左右钩码和力臂标注组成可旋转的三维实验台。调 F₁、L₁ 与 F₂，右侧钩码自动移动到平衡位置，实时读力臂（cm）与两侧力矩，验证 F₁ × L₁ = F₂ × L₂。',
    features: ['3D 杠杆尺与钩码', '左右力矩对照', '自动调平', 'F₁L₁ = F₂L₂'],
    taxonomy: [{ domain: '五年级上册', chapter: '简单机械', topics: ['杠杆', '力臂', '杠杆平衡'] }],
    modules: [
      { title: '调力臂', description: '右侧力臂 L₂ = F₁ × L₁ ÷ F₂。' },
      { title: '看力矩', description: '两侧力矩相等时，杠杆保持水平平衡。' },
    ],
  },
  'lq-g5-sci-magnet': {
    tagline: '3D 线圈 · 铁芯 · 回形针（N）',
    description: '只做「磁铁与电磁铁」这一个 3D 实验：电池组、线圈、可插拔铁芯、开关、磁力线和 60 枚回形针组成三维实验台。通断电、调匝数与电流、插拔铁芯，看磁力线与回形针数量变化，实时读磁力（N），总结增强电磁铁磁性的方法。',
    features: ['3D 线圈与铁芯', '通断电演示', '匝数 / 电流 / 铁芯', '真实单位 N'],
    taxonomy: [{ domain: '五年级下册', chapter: '电与磁', topics: ['电磁铁', '电流的磁效应', '磁力强弱'] }],
    modules: [
      { title: '通断电路', description: '通电产生磁性，断电后磁性很快消失。' },
      { title: '增强磁性', description: '增加匝数、增大电流或插入铁芯，磁力都会增强。' },
    ],
  },
};

const COURSES = Object.keys(META).map((id) => {
  const L = LESSONS[id] || EXTRA[id];
  const subject = id === HUB ? '科学' : L.subject;
  return {
    ...base,
    id,
    title: id === HUB ? HUB_TITLE : L.title,
    subject,
    stageSubjects: { 小学: subject },
    ...META[id],
    cover: `/images/${id}.svg`,
    launchUrl: `/api/launch/${id}`,
  };
});

const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
const ids = new Set(COURSES.map((c) => c.id));
const before = catalog.products.length;
catalog.products = catalog.products.filter((p) => !ids.has(p.id)).concat(COURSES);
catalog.serverTime = Date.now();
if (catalog.localReplica) {
  catalog.localReplica.installedCount = catalog.products.filter((p) => p.localInstalled).length;
  catalog.localReplica.totalCount = catalog.products.length;
}
fs.writeFileSync(CATALOG, JSON.stringify(catalog));

for (const c of COURSES) {
  const body = path.join(LQ, 'courseware', `${c.id}.html`);
  if (!fs.existsSync(body)) console.warn(`WARN body missing: ${body}`);
}
console.log(`catalogue: ${before} -> ${catalog.products.length} entries; registered ${COURSES.length} Grade-5 3D lessons`);
