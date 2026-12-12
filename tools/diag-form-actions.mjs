/* 打印单个演示动作的阶段变化，定位动作规则没有完成闭环的位置。 */
import { connect, sleep } from './cdp2.mjs';

const key = process.argv[2] || 'raise';
const port = Number(process.env.CDP_PORT || 9333);
const url = process.env.COURSE_URL || 'http://127.0.0.1:4181/index.html';
const cdp = await connect(port);
try {
  await cdp.goto(url + '?cb=' + Date.now());
  await sleep(900);
  await cdp.evaluate(`startDemo()`);
  await sleep(300);
  await cdp.evaluate(`selectExercise(${JSON.stringify(key)})`);
  for (let index = 0; index < 20; index += 1) {
    await sleep(250);
    const state = await cdp.evaluate(`(() => {
      const state = getPoseState();
      return {
        reps: state.session.reps,
        motion: state.motion,
        checks: state.lastResult?.checks,
        metrics: state.lastResult?.metrics,
        issues: state.lastResult?.issues,
        feedback: state.lastResult?.feedback
      };
    })()`);
    console.log(index, JSON.stringify(state));
  }
} finally {
  await cdp.close();
}
