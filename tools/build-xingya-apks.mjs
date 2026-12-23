/*
 * 重新制作「星芽闯关」系列的安卓应用。
 *
 * 每一份都使用新的包名、应用名、图标和清理后的页面，不复用旧 APK 的
 * 名称、签名或嵌入页面。需要 Android SDK 34（aapt2 / d8 / zipalign /
 * apksigner）和 JDK 17；Windows 默认会查找本机已有工具链。
 *
 *   node tools/build-xingya-apks.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const template = path.join(root, 'tools', 'xingya-mobile');
const htmlDir = path.join(root, 'custom', 'xingya-quest');
const outDir = path.join(root, 'custom', 'xingya-mobile');
const buildRoot = path.join(root, 'work', 'xingya-apk-build');
const keystore = path.join(root, 'work', 'xingya-mobile-signing.jks');
const storePass = 'xingya-mobile';
const keyAlias = 'xingya';

const variants = [
  {
    file: 'xingya-pinyin-3.0.apk',
    html: 'xingya-pinyin-full.html',
    name: '星芽拼音闯关',
    packageName: 'cn.leqixiang.xingya.pinyin',
    versionCode: '300',
    versionName: '3.0'
  },
  {
    file: 'xingya-pinyin-free.apk',
    html: 'xingya-pinyin.html',
    name: '星芽拼音闯关（体验版）',
    packageName: 'cn.leqixiang.xingya.pinyin.trial',
    versionCode: '100',
    versionName: '1.0'
  },
  {
    file: 'xingya-math.apk',
    html: 'xingya-math.html',
    name: '星芽数学闯关',
    packageName: 'cn.leqixiang.xingya.math',
    versionCode: '100',
    versionName: '1.0'
  },
  {
    file: 'xingya-english.apk',
    html: 'xingya-english.html',
    name: '星芽英语闯关',
    packageName: 'cn.leqixiang.xingya.english',
    versionCode: '100',
    versionName: '1.0'
  },
  {
    file: 'xingya-all-3.0.apk',
    html: 'xingya-all.html',
    name: '星芽闯关',
    packageName: 'cn.leqixiang.xingya.all',
    versionCode: '300',
    versionName: '3.0'
  }
];

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    cwd: options.cwd || root,
    encoding: 'utf8',
    shell: process.platform === 'win32' && /\.(?:bat|cmd)$/i.test(command),
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit'
  });
  if (result.status !== 0) {
    const detail = options.capture ? `${result.stdout || ''}${result.stderr || ''}` : '';
    throw new Error(`${command} 执行失败${detail ? `：${detail.trim()}` : ''}`);
  }
  return result;
};

const findFirst = (values) => values.find((value) => value && fs.existsSync(value));
const sdkRoot = findFirst([
  process.env.ANDROID_SDK_ROOT,
  process.env.ANDROID_HOME,
  'C:\\kaifa_teacher\\tools\\android-sdk',
  'C:\\Android\\Sdk'
]);
if (!sdkRoot) throw new Error('找不到 Android SDK，请设置 ANDROID_SDK_ROOT');

const buildToolsRoot = path.join(sdkRoot, 'build-tools');
const buildTools = fs
  .readdirSync(buildToolsRoot, { withFileTypes: true })
  .filter((item) => item.isDirectory())
  .map((item) => path.join(buildToolsRoot, item.name))
  .sort()
  .pop();
if (!buildTools) throw new Error('Android SDK 中没有 build-tools');

const platformsRoot = path.join(sdkRoot, 'platforms');
const platform = fs
  .readdirSync(platformsRoot, { withFileTypes: true })
  .filter((item) => item.isDirectory())
  .map((item) => path.join(platformsRoot, item.name, 'android.jar'))
  .filter((file) => fs.existsSync(file))
  .sort()
  .pop();
if (!platform) throw new Error('Android SDK 中没有可用的 platform');

const exe = (name) => path.join(buildTools, process.platform === 'win32' ? `${name}.exe` : name);
const bat = (name) => path.join(buildTools, process.platform === 'win32' ? `${name}.bat` : name);
const xml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const classFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const file = path.join(dir, item.name);
    return item.isDirectory() ? classFiles(file) : item.name.endsWith('.class') ? [file] : [];
  });

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(buildRoot, { recursive: true });
fs.mkdirSync(path.dirname(keystore), { recursive: true });

if (!fs.existsSync(keystore)) {
  run('keytool', [
    '-genkeypair',
    '-noprompt',
    '-keystore', keystore,
    '-storepass', storePass,
    '-keypass', storePass,
    '-alias', keyAlias,
    '-keyalg', 'RSA',
    '-keysize', '2048',
    '-validity', '10000',
    '-dname', 'CN=Leqixiang Teaching Resources,O=Leqixiang,C=CN'
  ]);
}

for (const variant of variants) {
  const work = path.join(buildRoot, variant.file.replace(/\.apk$/i, ''));
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(path.join(work, 'src'), { recursive: true });
  fs.mkdirSync(path.join(work, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(work, 'classes'), { recursive: true });
  fs.mkdirSync(path.join(work, 'dex'), { recursive: true });
  fs.mkdirSync(path.join(work, 'gen'), { recursive: true });

  const java = fs
    .readFileSync(path.join(template, 'MainActivity.java'), 'utf8')
    .replaceAll('__PACKAGE__', variant.packageName);
  fs.writeFileSync(path.join(work, 'src', 'MainActivity.java'), java, 'utf8');

  const manifest = fs
    .readFileSync(path.join(template, 'AndroidManifest.xml'), 'utf8')
    .replaceAll('__PACKAGE__', variant.packageName)
    .replaceAll('__APP_NAME__', xml(variant.name))
    .replaceAll('__VERSION_CODE__', variant.versionCode)
    .replaceAll('__VERSION_NAME__', variant.versionName);
  fs.writeFileSync(path.join(work, 'AndroidManifest.xml'), manifest, 'utf8');
  fs.cpSync(path.join(template, 'res'), path.join(work, 'res'), { recursive: true });
  fs.copyFileSync(path.join(htmlDir, variant.html), path.join(work, 'assets', 'index.html'));

  run('javac', [
    '-encoding', 'UTF-8',
    '-source', '8',
    '-target', '8',
    '-classpath', platform,
    '-d', path.join(work, 'classes'),
    path.join(work, 'src', 'MainActivity.java')
  ]);
  run(bat('d8'), [
    '--lib', platform,
    '--min-api', '24',
    '--output', path.join(work, 'dex'),
    ...classFiles(path.join(work, 'classes'))
  ]);
  run(exe('aapt2'), ['compile', '--dir', path.join(work, 'res'), '-o', path.join(work, 'res.zip')]);
  run(exe('aapt2'), [
    'link',
    '-o', path.join(work, 'unsigned.apk'),
    '-I', platform,
    '--manifest', path.join(work, 'AndroidManifest.xml'),
    '-A', path.join(work, 'assets'),
    '--java', path.join(work, 'gen'),
    '--min-sdk-version', '24',
    '--target-sdk-version', '34',
    '--auto-add-overlay',
    path.join(work, 'res.zip')
  ]);
  run('jar', [
    '--update',
    '--file', path.join(work, 'unsigned.apk'),
    '-C', path.join(work, 'dex'),
    'classes.dex'
  ]);
  run(exe('zipalign'), [
    '-f', '4',
    path.join(work, 'unsigned.apk'),
    path.join(work, 'aligned.apk')
  ]);

  const output = path.join(outDir, variant.file);
  run(bat('apksigner'), [
    'sign',
    '--v4-signing-enabled', 'false',
    '--ks', keystore,
    '--ks-key-alias', keyAlias,
    '--ks-pass', `pass:${storePass}`,
    '--key-pass', `pass:${storePass}`,
    '--out', output,
    path.join(work, 'aligned.apk')
  ]);
  run(bat('apksigner'), ['verify', '--verbose', output]);
  fs.rmSync(`${output}.idsig`, { force: true });
  const size = Math.round(fs.statSync(output).size / 1024);
  console.log(`完成 ${variant.file} · ${variant.name} · ${size} KB`);
}
