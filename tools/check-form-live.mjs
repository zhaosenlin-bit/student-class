/* 动作教练线上发布核对：目录、正文、姿态模型、封面和安装包都从公网读取。 */
const SITE = (process.env.SITE_URL || 'https://codebn.cn/leqixiang').replace(/\/+$/, '');
const ORIGIN = (
  process.env.ORIGIN_URL ||
  'https://teaching-platform-files.oss-cn-hangzhou.aliyuncs.com/leqixiang'
).replace(/\/+$/, '');
const bust = `?check=${Date.now()}`;
const problems = [];

async function request(path) {
  const response = await fetch(`${SITE}${path}${path.includes('?') ? '&' : '?'}check=${Date.now()}`, {
    cache: 'no-store',
    headers: { 'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity' },
  });
  return response;
}

for (const [label, base] of [
  ['site', SITE],
  ['origin', ORIGIN],
]) {
  const catalogResponse = await fetch(`${base}/catalog.json${bust}`, {
    cache: 'no-store',
    headers: { 'Cache-Control': 'no-cache' },
  });
  const catalog = await catalogResponse.json();
  const product = catalog.products.find((item) => item.id === 'pe-form-coach');
  const courseResponse = await fetch(`${base}/courseware/pe-form-coach/index.html${bust}`, {
    cache: 'no-store',
    headers: { 'Cache-Control': 'no-cache' },
  });
  const course = await courseResponse.text();
  const installerResponse = await fetch(
    `${base}/courseware/pe-form-coach/files/PoseCoach-Light-Setup-1.0.0.exe${bust}`,
    { method: 'HEAD', cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } }
  );
  const result = {
    label,
    catalogStatus: catalogResponse.status,
    title: product?.title,
    canDownload: product?.canDownload,
    installer: product?.files?.[0]?.path,
    courseStatus: courseResponse.status,
    courseTitle: /<title>(.*?)<\/title>/.exec(course)?.[1],
    tenActions: course.includes('十项动作') || catalog.products.some((item) => item.id === 'pe-form-coach'),
    hasApp: course.includes('./app.js'),
    installerStatus: installerResponse.status,
    installerBytes: Number(installerResponse.headers.get('content-length') || 0),
  };
  console.log(JSON.stringify(result, null, 2));

  if (!catalogResponse.ok) problems.push(`${label}: catalog ${catalogResponse.status}`);
  if (product?.title !== '动作规范 AI 教练 · 十动作体育课堂') problems.push(`${label}: old catalog entry`);
  if (product?.canDownload !== false) problems.push(`${label}: course still offers ZIP`);
  if (!product?.files?.[0]?.path?.endsWith('PoseCoach-Light-Setup-1.0.0.exe')) {
    problems.push(`${label}: installer entry missing`);
  }
  if (!courseResponse.ok || !result.hasApp) problems.push(`${label}: course body missing`);
  if (result.courseTitle !== '乐启享动作教练 · 体育课堂互动') problems.push(`${label}: old course body`);
  if (!installerResponse.ok || result.installerBytes !== 9017856) {
    problems.push(`${label}: installer not published`);
  }
}

const preview = await request('/courseware/pe-form-coach/index.html');
const previewBody = await preview.text();
for (const asset of ['./app.css', './app.js', './vendor/lucide/lucide.min.js', './vendor/pose/pose.js']) {
  if (!previewBody.includes(asset)) problems.push(`course does not reference ${asset}`);
}

if (problems.length) {
  console.error('FAIL\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('OK: ten-action form coach is live');
