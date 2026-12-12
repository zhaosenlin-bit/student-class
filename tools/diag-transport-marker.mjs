/* 跟随模式下载具图标的实际屏幕位置与可见性。 */
import { connect, sleep } from './cdp2.mjs';

const URL = process.env.COURSE_URL || 'https://codebn.cn/leqixiang/courseware/geo-china-transport/index.html';
const cdp = await connect(Number(process.env.CDP_PORT || 9333));
try {
  await cdp.goto(URL + '?cb=' + Date.now());
  await sleep(7000);
  const out = await cdp.evaluate(`(async () => {
    const route = DATA.routes.find(r => r.id === 'jingguang') || DATA.routes[0];
    selectRoute(route);
    await new Promise(r => setTimeout(r, 1200));
    startTrip();
    await new Promise(r => setTimeout(r, 2500));
    const el = document.querySelector('.vehicle-marker');
    const rect = el ? el.getBoundingClientRect() : null;
    const style = el ? getComputedStyle(el) : null;
    return {
      route: route.name,
      hasMarker: !!el,
      markerRect: rect ? { x:Math.round(rect.x), y:Math.round(rect.y), w:Math.round(rect.width), h:Math.round(rect.height) } : null,
      viewport: { w: innerWidth, h: innerHeight },
      inside: rect ? rect.right > 0 && rect.bottom > 0 && rect.left < innerWidth && rect.top < innerHeight : false,
      display: style?.display,
      visibility: style?.visibility,
      opacity: style?.opacity,
      zIndex: style?.zIndex,
      mapCenter: map.getCenter().toArray().map(v => +v.toFixed(3)),
      zoom: +map.getZoom().toFixed(2),
      pitch: +map.getPitch().toFixed(1),
      progress: +(trip.elapsed / trip.duration).toFixed(3),
      trailPoints: trip.trail.length,
      hudName: document.getElementById('hudName').textContent,
      hudKm: document.getElementById('hudKm').textContent,
      tag: el?.querySelector('.vehicle-tag')?.textContent,
      lineOpacity: map.getPaintProperty('route-line','line-opacity'),
      selectedWidth: map.getPaintProperty('route-selected','line-width')
    };
  })()`);
  console.log(JSON.stringify(out, null, 1));
} finally { await cdp.close(); }
