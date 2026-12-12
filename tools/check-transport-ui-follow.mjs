/*
 * 真实点击流程的跟随验收：点线路 → 点进入跟随 → 量载具位置/可见性。
 * 在多种常见窗口尺寸下各跑一次。
 */
import { connect, sleep } from './cdp2.mjs';

const URL = 'https://codebn.cn/leqixiang/courseware/geo-china-transport/index.html';
const sizes = [[1920,1080],[1366,768],[1024,600]];
const cdp = await connect(Number(process.env.CDP_PORT || 9333));
const problems = [];
try {
  for (const [width, height] of sizes) {
    await cdp.raw('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor:1, mobile:false }, cdp.pageSession);
    await cdp.goto(URL + '?cb=' + Date.now());
    await sleep(7000);
    const result = await cdp.evaluate(`(async () => {
      const routeBtn = [...document.querySelectorAll('.route')].find(b => b.textContent.includes('京广线'));
      if (!routeBtn) return { error:'route button missing' };
      routeBtn.click();
      await new Promise(r => setTimeout(r, 1500));
      const startBtn = document.getElementById('startTrip');
      if (!startBtn) return { error:'start button missing' };
      startBtn.click();
      await new Promise(r => setTimeout(r, 900));
      const el = document.querySelector('.vehicle-marker');
      if (!el) return { error:'marker missing' };
      const rect = el.getBoundingClientRect();
      const hud = document.getElementById('hud').getBoundingClientRect();
      const svg = el.querySelector('svg');
      const svgRect = svg ? svg.getBoundingClientRect() : null;
      const cs = getComputedStyle(el);
      return {
        viewport: [innerWidth, innerHeight],
        marker: [Math.round(rect.x), Math.round(rect.y), Math.round(rect.width), Math.round(rect.height)],
        svg: svgRect ? [Math.round(svgRect.width), Math.round(svgRect.height)] : null,
        hudTop: Math.round(hud.top),
        overlap: rect.bottom > hud.top,
        opacity: cs.opacity,
        visibility: cs.visibility,
        tag: el.querySelector('.vehicle-tag')?.textContent || '',
        flags: document.querySelectorAll('.route-flag').length,
        hudCity: document.getElementById('hudCity').textContent
      };
    })()`);
    console.log(width + 'x' + height, JSON.stringify(result));
    if (result.error) problems.push(width+'x'+height+': '+result.error);
    else {
      if (result.overlap) problems.push(width+'x'+height+': marker overlaps hud');
      if (result.opacity !== '1') problems.push(width+'x'+height+': opacity '+result.opacity);
      if (result.visibility !== 'visible') problems.push(width+'x'+height+': hidden');
      if (!/京广线/.test(result.tag)) problems.push(width+'x'+height+': tag missing');
      if (result.flags !== 2) problems.push(width+'x'+height+': flags '+result.flags);
      if (!result.hudCity) problems.push(width+'x'+height+': hud empty');
    }
  }
} finally { await cdp.close(); }
if (problems.length) { console.error('FAIL\n - ' + problems.join('\n - ')); process.exit(1); }
console.log('OK: vehicle visible with real clicks at all sizes');
