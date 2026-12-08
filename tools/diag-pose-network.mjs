import { connect, sleep } from './cdp2.mjs';

const cdp = await connect(Number(process.env.CDP_PORT || 9333));
const seen = [];
try {
  cdp.on((e) => {
    if (e.method === 'Network.responseReceived' && /vendor\/pose/.test(e.params.response.url)) {
      seen.push(e.params.response.status + ' ' + e.params.response.url.split('/').pop());
    }
    if (e.method === 'Runtime.consoleAPICalled') {
      const text = (e.params.args || []).map((a) => a.value || a.description || '').join(' ');
      if (text) seen.push('console:' + e.params.type + ' ' + text.slice(0, 160));
    }
  });
  await cdp.goto('http://127.0.0.1:4180/courseware/pe-form-coach/index.html?cb=' + Date.now());
  await sleep(1200);
  await cdp.evaluate(`document.getElementById('startCam').click()`);
  await sleep(8000);
  console.log(seen.join('\n'));
} finally {
  await cdp.close();
}
