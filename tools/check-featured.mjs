/* 首页精选里要有新课件，封面要是图片且能加载。 */
import { connect, sleep } from './cdp2.mjs';
const cdp = await connect(Number(process.env.CDP_PORT || 9333));
const problems = [];
try {
  await cdp.goto((process.env.SITE_URL || 'http://127.0.0.1:4180/') + '?cb=' + Date.now());
  await sleep(4000);
  const out = await cdp.evaluate(`(async () => {
    const cards = [...document.querySelectorAll('.featured-card')];
    const imgs = cards.map(c => c.querySelector('img')).filter(Boolean);
    imgs.forEach(im => { im.loading = 'eager'; });
    await Promise.race([
      Promise.all(imgs.map(im => im.complete ? null : new Promise(r => { im.onload = r; im.onerror = r; }))),
      new Promise(r => setTimeout(r, 8000))
    ]);
    const broken = imgs.filter(im => !(im.complete && im.naturalWidth > 50)).map(im => im.getAttribute('src'));
    const idx = cards.findIndex(c => c.innerHTML.includes('pe-form-coach'));
    const img = idx >= 0 ? cards[idx].querySelector('img') : null;
    let ok = false;
    if (img) { ok = img.complete && img.naturalWidth > 100; }
    return { count: cards.length, idx, src: img ? img.getAttribute('src') : '', loaded: ok, broken };
  })()`);
  console.log(JSON.stringify(out));
  if (out.idx < 0) problems.push('pe-form-coach missing from featured');
  if (!/\.png$/.test(out.src)) problems.push('cover is not a bitmap: ' + out.src);
  if (!out.loaded) problems.push('cover failed to load');
  if (out.broken.length) problems.push('broken covers: ' + out.broken.join(', '));
} finally { await cdp.close(); }
if (problems.length) { console.error('FAIL\n - ' + problems.join('\n - ')); process.exit(1); }
console.log('OK: featured card present');
