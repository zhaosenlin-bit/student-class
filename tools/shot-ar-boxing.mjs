/* 给 AR 格斗拍一张运行截图，方便肉眼确认界面。 */
import { connect, sleep } from './cdp2.mjs';

const PORT = Number(process.env.CDP_PORT || 9333);
const URL = process.env.COURSE_URL ||
  'http://127.0.0.1:4180/courseware/pe-ar-boxing/index.html';
const OUT = process.env.SHOT_OUT || 'work/ar-boxing.png';

const cdp = await connect(PORT);
try {
  await cdp.goto(URL);
  await sleep(700);
  await cdp.evaluate(`document.getElementById('startCam').click()`);
  await sleep(5000);
  await cdp.shot(OUT);
  console.log('saved ' + OUT);
} finally {
  await cdp.close();
}
