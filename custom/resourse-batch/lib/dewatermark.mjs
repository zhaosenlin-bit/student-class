/*
 * 去掉课件里的作者水印。
 *
 * 这批素材来自合作老师李翔在湘西，机构已取得作者的修改授权。水印分
 * 几种做法：
 *   - 一个 fixed 定位的 div，写着一行作者名；
 *   - 一张铺满全屏的斜纹水印层（有的是 SVG 背景）；
 *   - 直接画在游戏 canvas 上的文字；
 *   - 用 setInterval / MutationObserver 定时“复活”的水印。
 *
 * 这里先把能删的节点和绘制代码删掉，再给每份页面补一条兜底样式：
 * 万一还有脚本把水印塞回来，也显示不出来。
 */
import fs from 'node:fs';
import path from 'node:path';

const STYLE_ID = 'lq-credit-clean';

/* 兜底：这些选择器一律不显示。 */
const KILL_CSS = [
  '#author-watermark',
  '.site-watermark',
  '.credit-badge',
  '#global-watermark',
  '#anti-fake-label',
  /* 这份课件的样式表用 `html #copyright-notice` 顶着 !important，这里要比它更具体。 */
  'html body #copyright-notice',
  '#watermark-canvas',
  '.watermark',
  '.watermark-overlay',
  '.hidden-copyright',
  '.全屏水印',
  '.底部防伪文本',
  '#layer1-watermark',
  '#layer2-watermark',
  '#watermark-ui',
  '#watermark-bg',
  '.watermark-fixed',
  '._security_watermark_layer',
]
  .map((sel) => `${sel}{display:none!important;visibility:hidden!important}`)
  .join('');

const STYLE = `<style id="${STYLE_ID}">${KILL_CSS}</style>`;

/* 每一门课件里要整段拿掉的原文。 */
const REMOVE = {
  'game-fusion-radical': ['<div id="author-watermark">李翔在湘西</div>'],
  'game-math-match3': ['<div class="watermark">@李翔在湘西</div>'],
  'game-truth-plane': ['<div class="watermark">李翔在湘西制作</div>'],
  'game-term-king': ['<div class="site-watermark">制作抖音：李翔在湘西</div>'],
  'game-midterm-arena': ['<div class="credit-badge">制作者抖音@李翔在湘西</div>'],
  'game-tug-war': ['<p>制作者抖音：李翔在湘西</p>'],
  'game-screw': [
    '<div class="subtitle">抖音@李翔在湘西</div>',
  ],
  'game-tissue': [
    '<!-- 制作者：抖音@李翔在湘西。盗版必究。 -->',
    '<div class="全屏水印"></div>',
    '<div class="底部防伪文本">\n            制作者抖音@李翔在湘西\n        </div>',
  ],
  'game-campus-treasure': [
    '<!-- 防伪标识 -->',
    '<div id="anti-fake-label">本游戏完全免费分享，版权所有者抖音号：李翔在湘西。请勿二次贩卖！</div>',
  ],
  'game-term-baby': [
    '<!-- WATERMARK -->\n    <div class="absolute bottom-6 right-8 z-50 pointer-events-none select-none">\n        <p class="text-3xl md:text-4xl font-black text-white/20 tracking-widest" style="text-shadow: 2px 2px 4px rgba(0,0,0,0.5);">\n            制作者抖音李翔在湘西！\n        </p>\n    </div>',
    '            // Watermark\n            ctx.save();\n            ctx.rotate(-45 * Math.PI / 180);\n            ctx.fillStyle = \'rgba(255, 255, 255, 0.05)\';\n            ctx.font = \'bold 24px sans-serif\';\n            for (let tx = -w; tx < w * 2; tx += 200) {\n              for (let ty = -h; ty < h * 2; ty += 100) {\n                ctx.fillText("@李翔在湘西", tx, ty);\n              }\n            }\n            ctx.restore();\n',
    '            {/* Copyright Footer */}\n            <div className="fixed bottom-4 right-4 bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1 rounded text-white text-xs z-[100] pointer-events-none select-none">\n               制作者抖音@李翔在湘西\n            </div>\n',
  ],
  'game-math-party': [
    '<p class="credits">\n                制作者：抖音 @李翔在湘西\n            </p>',
  ],
  'morning-read-unlock': [],
  'morning-read-scratch': [],
  'morning-read-scratch-local': [],
  'neon-bay-speed': ['<p class="credit">抖音@李翔在湘西制作免费分享</p>'],
  'screw-all-subjects': ['<div class="subtitle">抖音@李翔在湘西</div>'],
  'paper-plane-karaoke': ['<div class="watermark-fixed">制作者抖音@李翔在湘西</div>'],
};

/* 只改一处字，不整段删。 */
const REPLACE = {
  'game-screw': [
    ['<title>趣味螺丝钉挑战 - 抖音@李翔在湘西</title>', '<title>趣味螺丝钉挑战</title>'],
  ],
  'game-duck-race': [
    ["content: '抖音@李翔在湘西 · 禁止商用';", "content: '';"],
    ["const metaCopyright = document.createElement('meta');", ''],
    ["const copyright = '本游戏由抖音@李翔在湘西制作，无偿分享，禁止商业使用';", ''],
    [
      "console.log('%c' + copyright, 'color: #ff0000; font-size: 16px; font-weight: bold; text-shadow: 2px 2px 4px rgba(0,0,0,0.3);');",
      '',
    ],
    ["console.log('%c违者追究法律责任', 'color: #ff0000; font-size: 14px; font-weight: bold;');", ''],
    ["document.title = document.title + ' - 抖音@李翔在湘西';", ''],
    ["meta.name = 'author';\n        meta.content = '抖音@李翔在湘西';\n        document.head.appendChild(meta);", ''],
    [
      "metaCopyright.name = 'copyright';\n        metaCopyright.content = '抖音@李翔在湘西 - 禁止商业使用';\n        document.head.appendChild(metaCopyright);",
      '',
    ],
  ],
  'game-term-baby': [['版权所有：抖音@李翔在湘西，盗版必究', '']],
  'game-tissue': [
    [
      'console.log("%c警告：本游戏由抖音@李翔在湘西独立制作，未经允许禁止商用、二改或去除版权信息！盗版必究！", "color: red; font-size: 16px; font-weight: bold; background: yellow; padding: 5px;");',
      '',
    ],
  ],
  'screw-all-subjects': [
    ['<title>趣味螺丝钉挑战 - 抖音@李翔在湘西</title>', '<title>趣味螺丝钉挑战（全科版）</title>'],
  ],
  'neon-bay-speed': [
    [
      'v.fillText("抖音@李翔在湘西制作免费分享",g.width/2,g.height/2,g.width-64);',
      /* 这一段在逗号表达式里，留下 void 0 才不会把语法弄断。 */
      'void 0;',
    ],
  ],
  'perler-master': [
    ["wCtx.fillText('@李翔在湘西', 50, 150);", ''],
    [
      '<div id="layer1-watermark">制作者抖音@李翔在湘西</div>',
      '<div id="layer1-watermark"></div>',
    ],
  ],
  'morning-read-run': [
    [
      '本产品为抖音作者@李翔在湘西制作和无偿分享，请勿贩卖，如果是购买而得，请直接举报和退款！',
      '本产品为免费教学资源，欢迎在课堂上使用。',
    ],
  ],
  'delta-forest': [
    ['四则运算 | 制作：抖音@李翔在湘西', '四则运算 | 森林行动'],
  ],
  'delta-forest-seewo': [
    ['通用排位系统 | 制作：抖音@李翔在湘西', '通用排位系统 | 希沃白板版'],
    ['console.log("版权所有 © 抖音@李翔在湘西 - 学习三角洲");', ''],
  ],
  'game-fusion-all-in-one': [
    ['<title>融合大作战 2.0</title>', '<title>融合大作战 3.0 · 全学科完整版</title>'],
    [
      '<div class="vip vonly"><b class="vb">VIP完整版 2.0</b><div class="vt">此版本为VIP完整版本，初始版本已在抖音粉丝群分享为免费，其余都是盗版请注意识别！<br><span>作者微信：lxzxx8</span></div></div>',
      '',
    ],
    [
      '<div class="vipline vonly">此版本为VIP完整版本，初始版本已在抖音粉丝群分享为免费，其余都是盗版请注意识别！作者微信：lxzxx8</div><div class="vipline fonly">免费体验版 · VIP 完整版（语数英各 50 关 + 黑夜草坪 30 关 + 剧情全集 + 自己出题 + 全部 PK 题库）请联系作者微信：lxzxx8</div>',
      '<div class="vipline">完整版包含：语数英各 50 关 + 黑夜草坪 30 关 + 剧情全集 + 自己出题 + 全部 PK 题库</div>',
    ],
    [
      '<div class="vip fonly"><b class="vb free">免费体验版</b><div class="vt">免费体验版：剧情第 1 集 + 语数英各 30 关 + 黑夜草坪 15 关 + 双人 PK。VIP 完整版：语数英各 50 关、黑夜草坪 30 关、剧情每周更新、自己出题！<br><span>VIP 完整版请联系作者微信：lxzxx8</span></div></div>',
      '<div class="vip"><b class="vb free">完整版</b><div class="vt">完整版：语数英各 50 关、黑夜草坪 30 关、剧情全集、自己出题、全部 PK 题库。</div></div>',
    ],
    [
      '<div class="vipline">\\u6B64\\u7248\\u672C\\u4E3A\\u514D\\u8D39\\u4F53\\u9A8C\\u7248\\uFF0C\\u5DF2\\u5728\\u6296\\u97F3\\u7C89\\u4E1D\\u7FA4\\u514D\\u8D39\\u5206\\u4EAB\\u3002VIP \\u5B8C\\u6574\\u7248\\u8BF7\\u8054\\u7CFB\\u4F5C\\u8005\\uFF1A\\u5FAE\\u4FE1 lxzxx8</div>',
      '<div class="vipline">完整版包含：语数英各 50 关 + 黑夜草坪 30 关 + 剧情全集 + 自己出题 + 全部 PK 题库</div>',
    ],
  ],
};

/* 正则形的，删掉整块。 */
const REMOVE_PATTERNS = {
  'game-duck-race': [
    /<div class="watermark-overlay"><\/div>\s*/g,
    /<div class="watermark">[\s\S]*?<\/div>\s*/g,
    /<div class="hidden-copyright">[\s\S]*?<\/div>\s*/g,
  ],
  'morning-read-unlock': [
    /<div class="absolute bottom-6 right-8 z-50 pointer-events-none select-none">[\s\S]*?<\/div>\s*/g,
  ],
  'morning-read-scratch': [
    /<div class="absolute bottom-6 right-8 z-50 pointer-events-none select-none">[\s\S]*?<\/div>\s*/g,
  ],
  'morning-read-scratch-local': [
    /<div class="absolute bottom-6 right-8 z-50 pointer-events-none select-none">[\s\S]*?<\/div>\s*/g,
  ],
  /* 自习森林的水印由一段混淆脚本每 1.5 秒重建，整段拿掉。 */
  'quiet-forest': [/\(function\(_0x1a2b3c\)\s*\{[\s\S]*?\}\)\(\);\s*(?=<\/script>)/g],
};

const walk = (dir, out = []) => {
  for (const it of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, it.name);
    if (it.isDirectory()) {
      if (it.name === '_ext') continue;
      walk(p, out);
    } else if (/\.(html?|js)$/i.test(it.name)) {
      out.push(p);
    }
  }
  return out;
};

/*
 * 素材里的换行有的是 LF，有的是 CRLF。按原文匹配时把换行放宽成
 * \r?\n，两边都能对上。
 */
const looseRe = (text) =>
  new RegExp(
    text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\r?\\n'),
    'g'
  );

export function stripWatermarks(courseDir) {
  const id = path.basename(courseDir);
  const remove = REMOVE[id] || [];
  const patterns = REMOVE_PATTERNS[id] || [];
  const replace = REPLACE[id] || [];
  let touched = 0;

  for (const file of walk(courseDir)) {
    const before = fs.readFileSync(file, 'utf8');
    let text = before;

    for (const needle of remove) text = text.replace(looseRe(needle), '');
    for (const re of patterns) text = text.replace(re, '');
    for (const [from, to] of replace) text = text.replace(looseRe(from), to);

    if (/\.html?$/i.test(file) && !text.includes(`id="${STYLE_ID}"`)) {
      text = text.replace(/<\/head>/i, `${STYLE}</head>`);
    }

    /* 数学派对的水印是每 5 秒重新塞一个节点，这里直接不让它塞。 */
    if (id === 'game-math-party' && file.endsWith('global-features.js')) {
      text = text.split('document.body.appendChild(watermark);').join('/* 水印已移除 */');
    }

    if (text !== before) {
      fs.writeFileSync(file, text, 'utf8');
      touched++;
    }
  }

  return touched;
}
