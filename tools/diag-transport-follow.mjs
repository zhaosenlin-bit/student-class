/*
 * 大屏下的跟随检查：
 *  - 载具与底部 HUD 是否重叠
 *  - 载具是否落在画出来的线路几何上
 *  - 起点、终点是否在行程开始时可见
 */
import { connect, sleep } from './cdp2.mjs';

const URL = process.env.COURSE_URL || 'http://127.0.0.1:4180/courseware/geo-china-transport/index.html';
const cdp = await connect(Number(process.env.CDP_PORT || 9333));
try {
  await cdp.raw('Emulation.setDeviceMetricsOverride', { width:1920, height:1080, deviceScaleFactor:1, mobile:false }, cdp.pageSession);
  await cdp.goto(URL + '?cb=' + Date.now());
  await sleep(7000);

  const start = await cdp.evaluate(`(async () => {
    const route = DATA.routes.find(r => r.id === 'jingguang');
    selectRoute(route);
    await new Promise(r => setTimeout(r, 1500));
    startTrip();
    await new Promise(r => setTimeout(r, 900));
    const el = document.querySelector('.vehicle-marker');
    const rect = el.getBoundingClientRect();
    const hud = document.getElementById('hud').getBoundingClientRect();
    const drawn = smoothCoordinates(route.cities.map(id => DATA.cities[id].slice(0,2)));
    const pos = trip.marker.getLngLat();
    let best = Infinity;
    for (let i = 0; i < drawn.length - 1; i++) {
      const a = drawn[i], b = drawn[i+1];
      const abx = b[0]-a[0], aby = b[1]-a[1];
      const t = Math.max(0, Math.min(1, ((pos.lng-a[0])*abx + (pos.lat-a[1])*aby) / (abx*abx+aby*aby || 1)));
      const dx = pos.lng - (a[0]+abx*t), dy = pos.lat - (a[1]+aby*t);
      best = Math.min(best, Math.hypot(dx,dy));
    }
    const origin = map.project(route.cities.length ? DATA.cities[route.cities[0]].slice(0,2) : [0,0]);
    return {
      marker: { x:Math.round(rect.x), y:Math.round(rect.y), w:Math.round(rect.width), h:Math.round(rect.height) },
      hud: { y:Math.round(hud.y), h:Math.round(hud.height) },
      overlapHud: rect.bottom > hud.top && rect.top < hud.bottom,
      offsetDegrees: +best.toFixed(6),
      zoom: +map.getZoom().toFixed(2),
      progress: +(trip.elapsed / trip.duration).toFixed(3),
      originInView: origin.x > 0 && origin.x < innerWidth && origin.y > 0 && origin.y < innerHeight,
      flags: document.querySelectorAll('.route-flag').length,
      hudCity: document.getElementById('hudCity').textContent,
      elapsed: Math.round(trip.elapsed),
      halo: map.getLayer('trip-halo') ? map.getPaintProperty('trip-halo','circle-radius') : null
    };
  })()`);
  console.log('start', JSON.stringify(start, null, 1));
  const later = await cdp.evaluate(`(async () => {
    await new Promise(r => setTimeout(r, 2600));
    return { elapsed: Math.round(trip.elapsed), hudCity: document.getElementById('hudCity').textContent, flags: document.querySelectorAll('.route-flag').length };
  })()`);
  console.log('later', JSON.stringify(later, null, 1));
} finally { await cdp.close(); }
