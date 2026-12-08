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
  const direct = await cdp.evaluate(`({
    mode, running, poseReady: !!pose, poseFrames: window.__poseFrames || 0,
    poseErr: window.__poseErr || '', pill: document.getElementById('camPill').textContent,
    hint: document.getElementById('camHint').textContent
  })`);
  console.log('direct', JSON.stringify(direct));
  if (direct.mode !== 'camera' || !direct.poseReady) problems.push('direct camera did not start');
  if (/不可用/.test(direct.pill)) problems.push('camera unavailable: ' + direct.hint);
  if (!(direct.poseFrames > 0)) problems.push('pose never produced a frame');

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
      mode: doc ? doc.defaultView.mode : null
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
