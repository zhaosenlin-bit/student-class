/* 动作规范课件：十个演示动作都要能自动计数、评分；摄像头模式要能加载姿态模型。 */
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

  const cases = ['jack', 'knee', 'crossKnee', 'squat', 'lunge', 'sideLunge', 'pushup', 'raise', 'curl', 'press'];
  const results = {};
  for (const key of cases) {
    await cdp.evaluate(`selectExercise(${JSON.stringify(key)})`);
    await sleep(3200);
    results[key] = await cdp.evaluate(`(() => {
      const state = getPoseState();
      return {
        reps: state.session.reps,
        scores: state.session.scores.slice(0, 4),
        running: state.running,
        landmarks: !!state.landmarks,
        issueText: document.getElementById('issueList').textContent.trim()
      };
    })()`);
    console.log(key, JSON.stringify(results[key]));
  }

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
  const cam = await cdp.evaluate(`(() => {
    const state = getPoseState();
    return {
      mode: state.mode,
      running: state.running,
      poseReady: state.poseReady,
      poseFrames: state.frameCount,
      poseErr: state.poseError,
      pill: document.getElementById('camPill').textContent,
      phase: document.getElementById('phaseText').textContent
    };
  })()`);
  console.log('camera', JSON.stringify(cam));
  console.log('files', JSON.stringify(files));
  if (errors.length) problems.push(...errors.map((e) => 'console: ' + e));
  for (const key of cases) {
    const result = results[key];
    if (!result.landmarks) problems.push(`${key}: demo landmarks missing`);
    if (result.reps < 1) problems.push(`${key}: never counted`);
    if (!result.scores.length || result.scores.some((score) => !(score > 0 && score <= 100))) {
      problems.push(`${key}: bad scores ${JSON.stringify(result.scores)}`);
    }
  }
  if (cam.mode !== 'camera' || !cam.poseReady) problems.push('camera/pose not started: ' + JSON.stringify(cam));
  if (/无法|不可用/.test(cam.pill)) problems.push('camera failed: ' + cam.pill);
  if (!(cam.poseFrames > 3)) problems.push('pose produced no results: ' + cam.poseFrames);
  if (cam.poseErr) problems.push('pose error: ' + cam.poseErr);
} finally {
  await cdp.close();
}
if (problems.length) { console.error('FAIL\n - ' + problems.join('\n - ')); process.exit(1); }
console.log('OK: form coach demo counts and scores');
