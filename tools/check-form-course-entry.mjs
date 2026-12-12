/* 课件库详情：能在线预览，且只提供轻量 Windows 安装版下载。 */
import { connect, sleep } from './cdp2.mjs';

const port = Number(process.env.CDP_PORT || 9444);
const base = process.env.SITE_URL || 'http://127.0.0.1:4182/';
const cdp = await connect(port);
const problems = [];
try {
  await cdp.raw(
    'Emulation.setDeviceMetricsOverride',
    { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
    cdp.pageSession
  );
  await cdp.goto(base + '#course/pe-form-coach');
  await sleep(2500);
  const result = await cdp.evaluate(`(() => {
    const text = document.body.innerText;
    const installer = [...document.querySelectorAll('a')]
      .filter((link) => link.href.includes('PoseCoach-Light-Setup'))
      .map((link) => ({ text: link.textContent.trim(), href: link.getAttribute('href'), download: link.hasAttribute('download') }));
    const preview = [...document.querySelectorAll('[data-lq-preview="pe-form-coach"], [data-lq-preview-start="pe-form-coach"]')]
      .map((button) => button.textContent.trim());
    return {
      title: document.title,
      hasNewTitle: text.includes('十动作体育课堂'),
      hasInstaller: text.includes('Windows 轻量安装版'),
      hasOnlinePreview: text.includes('在线预览'),
      installer,
      preview
    };
  })()`);
  console.log(JSON.stringify(result, null, 2));
  if (!result.hasNewTitle) problems.push('updated course title missing');
  if (!result.hasInstaller) problems.push('installer text missing');
  if (!result.hasOnlinePreview) problems.push('online preview action missing');
  if (result.installer.length !== 1) problems.push('installer link count is not 1');
  if (result.installer[0] && (!result.installer[0].download || !/\.exe$/.test(result.installer[0].href))) {
    problems.push('installer link is not a downloadable exe');
  }
  if (!result.preview.length) problems.push('preview button missing');
} finally {
  await cdp.raw('Emulation.clearDeviceMetricsOverride', {}, cdp.pageSession).catch(() => {});
  await cdp.close();
}
if (problems.length) {
  console.error('FAIL\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('OK: form coach course entry');
