/*
 * 工具与开源项目没有一份可以直接打开的课件页面，但它们同样要在库里
 * 占一个位置、说清楚自己是什么、给出拿得到的办法。
 *
 * 这里做两样东西：
 *   - 一张封面，跟库里别的课件一个样式；
 *   - 一个落地页，列出各个版本怎么下载、源码在哪里。
 */

const SUBJECT_COLORS = {
  语文: ['#7A3B2E', '#B4654A', '#3A1E18'],
  数学: ['#1B3A5C', '#2E6494', '#132437'],
  英语: ['#2C4A34', '#4E8359', '#1A2E20'],
  课堂小游戏: ['#4A2A5C', '#7A4A96', '#2A1733'],
  教学工具: ['#1F3F4A', '#2F6C7E', '#132830'],
  开源项目: ['#4A3A1E', '#8A6A2E', '#2A2114'],
  科学: ['#0F3A44', '#1F6E7E', '#0A2229'],
  其他: ['#2B2F33', '#4A5158', '#1A1D20'],
};

const esc = text =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function coverSvg(item) {
  const [deep, mid, dark] = SUBJECT_COLORS[item.subject] || SUBJECT_COLORS['其他'];
  const title = item.title;
  const stage = (item.stages || []).join(' · ') || '通用';
  const subject = item.subject;
  const big = title.length > 9 ? 74 : title.length > 6 ? 88 : 104;
  const lines = [];
  for (let i = 0, y = 400; i < 2 && y + big < 700; i++, y += big + 26) lines.push(y);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1570" height="1000" viewBox="0 0 1570 1000">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${deep}"/>
      <stop offset="0.55" stop-color="${mid}"/>
      <stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.76" cy="0.42" r="0.62">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1570" height="1000" fill="url(#bg)"/>
  <rect width="1570" height="1000" fill="url(#glow)"/>
  <g opacity="0.10" fill="none" stroke="#FFFFFF" stroke-width="2">
    <circle cx="1240" cy="300" r="220"/>
    <circle cx="1240" cy="300" r="150"/>
    <rect x="1180" y="560" width="180" height="140" rx="22"/>
    <rect x="60" y="120" width="120" height="100" rx="18"/>
  </g>
  <g font-family="PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif">
    <rect x="110" y="206" width="54" height="4" fill="#FFFFFF" opacity="0.85"/>
    <text x="182" y="218" font-size="30" letter-spacing="5" fill="#FFFFFF" opacity="0.85">${esc(
      subject
    )} · ${esc(stage)}</text>
    <text x="106" y="392" font-size="${big}" font-weight="700" letter-spacing="3" fill="#FFFFFF">${esc(
      title.length > 9 ? title.slice(0, 9) : title
    )}</text>
    ${
      title.length > 9
        ? `<text x="106" y="392" dy="${big + 26}" font-size="${big}" font-weight="700" letter-spacing="3" fill="#FFFFFF">${esc(
            title.slice(9)
          )}</text>`
        : ''
    }
    <text x="110" y="${title.length > 9 ? 600 : 520}" font-size="44" fill="#FFFFFF" opacity="0.82">${esc(
      item.tagline || ''
    )}</text>
    <g opacity="0.9">
      <rect x="110" y="862" width="46" height="46" rx="12" fill="#FFFFFF"/>
      <text x="122" y="895" font-size="28" font-weight="600" fill="${deep}">乐</text>
      <text x="172" y="897" font-size="26" fill="#FFFFFF" opacity="0.85">乐启享 · 互动课件库</text>
    </g>
  </g>
</svg>
`;
}

const sizeText = bytes => {
  if (!bytes) return '';
  const mb = bytes / 1048576;
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
};

/*
 * 工具与开源项目的落地页。
 *
 * 它就是这一份东西在库里的门面：说清楚是什么、有哪些版本、怎么拿走，
 * 有源码的再给一个去源码仓库的入口。
 */
export function landingHtml(item, files) {
  const rows = files
    .map(file => {
      const bits = [file.platform, file.version].filter(Boolean);
      return `<li class="file">
        <div class="file-main">
          <span class="file-name">${esc(file.label)}</span>
          ${bits.length ? `<span class="file-meta">${esc(bits.join(' · '))}</span>` : ''}
          ${file.note ? `<span class="file-note">${esc(file.note)}</span>` : ''}
          ${file.bytes ? `<span class="file-size">${esc(sizeText(file.bytes))}</span>` : ''}
        </div>
        <a class="button small" href="${esc(file.href)}" download>↓ 下载</a>
      </li>`;
    })
    .join('');

  const repo = item.repo
    ? `<section class="repo">
        <h2>源码</h2>
        <p>${esc(item.repo.note || '')}</p>
        <a class="button" href="${esc(item.repo.url)}" target="_blank" rel="noopener">${esc(
          item.repo.label || '打开源码仓库'
        )} ↗</a>
      </section>`
    : '';

  const modules = (item.modules || [])
    .map(
      m =>
        `<section class="module"><h3>${esc(m.title)}</h3><p>${esc(m.description || '')}</p></section>`
    )
    .join('');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(item.title)} · 乐启享</title>
<style>
  :root{color-scheme:dark}
  *{box-sizing:border-box}
  body{margin:0;background:#0d1418;color:#e8eef0;font:16px/1.7 "PingFang SC","Microsoft YaHei",system-ui,sans-serif}
  .wrap{max-width:880px;margin:0 auto;padding:56px 24px 72px}
  .eyebrow{font-size:13px;letter-spacing:4px;color:#7fd3c9;margin:0 0 10px}
  h1{font-size:40px;line-height:1.25;margin:0 0 12px}
  .lede{color:#a9bcc0;margin:0 0 8px}
  .tag{display:inline-block;border:1px solid #2b4a50;border-radius:999px;padding:3px 12px;font-size:13px;color:#9fd6cf;margin:0 8px 8px 0}
  h2{font-size:20px;margin:40px 0 14px;padding-bottom:8px;border-bottom:1px solid #1e3238}
  .file{display:flex;gap:16px;align-items:center;justify-content:space-between;padding:14px 16px;border:1px solid #1e3238;border-radius:10px;margin-bottom:10px;background:#111d22}
  .file-main{display:flex;flex-direction:column;gap:2px;min-width:0}
  .file-name{font-weight:600}
  .file-meta{font-size:13px;color:#7fa3ab}
  .file-note{font-size:13px;color:#9fb6bb}
  .file-size{font-size:12px;color:#6d8a91}
  .button{display:inline-block;white-space:nowrap;border-radius:8px;padding:9px 18px;background:#7fd3c9;color:#0d1418;text-decoration:none;font-weight:600;font-size:14px}
  .button.small{padding:7px 14px;font-size:13px}
  .module{margin-bottom:14px}
  .module h3{margin:0 0 4px;font-size:16px}
  .module p{margin:0;color:#a9bcc0}
  .repo p{color:#a9bcc0;margin:0 0 14px}
  .foot{margin-top:48px;padding-top:18px;border-top:1px solid #1e3238;color:#6d8a91;font-size:13px}
  ul{list-style:none;padding:0;margin:0}
</style>
</head>
<body>
  <div class="wrap">
    <p class="eyebrow">${esc(item.subject)} · ${esc((item.stages || []).join(' · ') || '通用')}</p>
    <h1>${esc(item.title)}</h1>
    <p class="lede">${esc(item.description)}</p>
    <p>${(item.features || [])
      .map(f => `<span class="tag">${esc(f)}</span>`)
      .join('')}</p>
    ${
      rows
        ? `<h2>可下载的版本</h2><ul>${rows}</ul>`
        : ''
    }
    ${modules ? `<h2>包含什么</h2>${modules}` : ''}
    ${repo}
    <p class="foot">${esc(item.author || '乐启享')} · ${esc(
      item.license || ''
    )} · 乐启享互动课件库</p>
  </div>
</body>
</html>
`;
}

