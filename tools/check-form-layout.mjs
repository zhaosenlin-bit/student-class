/* 动作教练桌面与手机布局：关键区域可见、没有页面溢出，演示画面非空。 */
import { connect, sleep } from './cdp2.mjs';

const port = Number(process.env.CDP_PORT || 9444);
const url = process.env.COURSE_URL || 'http://127.0.0.1:4181/index.html';
const cdp = await connect(port);
const problems = [];

async function audit(label, width, height, mobile) {
  await cdp.raw(
    'Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: 1, mobile },
    cdp.pageSession
  );
  await cdp.goto(url + `?layout=${label}&cb=${Date.now()}`);
  await sleep(1000);
  await cdp.evaluate(`document.getElementById('startDemo').click()`);
  await sleep(900);
  const result = await cdp.evaluate(`(() => {
    const rect = (selector) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return { x:box.x, y:box.y, width:box.width, height:box.height, right:box.right, bottom:box.bottom };
    };
    const style = (selector) => getComputedStyle(document.querySelector(selector));
    const overlap = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const title = document.querySelector('#exerciseName').getBoundingClientRect();
    const hud = document.querySelector('.hud').getBoundingClientRect();
    const dock = document.querySelector('.mobile-dock').getBoundingClientRect();
    const canvas = document.getElementById('view');
    const context = canvas.getContext('2d');
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = new Set();
    let bright = 0;
    const stride = Math.max(4, Math.floor(pixels.length / 24000 / 4) * 4);
    for (let index = 0; index < pixels.length; index += stride) {
      const r = pixels[index], g = pixels[index + 1], b = pixels[index + 2];
      colors.add(r + ',' + g + ',' + b);
      if (Math.max(r, g, b) > 70) bright += 1;
    }
    const smallTargets = [...document.querySelectorAll('button, select')]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        const visible = box.width > 0 && box.height > 0 && getComputedStyle(element).display !== 'none';
        return visible && box.height < 30;
      })
      .map((element) => element.id || element.className || element.tagName);
    return {
      viewport: { width: innerWidth, height: innerHeight },
      document: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
      library: style('.library-panel').display,
      analysis: style('.analysis-panel').display,
      dock: { display: style('.mobile-dock').display, ...rect('.mobile-dock') },
      startHidden: document.getElementById('startScreen').classList.contains('hidden'),
      titleHudOverlap: overlap(title, hud),
      dockInside: dock.left >= 0 && dock.right <= innerWidth + 0.5 && dock.bottom <= innerHeight + 0.5,
      canvas: { width: canvas.clientWidth, height: canvas.clientHeight, colors: colors.size, bright },
      iconCount: document.querySelectorAll('svg.lucide').length,
      smallTargets
    };
  })()`);
  console.log(label, JSON.stringify(result));

  if (result.document.width > width + 1 || result.document.height > height + 1) {
    problems.push(`${label}: document overflows ${JSON.stringify(result.document)}`);
  }
  if (!result.startHidden) problems.push(`${label}: start screen did not close`);
  if (result.titleHudOverlap) problems.push(`${label}: title overlaps HUD`);
  if (result.canvas.colors < 12 || result.canvas.bright < 20) {
    problems.push(`${label}: canvas looks blank ${JSON.stringify(result.canvas)}`);
  }
  if (result.iconCount < 6) problems.push(`${label}: lucide icons did not render`);
  if (result.smallTargets.length) problems.push(`${label}: targets below 30px ${result.smallTargets.join(',')}`);

  if (mobile) {
    if (result.library !== 'none' || result.analysis !== 'none') problems.push(`${label}: desktop panels visible`);
    if (result.dock.display === 'none') problems.push(`${label}: mobile dock hidden`);
    if (!result.dockInside) problems.push(`${label}: mobile dock outside viewport`);
  } else {
    if (result.library === 'none' || result.analysis === 'none') problems.push(`${label}: desktop panels hidden`);
    if (result.dock.display !== 'none') problems.push(`${label}: mobile dock visible`);
  }
}

try {
  await audit('desktop', 1440, 900, false);
  await audit('mobile', 390, 844, true);
} finally {
  await cdp.raw('Emulation.clearDeviceMetricsOverride', {}, cdp.pageSession).catch(() => {});
  await cdp.close();
}

if (problems.length) {
  console.error('FAIL\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('OK: form coach desktop and mobile layout');
