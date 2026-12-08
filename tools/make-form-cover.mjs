/* 用演示模式的真实界面截图做课件封面。 */
import { connect, sleep } from './cdp2.mjs';

const cdp = await connect(Number(process.env.CDP_PORT || 9333));
try {
  await cdp.raw('Emulation.setDeviceMetricsOverride', { width:1280, height:720, deviceScaleFactor:1, mobile:false }, cdp.pageSession);
  await cdp.goto('http://127.0.0.1:4180/courseware/pe-form-coach/index.html?cb=' + Date.now());
  await sleep(1200);
  await cdp.evaluate(`document.getElementById('startDemo').click()`);
  await sleep(800);
  await cdp.evaluate(`selectExercise('jack')`);
  /* 等一个手举起来、双脚分开的瞬间再拍。 */
  await sleep(1500);
  await cdp.shot(process.env.SHOT_OUT || 'custom/resourse-batch/covers/pe-form-coach.png');
  console.log('cover saved');
} finally {
  await cdp.close();
}
