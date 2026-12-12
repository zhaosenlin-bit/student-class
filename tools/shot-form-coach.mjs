/* 动作规范课件截图（演示模式）。 */
import { connect, sleep } from './cdp2.mjs';

const cdp = await connect(Number(process.env.CDP_PORT || 9333));
try {
  await cdp.raw(
    'Emulation.setDeviceMetricsOverride',
    {
      width: Number(process.env.SHOT_WIDTH || 1440),
      height: Number(process.env.SHOT_HEIGHT || 900),
      deviceScaleFactor: 1,
      mobile: process.env.SHOT_MOBILE === '1',
    },
    cdp.pageSession
  );
  await cdp.goto((process.env.COURSE_URL || 'http://127.0.0.1:4181/index.html') + '?cb=' + Date.now());
  await sleep(1200);
  await cdp.evaluate(`document.getElementById('startDemo').click()`);
  await cdp.evaluate(`selectExercise('${process.env.EXERCISE || 'squat'}')`);
  await sleep(2600);
  await cdp.shot(process.env.SHOT_OUT || 'work/form-coach.png');
  console.log('saved');
} finally {
  await cdp.close();
}
