import { connect, sleep } from './cdp2.mjs';
const url = process.argv[2];
const cdp = await connect(Number(process.env.CDP_PORT || 9333));
const logs = [];
try {
  cdp.on((e) => {
    if (e.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (e.params.exceptionDetails?.exception?.description || '').slice(0, 200));
    if (e.method === 'Runtime.consoleAPICalled') logs.push('LOG ' + e.params.type + ' ' + (e.params.args || []).map(a => a.value || a.description || '').join(' ').slice(0, 200));
    if (e.method === 'Network.loadingFailed') logs.push('FAIL ' + (e.params.errorText || '') + ' ' + (e.params.url || '').slice(-80));
  });
  await cdp.goto(url);
  await sleep(6000);
  const info = await cdp.evaluate(`({
    text: (document.body.innerText||'').slice(0,200),
    bodyVis: getComputedStyle(document.body).visibility,
    bodyDisplay: getComputedStyle(document.body).display,
    htmlLen: document.documentElement.outerHTML.length,
    scripts: [...document.scripts].map(s => s.src ? s.src.split('/').pop() : 'inline').slice(0,10),
    canvases: document.querySelectorAll('canvas').length,
    frames: [...document.querySelectorAll('iframe')].map(f => {
      let inner = null;
      try { inner = { text:(f.contentDocument.body.innerText||'').slice(0,120), canvases:f.contentDocument.querySelectorAll('canvas').length, title:f.contentDocument.title }; } catch(e) { inner = 'cross-origin'; }
      return { src:f.getAttribute('src'), inner };
    })
  })`);
  console.log(JSON.stringify(info, null, 1));
  console.log(logs.slice(0, 12).join('\n'));
} finally { await cdp.close(); }
