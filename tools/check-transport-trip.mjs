/* 交通线课件：验证分层开关、西气东输三线、载具跟随是否真的在动。 */
import { connect, sleep } from './cdp2.mjs';

const PORT = Number(process.env.CDP_PORT || 9333);
const URL = process.env.COURSE_URL || 'http://127.0.0.1:4180/courseware/geo-china-transport/index.html';
const problems = [];
const cdp = await connect(PORT);
try {
  const errors = [];
  cdp.on((e) => {
    if (e.method === 'Runtime.exceptionThrown') errors.push(e.params.exceptionDetails?.exception?.description || 'exception');
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') errors.push((e.params.args || []).map((a) => a.value || a.description).join(' '));
  });
  await cdp.goto(URL);
  await sleep(6000);
  console.log('probe', await cdp.evaluate(`JSON.stringify({href:location.href,title:document.title,hasData:typeof DATA,hasMap:typeof map,body:document.body.innerText.slice(0,120)})`));

  const state = await cdp.evaluate(`(async () => {
    const gas3 = DATA.routes.find(r => r.id === 'west-east-gas-3');
    const railV = DATA.routes.filter(r => GROUP_OF(r) === 'rail-vertical').length;
    const railH = DATA.routes.filter(r => GROUP_OF(r) === 'rail-horizontal').length;
    /* 关掉横向铁路，检查图层过滤真的生效。 */
    const box = document.querySelector('[data-layer="rail-horizontal"]');
    box.checked = false;
    applyLayerFilter();
    await new Promise(r => setTimeout(r, 600));
    const filterAfter = map.getFilter('route-line');
    box.checked = true; applyLayerFilter();
    /* 选中西气东输三线并进入跟随，看载具位置有没有变化。 */
    selectRoute(gas3);
    await new Promise(r => setTimeout(r, 1200));
    startTrip();
    await new Promise(r => setTimeout(r, 700));
    const p1 = trip.marker.getLngLat();
    const trail1 = map.getSource('tripTrail')._data.geometry.coordinates.length;
    await new Promise(r => setTimeout(r, 2600));
    const p2 = trip.marker.getLngLat();
    const trail2 = map.getSource('tripTrail')._data.geometry.coordinates.length;
    const moved = Math.abs(p1.lng - p2.lng) + Math.abs(p1.lat - p2.lat);
    return {
      gas3: gas3 ? gas3.cities.join('>') : null,
      railV, railH,
      filterAfter,
      moved: +moved.toFixed(5),
      trail1, trail2,
      hudKm: document.getElementById('hudKm').textContent,
      hudTotal: document.getElementById('hudTotal').textContent,
      center: map.getCenter().toArray().map(v => +v.toFixed(3)),
      errorCount: 0
    };
  })()`);

  console.log(JSON.stringify(state, null, 2));
  if (errors.length) problems.push(...errors.map((e) => 'console: ' + e));
  if (!state.gas3) problems.push('西气东输三线 missing');
  else if (!state.gas3.includes('fuzhou')) problems.push('西气东输三线 does not reach Fuzhou');
  if (state.railV !== 8 || state.railH !== 10) problems.push('rail layer counts ' + state.railV + '/' + state.railH);
  if (!state.moved || state.moved < 0.2) problems.push('vehicle did not move enough: ' + state.moved);
  if (!(state.trail2 > state.trail1)) problems.push('trail did not grow');
  if (!state.hudKm || state.hudKm === '0') problems.push('distance HUD stayed at 0');
} finally {
  await cdp.close();
}
if (problems.length) { console.error('FAIL\n - ' + problems.join('\n - ')); process.exit(1); }
console.log('OK: transport trip moves with vehicle and trail');
