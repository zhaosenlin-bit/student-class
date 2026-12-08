import { connect, sleep } from './cdp2.mjs';
const cdp = await connect(Number(process.env.CDP_PORT || 9333));
try {
  await cdp.goto('http://127.0.0.1:4180/courseware/pe-form-coach/index.html?cb=' + Date.now());
  await sleep(1200);
  await cdp.evaluate(`document.getElementById('startDemo').click(); selectExercise('raise')`);
  await sleep(800);
  const out = await cdp.evaluate(`(() => {
    const rows = [];
    for (let t = 0; t < 2.4; t += 0.2) {
      const saved = landmarks;
      landmarks = demoLandmarks(t, 'raise');
      const bh = bodyHeight();
      const lv = Math.abs(P(15).y - P(11).y) < bh*0.08 && P(15).x < P(11).x - bh*0.05;
      const rv = Math.abs(P(16).y - P(12).y) < bh*0.08 && P(16).x > P(12).x + bh*0.05;
      const le = angle(P(11),P(13),P(15));
      const re = angle(P(12),P(14),P(16));
      const lean = leanDeg();
      const down = P(15).y > P(11).y + bh*0.10 && P(16).y > P(12).y + bh*0.10;
      rows.push({ t:+t.toFixed(1), lv, rv, le:Math.round(le), re:Math.round(re), lean:Math.round(lean), down });
      landmarks = saved;
    }
    return { W, H, bh: Math.round(bodyHeight()), rows };
  })()`);
  console.log(JSON.stringify(out, null, 1));
} finally { await cdp.close(); }
