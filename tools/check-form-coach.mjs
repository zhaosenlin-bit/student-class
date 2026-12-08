/* 动作规范课件：演示模式要能自动计数、评分；摄像头模式要能加载姿态模型且不报错。 */
import { connect, sleep } from './cdp2.mjs';

const PORT = Number(process.env.CDP_PORT || 9333);
const URL = process.env.COURSE_URL || 'http://127.0.0.1:4180/courseware/pe-form-coach/index.html';
const problems = [];
const cdp = await connect(PORT);
try {
  const errors = [];
  cdp.on((e) => {
    if (e.method === 'Runtime.exceptionThrown') errors.push(e.params.exceptionDetails?.exception?.description || 'exception');
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') errors.push((e.params.args || []).map((a) => a.value || a.description).join(' '));
  });
  await cdp.goto(URL + '?cb=' + Date.now());
  await sleep(1500);

  await cdp.evaluate(`document.getElementById('startDemo').click()`);
  await sleep(1000);
  await cdp.evaluate(`selectExercise('jack')`);
  await sleep(1200);
  const jack0 = await cdp.evaluate(`session.reps`);
  await sleep(9000);
  const jack = await cdp.evaluate(`({reps:session.reps,scores:session.scores.slice(0,4),running,landmarks:!!landmarks})`);

  await cdp.evaluate(`selectExercise('squat')`);
  await sleep(9000);
  const squat = await cdp.evaluate(`({reps:session.reps,scores:session.scores.slice(0,4)})`);

  await cdp.evaluate(`selectExercise('knee')`);
  await sleep(8000);
  const knee = await cdp.evaluate(`({reps:session.reps,scores:session.scores.slice(0,4)})`);

  await cdp.evaluate(`selectExercise('raise')`);
  await sleep(9000);
  const raise = await cdp.evaluate(`({reps:session.reps,scores:session.scores.slice(0,4)})`);

  console.log('jackStart', jack0, 'jack', JSON.stringify(jack));
  console.log('squat', JSON.stringify(squat));
  console.log('knee', JSON.stringify(knee));
  console.log('raise', JSON.stringify(raise));

  /* 摄像头链路：假摄像头里没有人，但姿态模型必须能初始化并持续运行。 */
  await cdp.goto(URL + '?cb=' + Date.now() + '&cam=1');
  await sleep(1200);
  await cdp.evaluate(`document.getElementById('startCam').click()`);
  await sleep(9000);
  const files = await cdp.evaluate(`(async () => {
    const list = ['pose.js','pose_solution_simd_wasm_bin.js','pose_solution_simd_wasm_bin.wasm','pose_solution_packed_assets_loader.js','pose_solution_packed_assets.data','pose_web.binarypb'];
    const out = {};
    for (const f of list) {
      try { const r = await fetch('./vendor/pose/' + f, { method:'HEAD' }); out[f] = r.status; }
      catch(e) { out[f] = 'err'; }
    }
    return out;
  })()`);
  const cam = await cdp.evaluate(`({
    mode, running, poseReady: !!pose, hasVideo: !!(video && video.videoReadyState >= 2),
    poseFrames: window.__poseFrames || 0,
    poseErr: window.__poseErr || '',
    videoState: video ? { readyState: video.readyState, w: video.videoWidth, h: video.videoHeight, paused: video.paused } : null,
    pill: document.getElementById('camPill').textContent,
    phase: document.getElementById('phaseText').textContent
  })`);
  console.log('camera', JSON.stringify(cam));
  console.log('files', JSON.stringify(files));
  if (errors.length) problems.push(...errors.map((e) => 'console: ' + e));
  if (!jack.landmarks) problems.push('demo landmarks missing');
  if (jack.reps < 1) problems.push('jumping jack never counted');
  if (!jack.scores.length || jack.scores.some((s) => !(s > 0 && s <= 100))) problems.push('bad jack scores ' + JSON.stringify(jack.scores));
  if (squat.reps < 1) problems.push('squat never counted');
  if (knee.reps < 1) problems.push('high knee never counted');
  if (raise.reps < 1) problems.push('lateral raise never counted');
  if (cam.mode !== 'camera' || !cam.poseReady) problems.push('camera/pose not started: ' + JSON.stringify(cam));
  if (/无法|不可用/.test(cam.pill)) problems.push('camera failed: ' + cam.pill);
  if (!(cam.poseFrames > 3)) problems.push('pose produced no results: ' + cam.poseFrames);
  if (cam.poseErr) problems.push('pose error: ' + cam.poseErr);
} finally {
  await cdp.close();
}
if (problems.length) { console.error('FAIL\n - ' + problems.join('\n - ')); process.exit(1); }
console.log('OK: form coach demo counts and scores');
