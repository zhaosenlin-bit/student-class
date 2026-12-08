/* 动作规范课件截图（演示模式）。 */
import { connect, sleep } from './cdp2.mjs';

const cdp = await connect(Number(process.env.CDP_PORT || 9333));
try {
  await cdp.goto('http://127.0.0.1:4180/courseware/pe-form-coach/index.html?cb=' + Date.now());
  await sleep(1200);
  await cdp.evaluate(`document.getElementById('startDemo').click()`);
  await sleep(4000);
  await cdp.shot(process.env.SHOT_OUT || 'work/form-coach.png');
  console.log('saved');
} finally {
  await cdp.close();
}
