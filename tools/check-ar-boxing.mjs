/*
 * AR 格斗课件冒烟检查：真开一次摄像头，确认
 *   - 页面没有报错
 *   - 倒计时阶段就开始学习动作基线
 *   - 开赛后状态正常、能量条有数值
 */
import { connect, sleep } from './cdp2.mjs';

const PORT = Number(process.env.CDP_PORT || 9333);
const URL = process.env.COURSE_URL ||
  'http://127.0.0.1:4180/courseware/pe-ar-boxing/index.html';

const cdp = await connect(PORT);
const problems = [];
try {
  await cdp.goto(URL);
  await sleep(800);

  const errors = [];
  cdp.on((e) => {
    if (e.method === 'Runtime.exceptionThrown') {
      errors.push(e.params.exceptionDetails?.exception?.description || 'exception');
    }
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') {
      errors.push((e.params.args || []).map((a) => a.value || a.description).join(' '));
    }
  });

  await cdp.evaluate(`(() => {
    document.getElementById('startCam').click();
    return true;
  })()`);
  await sleep(6000);

  const state = await cdp.evaluate(`(() => ({
    phase,
    mode,
    videoReady,
    playerCount,
    sensitivity,
    trail: { h: +gesture.p1.trail.h.toFixed(1), m: +gesture.p1.trail.m.toFixed(1), l: +gesture.p1.trail.l.toFixed(1) },
    smooth: { h: +gesture.p1.smooth.h.toFixed(2), m: +gesture.p1.smooth.m.toFixed(2), l: +gesture.p1.smooth.l.toFixed(2) },
    armed: gesture.p1.armed,
    hp,
    timer: Math.round(timer),
    canvasPixels: (() => {
      const c = document.getElementById('game');
      const g = c.getContext('2d');
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let lit = 0;
      for (let i = 0; i < d.length; i += 4000) if (d[i] + d[i + 1] + d[i + 2] > 30) lit++;
      return lit;
    })()
  }))()`);

  console.log('state:', JSON.stringify(state, null, 2));
  if (errors.length) problems.push(...errors.map((e) => 'console: ' + e));
  if (!state.videoReady) problems.push('camera not connected');
  if (state.phase !== 'fight') problems.push('phase is ' + state.phase + ', expected fight');
  if (!state.canvasPixels) problems.push('canvas appears blank');
  if (!(state.trail.h > 0)) problems.push('motion baseline never learned');
} finally {
  await cdp.close();
}

if (problems.length) {
  console.error('FAIL\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('OK: AR boxing course runs clean');
