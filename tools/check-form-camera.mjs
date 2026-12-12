/*
 * 摄像头链路验收：
 * 1. 顶层页面带 ?direct 时能自动打开摄像头并初始化姿态模型；
 * 2. 嵌在预览框里时不强行调用摄像头，而是引导“新窗口打开”。
 */
import { connect, sleep } from './cdp2.mjs';

const PORT = Number(process.env.CDP_PORT || 9333);
const URL = process.env.COURSE_URL || 'http://127.0.0.1:4180/courseware/pe-form-coach/index.html';
const problems = [];
const cdp = await connect(PORT);
try {
  const errors = [];
  cdp.on((e) => {
    if (e.method === 'Runtime.exceptionThrown') errors.push(e.params.exceptionDetails?.exception?.description || 'exception');
  });

  /* 顶层：自动进入摄像头模式 */
  await cdp.goto(URL + '?direct=1&cb=' + Date.now());
  await sleep(9000);
  const direct = await cdp.evaluate(`(() => {
    const state = getPoseState();
    return {
      mode: state.mode,
      running: state.running,
      poseReady: state.poseReady,
      poseFrames: state.frameCount,
      poseErr: state.poseError,
      pill: document.getElementById('camPill').textContent,
      hint: document.getElementById('camHint').textContent,
      diag: document.getElementById('camDiag').textContent
    };
  })()`);
  console.log('direct', JSON.stringify(direct));
  if (direct.mode !== 'camera' || !direct.poseReady) problems.push('direct camera did not start');
  if (/不可用/.test(direct.pill)) problems.push('camera unavailable: ' + direct.hint);
  if (!(direct.poseFrames > 0)) problems.push('pose never produced a frame');
  if (!/检测到摄像头/.test(direct.diag)) problems.push('camera diagnostics missing');

  /* 模拟权限被拒绝：必须给出明确原因，而不是一直“没反应” */
  await cdp.goto(URL + '?cb=' + Date.now());
  await sleep(1000);
  const denied = await cdp.evaluate(`(async () => {
    const real = navigator.mediaDevices.getUserMedia;
    navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('denied'), { name:'NotAllowedError' }));
    await startCamera();
    navigator.mediaDevices.getUserMedia = real;
    return {
      pill: document.getElementById('camPill').textContent,
      hint: document.getElementById('camHint').textContent,
      diagVisible: !document.getElementById('camDiag').hidden,
      diag: document.getElementById('camDiag').textContent,
      retryVisible: !document.getElementById('camRetry').hidden
    };
  })()`);
  console.log('denied', JSON.stringify(denied));
  if (!/被拒绝/.test(denied.pill)) problems.push('denied pill wrong: ' + denied.pill);
  if (!/权限被拒绝/.test(denied.hint)) problems.push('denied hint wrong: ' + denied.hint);
  if (!denied.diagVisible) problems.push('diagnostics hidden');
  if (!denied.retryVisible) problems.push('retry button hidden');

  /* 嵌入：预览框里应改成“新窗口打开”的引导 */
  await cdp.goto(URL + '?cb=' + Date.now());
  await sleep(1200);
  const embedded = await cdp.evaluate(`(async () => {
    const frame = document.createElement('iframe');
    frame.setAttribute('allow', 'camera *');
    frame.style.cssText = 'position:fixed;inset:0;width:900px;height:600px;z-index:9';
    frame.src = './index.html?cb=' + Date.now();
    document.body.append(frame);
    await new Promise(r => setTimeout(r, 2500));
    const doc = frame.contentDocument;
    return {
      hasDoc: !!doc,
      label: doc ? doc.getElementById('startCam').textContent : '',
      hint: doc ? doc.getElementById('camHint').textContent : '',
      mode: doc && doc.defaultView.getPoseState ? doc.defaultView.getPoseState().mode : null
    };
  })()`);
  console.log('embedded', JSON.stringify(embedded));
  if (!embedded.hasDoc) problems.push('iframe document not reachable');
  else {
    if (!/新窗口/.test(embedded.label)) problems.push('embedded button label not switched: ' + embedded.label);
    if (!/预览框/.test(embedded.hint)) problems.push('embedded hint missing: ' + embedded.hint);
    if (embedded.mode === 'camera') problems.push('embedded page still tried camera');
  }
  if (errors.length) problems.push(...errors);
} finally {
  await cdp.close();
}
if (problems.length) { console.error('FAIL\n - ' + problems.join('\n - ')); process.exit(1); }
console.log('OK: camera works at top level and embedded flow guides to a new window');
