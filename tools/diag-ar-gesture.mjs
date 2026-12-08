/* 录下 AR 格斗每一帧的识别中间量，看动作被哪一道门槛挡住。 */
import { connect, sleep } from './cdp2.mjs';

const PORT = Number(process.env.CDP_PORT || 9333);
const URL = process.env.COURSE_URL ||
  'http://127.0.0.1:4180/courseware/pe-ar-boxing/index.html';

const cdp = await connect(PORT);
try {
  await cdp.goto(URL);
  await sleep(800);
  await cdp.evaluate(`(() => {
    window.__log = [];
    window.__attacks = [];
    window.__moves = [];
    const oldAttack = doCameraAttack;
    window.doCameraAttack = (i, type) => {
      const phaseNow = phase;
      const cd = cooldown[i];
      const act = fighters[i] && fighters[i].action;
      window.__attacks.push({ i, type, phaseNow, cd: +cd.toFixed(2), act });
      return oldAttack(i, type);
    };
    const oldMove = doMove;
    window.doMove = (i, type) => {
      const r = oldMove(i, type);
      window.__moves.push({ i, type, ok: r, cd: +cooldown[i].toFixed(2), act: fighters[i] && fighters[i].action, phase });
      return r;
    };
    const oldRec = recognizeMotion;
    window.recognizeMotion = (i, acc) => {
      const r = oldRec(i, acc);
      if (i === 0) {
        const st = gesture.p1;
        const total = st.strong.h + st.strong.m + st.strong.l;
        const relTh = sensCurve(sensitivity, 'rel');
        const onsetTh = sensCurve(sensitivity, 'onset');
        const minPx = Math.max(5, Math.round(20 - sensitivity * 1.4));
        const lv = (b) => {
          if (st.strong[b] < minPx) return 0;
          if (st.smooth[b] >= relTh && st.onset[b] >= onsetTh) return 2;
          if (st.smooth[b] >= relTh * .62 && st.onset[b] >= onsetTh * 1.6) return 1;
          return 0;
        };
        window.__log.push({
          t: performance.now(), armed: st.armed, frames: st.frames, weak: st.weakFrames, hit: r,
          strongHist: st.strongHist.slice(), weakHist: st.weakHist.slice(),
          sh: { h: +(total ? st.strong.h / total : 0).toFixed(2), m: +(total ? st.strong.m / total : 0).toFixed(2), l: +(total ? st.strong.l / total : 0).toFixed(2) },
          lv: { h: lv('h'), m: lv('m'), l: lv('l') },
          sm: { h: +st.smooth.h.toFixed(1), m: +st.smooth.m.toFixed(1), l: +st.smooth.l.toFixed(1) },
          raw: { h: st.strong.h, m: st.strong.m, l: st.strong.l }
        });
      }
      return r;
    };
    document.getElementById('startCam').click();
    return true;
  })()`);
  await sleep(3000);
  await cdp.evaluate(`(() => {
    const tick = () => {
      if (phase === 'fight') {
        const st = gesture.p1;
        const total = st.strong.h + st.strong.m + st.strong.l;
        const relTh = sensCurve(sensitivity, 'rel');
        const onsetTh = sensCurve(sensitivity, 'onset');
        window.__log.push({
          h: +st.smooth.h.toFixed(2), m: +st.smooth.m.toFixed(2), l: +st.smooth.l.toFixed(2),
          oh: +st.onset.h.toFixed(2), om: +st.onset.m.toFixed(2), ol: +st.onset.l.toFixed(2),
          sh: total ? +(st.strong.h / total).toFixed(2) : 0,
          sm: total ? +(st.strong.m / total).toFixed(2) : 0,
          raw: { h: st.strong.h, m: st.strong.m, l: st.strong.l },
          armed: st.armed, frames: st.frames, weak: st.weakFrames,
          relTh: +relTh.toFixed(2), onsetTh: +onsetTh.toFixed(2)
        });
      }
      requestAnimationFrame(tick);
    };
    tick();
    return true;
  })()`);
  await sleep(5000);
  const data = await cdp.evaluate(`({ log: window.__log, attacks: window.__attacks, moves: window.__moves })`);
  const counts = {};
  for (const f of data.log) counts['frames' + f.frames] = (counts['frames' + f.frames] || 0) + 1;
  console.log('frames', data.log.length, 'attacks', data.attacks.length, 'moves', data.moves.length);
  console.log('frame histogram', JSON.stringify(counts));
  console.log('maxFrames', Math.max(...data.log.map((f) => f.frames)));
  console.log('attacks', JSON.stringify(data.attacks.slice(0, 8)));
  const strong = data.log.filter((f) => Math.max(f.sm.h, f.sm.m, f.sm.l) > 3).slice(0, 6);
  console.log(JSON.stringify(strong.map((f) => ({ sm: f.sm, sh: f.sh, lv: f.lv, hist: f.strongHist, armed: f.armed })), null, 1));
} finally {
  await cdp.close();
}
