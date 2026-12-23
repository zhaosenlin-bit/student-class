/*
 * 把「融合大作战」系列重做为「星芽闯关」：
 *   - 改品牌名、角色名、主题色
 *   - 清掉完整版里残留的 VIP / 作者微信 / 抖音 / 盗版 文案
 *   - 输出到 custom/xingya-quest/，原始素材不动
 *
 *   node tools/rebrand-xingya.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SRC = 'resourse/0.植物僵尸系列——拼音、单词、偏旁部首等融合大战';
const OUT = 'custom/xingya-quest';
fs.mkdirSync(OUT, { recursive: true });

const files = [
  ['拼音融合大作战_免费体验版.html', 'xingya-pinyin.html'],
  ['数学融合大作战_免费体验版.html', 'xingya-math.html'],
  ['英语融合大作战_免费体验版.html', 'xingya-english.html'],
  ['设备是电脑或者苹果点击：偏旁部首大作战.html', 'xingya-radical.html'],
  ['融合大作战3.0_全学科完整版.html', 'xingya-all.html']
];

/*
 * 拼音完整版的网页只嵌在旧 APK 里，没有单独文件。先从 APK 取出
 * assets/index.html，再按同一套规则重做，避免安装包里继续出现旧名。
 */
const fullApk = path.join(SRC, '拼音融合大作战_完整版3.0.apk');
const extracted = spawnSync('tar', ['-xOf', fullApk, 'assets/index.html'], {
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024
});
if (extracted.status !== 0 || !extracted.stdout) {
  console.error('× 无法从拼音完整版 APK 取出页面：' + (extracted.stderr || '未知错误'));
  process.exit(1);
}
files.push([null, 'xingya-pinyin-full.html']);

/* 完整版里的会员/作者文案，整段替换为干净的产品说明 */
const VIP_REPLACEMENTS = [
  [
    '<div class="vip vonly"><b class="vb">VIP完整版 2.0</b><div class="vt">此版本为VIP完整版本，初始版本已在抖音粉丝群分享为免费，其余都是盗版请注意识别！<br><span>作者微信：lxzxx8</span></div></div>',
    '<div class="vip vonly"><b class="vb">完整版 3.0</b><div class="vt">全学科完整版：语数英各 50 关、星夜草原 30 关、剧情全集、自己出题与全部 PK 题库，全部内容免费用于教学。</div></div>'
  ],
  [
    '<div class="vip fonly"><b class="vb free">免费体验版</b><div class="vt">免费体验版：剧情第 1 集 + 语数英各 30 关 + 黑夜草坪 15 关 + 双人 PK。VIP 完整版：语数英各 50 关、黑夜草坪 30 关、剧情每周更新、自己出题！<br><span>VIP 完整版请联系作者微信：lxzxx8</span></div></div>',
    '<div class="vip fonly"><b class="vb free">体验版</b><div class="vt">体验版：剧情第 1 集 + 语数英各 30 关 + 星夜草原 15 关 + 双人 PK。完整版：语数英各 50 关、星夜草原 30 关、剧情全集与自己出题。</div></div>'
  ],
  [
    '<div class="vipline vonly">此版本为VIP完整版本，初始版本已在抖音粉丝群分享为免费，其余都是盗版请注意识别！作者微信：lxzxx8</div>',
    '<div class="vipline vonly">全学科完整版：语数英各 50 关 + 星夜草原 30 关 + 剧情全集 + 自己出题 + 全部 PK 题库</div>'
  ],
  [
    '<div class="vipline fonly">免费体验版 · VIP 完整版（语数英各 50 关 + 黑夜草坪 30 关 + 剧情全集 + 自己出题 + 全部 PK 题库）请联系作者微信：lxzxx8</div>',
    '<div class="vipline fonly">体验版与完整版均可在本课件中使用</div>'
  ],
  [
    '<div class="vip"><b class="vb">VIP完整版 3.0</b><div class="vt">此版本为VIP完整版本，初始版本已在抖音粉丝群分享为免费，其余都是盗版请注意识别！<br><span>作者微信：lxzxx8</span></div></div>',
    '<div class="vip"><b class="vb">完整版 3.0</b><div class="vt">拼音完整版包含全部关卡、皮肤与双人对战，全部内容免费用于教学。</div></div>'
  ],
  [
    '<div class="vipline">此版本为VIP完整版本，初始版本已在抖音粉丝群分享为免费，其余都是盗版请注意识别！作者微信：lxzxx8</div>',
    '<div class="vipline">拼音完整版包含全部关卡、皮肤与双人对战</div>'
  ],
  ['VIP \\u5B8C\\u6574\\u7248 2.0', '\\u5B8C\\u6574\\u7248 3.0'],
  ['\\u8BF7\\u8054\\u7CFB\\u4F5C\\u8005\\uFF1A\\u5FAE\\u4FE1 lxzxx8', '\\u5168\\u5B66\\u79D1\\u5B8C\\u6574\\u7248'],
  ['\\u514D\\u8D39\\u4F53\\u9A8C\\u7248\\uFF1A', '\\u4F53\\u9A8C\\u7248\\uFF1A'],
  [
    '\\u6B64\\u7248\\u672C\\u4E3A\\u514D\\u8D39\\u4F53\\u9A8C\\u7248\\uFF0C\\u5DF2\\u5728\\u6296\\u97F3\\u7C89\\u4E1D\\u7FA4\\u514D\\u8D39\\u5206\\u4EAB\\u3002VIP \\u5B8C\\u6574\\u7248\\u5168\\u5B66\\u79D1\\u5B8C\\u6574\\u7248',
    '\\u5168\\u5B66\\u79D1\\u5B8C\\u6574\\u7248\\uFF1A\\u8BED\\u6570\\u82F1\\u5404 50 \\u5173\\uFF0C\\u5168\\u90E8\\u5185\\u5BB9\\u514D\\u8D39\\u7528\\u4E8E\\u6559\\u5B66'
  ],
  ['VIP \\u5B8C\\u6574\\u7248', '\\u5B8C\\u6574\\u7248'],
  ['\\uFF08VIP\\uFF09', ''],
  ['/* VIP signature */', '/* badge */']
];

const REBRAND = [
  ['<span>拼音</span><span>融合</span><span>大作战</span>', '<span>星芽</span><span>拼音</span><span>闯关</span>'],
  ['<span>数学</span><span>融合</span><span>大作战</span>', '<span>星芽</span><span>数学</span><span>闯关</span>'],
  ['<span>英语</span><span>融合</span><span>大作战</span>', '<span>星芽</span><span>英语</span><span>闯关</span>'],
  ['<span>偏旁</span><span>部首</span><span>大作战</span>', '<span>星芽</span><span>汉字</span><span>闯关</span>'],
  ['<span>融合</span><span>大作战</span>', '<span>星芽</span><span>大闯关</span>'],
  ['拼音融合大作战', '星芽拼音闯关'],
  ['数学融合大作战', '星芽数学闯关'],
  ['英语融合大作战', '星芽英语闯关'],
  ['偏旁部首大作战', '星芽汉字闯关'],
  ['融合大作战', '星芽闯关'],
  ['融合花园', '星芽花园'],
  ['content="英语融合"', 'content="星芽英语闯关"'],
  ['content="数学融合"', 'content="星芽数学闯关"'],
  ['小豆博士', '星芽博士'],
  ['糊涂大王', '迷雾大王'],
  ['糊涂怪', '迷雾怪'],
  ['新僵尸', '新暗影怪'],
  ['易错僵尸', '易错暗影怪'],
  ['植物队', '星芽队'],
  ['僵尸队', '暗影队'],
  ['植物和僵尸', '星芽和暗影怪'],
  ['声母豌豆', '声母星豆'],
  ['介母火炬花', '介母火花'],
  ['韵母向日葵', '韵母太阳花'],
  ['豌豆', '星豆'],
  ['向日葵', '太阳花'],
  ['火炬花', '火花'],
  ['黑夜草坪', '星夜草原'],
  ['拼音草坪', '拼音草原'],
  ['草坪', '草地'],
  ['阳光豆', '星光豆'],
  ['僵尸', '暗影怪'],
  ['植物', '星芽'],
  ['“杂交融合”成', '拼在一起变成'],
  ['“杂交融合”', '拼在一起'],
  ['#9fd3f5', '#7ed6c1']
];

/*
 * 体验文案也要保持教学版干净：不保留商店链接、付费导向或“免费体验版”
 * 这类版本促销口吻。这里在生成源文件时直接清掉，网页与安卓包共用
 * 同一份干净结果，不再依赖安装脚本事后删除。
 */
const CLEAN_PROMO = [
  ['免费体验版', '体验版'],
  [
    '体验版：4 关 + 双人 PK。完整版有 32 关（一到六年级）、自己出题、全部 PK 题库！',
    '体验版包含 4 关与双人 PK；完整版包含 32 关、自己出题与全部 PK 题库。'
  ],
  [
    '体验版：4 关 + 双人对战。完整版有 29 关、自己出题、全部对战词库！',
    '体验版包含 4 关与双人对战；完整版包含 29 关、自己出题与全部对战词库。'
  ],
  ['体验版 · 完整版（32 关 + 自己出题 + 全部 PK 题库）', '体验版与完整版按关卡逐步挑战'],
  ['体验版 · 完整版（29 关 + 自己出题 + 全部对战词库）', '体验版与完整版按关卡逐步挑战'],
  ['融合成', '合成'],
  ['融合失败', '合成失败'],
  ['才能融合', '才能合成'],
  ['融合好的', '合成好的'],
  ['https://www.16688.store/shop/XYLY', '']
];

for (const [from, to] of files) {
  let s = from ? fs.readFileSync(path.join(SRC, from), 'utf8') : extracted.stdout;
  if (from?.includes('融合大作战3.0') || to === 'xingya-pinyin-full.html') {
    for (const [a, b] of VIP_REPLACEMENTS) s = s.split(a).join(b);
  }
  for (const [a, b] of REBRAND) s = s.split(a).join(b);
  s = s.replace(
    /<a\b[^>]*class\s*=\s*["'][^"']*\bget-full\b[^"']*["'][^>]*>[\s\S]*?<\/a>/gi,
    ''
  );
  for (const [a, b] of CLEAN_PROMO) s = s.split(a).join(b);
  fs.writeFileSync(path.join(OUT, to), s);
  const bad = ['VIP', '作者微信', 'lxzxx8', '抖音', '盗版', '融合大作战', '16688.store', 'get-full', '免费体验版'].map(
    (p) => p + '=' + (s.split(p).length - 1)
  );
  console.log(to, s.length, bad.join(' '));
}
