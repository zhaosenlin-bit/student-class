/*
 * 把课件里指向站外的脚本、样式、字体与图片搬回课件自己的目录。
 *
 * 课件库答应过一件事：页面不向站外要东西，拷到任何一台电脑上都照样
 * 打开。要守住这句话，就得把课件引用的第三方库真的搬回来，放在课件
 * 自己的 assets/_ext/ 下面，并把页面里的地址改成指过去。
 *
 * 搬回来的东西有两样作用：
 *   - 写死的地址（<script src>、<link href>、CSS 里的 url()）在写文件
 *     时就换成相对地址；
 *   - 运行时才拼出来的地址（new Image()、fetch()、import()）由页面头上
 *     的一段小脚本接住。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/* 浏览器 UA：字体的样式表会按 UA 决定给 woff2 还是 ttf，给对了才不会拿到一坨乱码。 */
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/* 这些地址是命名空间，不是要取回来的东西。 */
const NOT_A_RESOURCE = /^(https?:)?\/\/(www\.)?w3\.org\//i;

const EXT_ROOT = 'assets/_ext';

const shortHash = text =>
  crypto.createHash('md5').update(text).digest('hex').slice(0, 8);

/*
 * 只有域名、没有路径的地址，通常给的是一段脚本而不是一份文档。
 * 这一份就是 tailwind：https://cdn.tailwindcss.com 直接就是那份脚本。
 */
const BARE_HOST = {
  'cdn.tailwindcss.com': 'tailwind.js',
};

/*
 * 有些地址写在上游就已经失效了。
 *
 * cdn.jsdelivr.net 上的 canvas-confetti 1.9.3 并没有
 * confetti.browser.min.js 这一个文件（浏览器自己去取也是 404），
 * 但同一份库在 unpkg 上叫 confetti.browser.js，内容一样。
 * 这里给它一条备用的路。
 */
const FALLBACK = {
  'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js': [
    'https://unpkg.com/canvas-confetti@1.9.3/dist/confetti.browser.js',
  ],
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/PointerLockControls.js': [
    'https://unpkg.com/three@0.128.0/examples/js/controls/PointerLockControls.js',
  ],
  'https://cdn.jsdelivr.net/npm/xlsx/dist/xlsx.full.min.js': [
    'https://unpkg.com/xlsx/dist/xlsx.full.min.js',
  ],
};

/*
 * 有些地址没有写版本号，取到的永远是最新的一版。
 *
 * @babel/standalone 的最新版已经把 JSX 的默认运行时改成了自动模式，
 * 会在页面里塞一行 `import { jsx } from "react/jsx-runtime"`。这些
 * 页面用的是 React 的 UMD 全局变量，页面本身也不是模块，这行 import
 * 一进来整页就停在空白。钉在 7 的最后一版，行为跟页面写的时候一样。
 */
const REWRITE = {
  'https://unpkg.com/@babel/standalone/babel.min.js':
    'https://unpkg.com/@babel/standalone@7.26.4/babel.min.js',
};

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
}

/*
 * 一个站外地址在课件自己的目录里叫什么。
 *
 * 目录按「域名/原来的路径」摆，和出包工具摆旧课件时一样，这样同一份
 * 第三方库在不同的课件里落在同一个地方，看得懂也找得到。
 */
export function localNameFor(url) {
  const parsed = new URL(url);
  const host = parsed.host;
  const clean = parsed.pathname.replace(/^\/+/, '');
  if (clean) {
    /*
     * 字体的样式表地址是 /css2 这样的，没有后缀。服务器照着后缀决定
     * 类型，没有后缀就会当成一坨二进制，浏览器不会把它当样式表用。
     * 问号后面的字体名单也要算进去：同一门课件里常常有两份 css2，
     * 两份各有各的名字，撞在一起就少了一份。
     */
    if (host === 'fonts.googleapis.com') {
      const last = clean.split('/').pop() || '';
      const base = /\.css$/i.test(last) ? last : last + '.css';
      const stamp = parsed.search ? '.' + shortHash(parsed.search) : '';
      return `${EXT_ROOT}/${host}/${base.replace(/\.css$/i, stamp + '.css')}`;
    }
    return `${EXT_ROOT}/${host}/${clean}`;
  }
  /* 只有域名没有路径：样式表、字体这些把参数挂在问号后面。 */
  const query = parsed.search.replace(/^\?/, '');
  if (!query) return `${EXT_ROOT}/${host}/${BARE_HOST[host] || 'index.html'}`;
  const ext = /\.([a-z0-9]{1,6})$/i.exec(query)?.[1] || 'css';
  const name = `${shortHash(query)}.${ext}`;
  return `${EXT_ROOT}/${host}/${name}`;
}

async function fetchOnce(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: '*/*' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return { buf, type: res.headers.get('content-type') || '' };
}

async function fetchRetry(url, tries = 4) {
  const target = REWRITE[url] || url;
  let last = null;
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise((r) => setTimeout(r, 500 * i));
    try {
      return await fetchOnce(target);
    } catch (e) {
      last = e;
      if (/ENOTFOUND|ENETUNREACH|certificate/i.test(String(e?.cause?.message || e?.message)))
        break;
    }
  }
  /* 原地址实在取不到，就走备用的一条。 */
  for (const alt of FALLBACK[url] || []) {
    try {
      return await fetchOnce(alt);
    } catch (e) {
      last = e;
    }
  }
  throw last || new Error('取不到：' + url);
}

/* ------------------------------------------------------- 找引用 -- */

const TAG_WITH_SRC = /<(script|link|img|iframe|audio|video|source|embed|track|input)\b([^>]*)>/gi;

function attrsOf(tagBody) {
  const out = [];
  const re = /([a-zA-Z-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let m;
  while ((m = re.exec(tagBody))) {
    out.push({ name: m[1].toLowerCase(), value: m[3] ?? m[4] ?? m[5] ?? '' });
  }
  return out;
}

const CSS_URL = /url\(\s*(['"]?)(https?:\/\/[^'")]+)\1\s*\)/gi;
const CSS_IMPORT = /@import\s+(?:url\()?\s*(['"])(https?:\/\/[^'"]+)\1/g;
const JS_IMPORT = /(?:\bimport\s+[^;'"]*?\bfrom\s*|\bimport\s*|\bimport\()\s*(['"])(https?:\/\/[^'"]+)\1/g;
const JS_CALL = /\b(?:fetch|new\s+Worker|new\s+SharedWorker)\s*\(\s*(['"])(https?:\/\/[^'"]+)\1/g;
const INLINE_STYLE = /style\s*=\s*(["'])([\s\S]*?)\1/gi;

/* 页面里所有会真的去取东西的站外地址。 */
function refsInHtml(text) {
  const found = new Set();
  for (const m of text.matchAll(TAG_WITH_SRC)) {
    for (const a of attrsOf(m[2])) {
      if (!/^(src|href|poster|data|srcset|data-src)$/.test(a.name)) continue;
      for (const piece of a.value.split(/[\s,]+/)) {
        if (/^https?:\/\//i.test(piece)) found.add(piece);
      }
    }
  }
  for (const m of text.matchAll(CSS_URL)) found.add(m[2]);
  for (const m of text.matchAll(CSS_IMPORT)) found.add(m[2]);
  for (const m of text.matchAll(JS_IMPORT)) found.add(m[2]);
  for (const m of text.matchAll(JS_CALL)) found.add(m[2]);
  for (const m of text.matchAll(INLINE_STYLE)) {
    for (const s of m[2].matchAll(CSS_URL)) found.add(s[2]);
  }
  return [...found].filter((u) => !NOT_A_RESOURCE.test(u));
}

function refsInCss(text) {
  const found = new Set();
  for (const m of text.matchAll(CSS_URL)) found.add(m[2]);
  for (const m of text.matchAll(CSS_IMPORT)) found.add(m[2]);
  return [...found].filter((u) => !NOT_A_RESOURCE.test(u));
}

/*
 * 一份搬回来的样式表里面，还写着它自己的相对地址：
 * `url(../webfonts/fa-solid-900.woff2)` 这样的。这些要按样式表自己的
 * 地址再算一遍，不然字体、图标跟着样式表进了库，样式表却还指着空处。
 */
const CSS_URL_ANY = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;
const CSS_IMPORT_ANY = /@import\s+(?:url\()?\s*(['"])([^'"]+)\1/g;
const SKIP_REF = /^(?:data:|blob:|about:|javascript:|#|mailto:|tel:)/i;

function refsInCssRelative(text) {
  const found = new Set();
  for (const m of text.matchAll(CSS_URL_ANY)) {
    const url = m[2].trim();
    if (!url || SKIP_REF.test(url)) continue;
    found.add(url);
  }
  for (const m of text.matchAll(CSS_IMPORT_ANY)) {
    const url = m[2].trim();
    if (!url || SKIP_REF.test(url)) continue;
    found.add(url);
  }
  return [...found].filter((u) => !NOT_A_RESOURCE.test(u));
}

function refsInJs(text) {
  const found = new Set();
  for (const m of text.matchAll(JS_IMPORT)) found.add(m[2]);
  for (const m of text.matchAll(JS_CALL)) found.add(m[2]);
  return [...found].filter((u) => !NOT_A_RESOURCE.test(u));
}

/*
 * 预连接只是给浏览器提个醒：某个域名一会儿可能要用得上。
 *
 * 它不是资源，搬不回来——搬回来反而会让浏览器去连一个自己目录里
 * 的地址。这种标记直接去掉。
 */
const PRECONNECT_TAG =
  /<link\b[^>]*\brel\s*=\s*["'](?:preconnect|dns-prefetch)["'][^>]*>\s*/gi;

/*
 * 模块映射表。
 *
 * 有的页面里放着一张表，把 react 这样的名字指向某个地址。如果页面
 * 里根本没用到这些名字（用的是页面另外引的那份 UMD 版），这张表就
 * 是一张废纸，留着只会让人以为要去站外取东西——删掉。用到了的，表
 * 里的地址要跟着搬回来。
 */
const IMPORTMAP =
  /<script[^>]*\btype\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi;

const escapeRe = text => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function usesSpecifier(html, key) {
  const tail = key.endsWith('/') ? '' : '(?![\\w-])';
  const re = new RegExp(
    '(?:\\bfrom\\s*|\\bimport\\s*\\(|\\bimport\\s+)[\'"]' + escapeRe(key) + tail,
    'i'
  );
  return re.test(html);
}

function splitImportMaps(html) {
  const urls = [];
  const text = html.replace(IMPORTMAP, (whole, body) => {
    const keys = [];
    const re = /"([^"]+)"\s*:\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(body))) keys.push({ key: m[1], url: m[2] });
    const alive = keys.filter(k => usesSpecifier(html, k.key));
    if (!alive.length) return '';
    for (const k of alive) urls.push(k.url);
    return whole;
  });
  return { text, urls };
}

/* ------------------------------------------------------ 搬回来 -- */

/*
 * 页面头上那一小段脚本。
 *
 * 有些库不是把地址写在纸面上，而是在跑起来的时候才拼出来：three.js 会
 * 把地址包进一次请求，new Image() 干脆绕过了所有能改的地方。这段脚本
 * 把这些出口都接住：地址是站外的，就换成课件自己目录里的那一份。
 */
function shim(exact, prefix) {
  return `<script>(function(){
var exact=${JSON.stringify(exact)};
var prefix=${JSON.stringify(prefix)};
function fix(u){
  if(typeof u!=='string'){
    if(typeof Request!=='undefined'&&u instanceof Request){
      try{return new Request(fix(u.url),u);}catch(e){return u;}
    }
    return u;
  }
  if(exact[u])return exact[u];
  for(var i=0;i<prefix.length;i++){if(u.indexOf(prefix[i][0])===0)return prefix[i][1]+u.slice(prefix[i][0].length);}
  return u;
}
var f=window.fetch;
if(f){window.fetch=function(u,o){try{u=fix(u);}catch(e){}return f.call(this,u,o);};}
var x=XMLHttpRequest.prototype.open;
if(x){XMLHttpRequest.prototype.open=function(m,u){try{u=fix(u);}catch(e){}return x.call(this,m,u);};}
var d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
if(d&&d.set){Object.defineProperty(HTMLImageElement.prototype,'src',{get:d.get,set:function(v){d.set.call(this,fix(v));}});}
var s=Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype,'src');
if(s&&s.set){Object.defineProperty(HTMLScriptElement.prototype,'src',{get:s.get,set:function(v){s.set.call(this,fix(v));}});}
var l=Object.getOwnPropertyDescriptor(HTMLLinkElement.prototype,'href');
if(l&&l.set){Object.defineProperty(HTMLLinkElement.prototype,'href',{get:l.get,set:function(v){l.set.call(this,fix(v));}});}
var md=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src');
if(md&&md.set){Object.defineProperty(HTMLMediaElement.prototype,'src',{get:md.get,set:function(v){md.set.call(this,fix(v));}});}
var I=window.Image;
if(I){var WI=function(u){var i=new I();if(u){try{i.src=fix(u);}catch(e){}}return i;};WI.prototype=I.prototype;window.Image=WI;}
var A=window.Audio;
if(A){var WA=function(u){var a=new A();if(u){try{a.src=fix(u);}catch(e){}}return a;};WA.prototype=A.prototype;window.Audio=WA;}
var sa=Element.prototype.setAttribute;
Element.prototype.setAttribute=function(n,v){if((n==='src'||n==='href')&&typeof v==='string'){try{v=fix(v);}catch(e){}}return sa.call(this,n,v);};
})();</script>`;
}

/*
 * 把一门课件里所有指向站外的东西搬回来。
 *
 * 返回两样东西：搬回来多少文件，以及页面头上要插的那段脚本。
 */
export async function localizeCourse(courseDir, { label = '' } = {}) {
  const urlToLocal = {};
  const prefix = [];
  const downloaded = [];
  const seen = new Map();

  const store = async url => {
    const key = url;
    if (seen.has(key)) return seen.get(key);
    const local = localNameFor(url);
    const abs = path.join(courseDir, local.replace(/\//g, path.sep));
    const promise = (async () => {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      const { buf, type } = await fetchRetry(url);
      fs.writeFileSync(abs, buf);
      downloaded.push({ url, local, bytes: buf.length });
      /* 样式表里还指着别的文件：字体、图标、瓦片，一个一个搬回来。 */
      if (/text\/css/i.test(type) || /\.css(\?|$)/i.test(url)) {
        const text = buf.toString('utf8');
        const deps = refsInCssRelative(text);
        const rewritten = [];
        for (const dep of deps) {
          let child;
          try {
            child = await store(new URL(dep, url).href);
          } catch (e) {
            console.warn(`  ! 样式表里的地址取不到 ${dep}（来自 ${url}）：${e.message}`);
            continue;
          }
          /* 样式表在自己的目录里，写的是相对自己那份的地址。 */
          const rel = path.posix.relative(path.posix.dirname(local), child.local);
          rewritten.push([dep, rel.startsWith('.') ? rel : './' + rel]);
        }
        let out = text;
        for (const [from, to] of rewritten) out = out.split(from).join(to);
        fs.writeFileSync(abs, out, 'utf8');
      }
      return { local };
    })();
    seen.set(key, promise);
    return promise;
  };

  /* 走一遍课件目录，把该改的文件改掉。 */
  const files = [];
  (function walk(dir, rel) {
    for (const it of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, it.name);
      const r = rel ? rel + '/' + it.name : it.name;
      if (it.isDirectory()) {
        /* 只跳过搬回来的那一堆，课件自己的 assets 目录还是要看的。 */
        if (r === EXT_ROOT) continue;
        walk(p, r);
      } else if (/\.(html?|css|js|mjs)$/i.test(it.name)) {
        files.push(p);
      }
    }
  })(courseDir, '');

  for (const file of files) {
    const original = fs.readFileSync(file, 'utf8');
    let text = original;
    const isHtml = /\.html?$/i.test(file);
    const isCss = /\.css$/i.test(file);
    let importUrls = [];
    if (isHtml) {
      const hints = text.replace(PRECONNECT_TAG, '');
      const split = splitImportMaps(hints);
      text = split.text;
      importUrls = split.urls;
      if (text !== original) fs.writeFileSync(file, text, 'utf8');
    }
    const refs = isHtml
      ? [...refsInHtml(text), ...importUrls]
      : isCss
        ? refsInCss(text)
        : refsInJs(text);
    if (!refs.length) continue;

    const rel = path.relative(courseDir, file).replace(/\\/g, '/');
    let out = text;
    for (const url of refs) {
      let local;
      try {
        local = (await store(url)).local;
      } catch (e) {
        console.warn(`  ! 取不到 ${url}：${e.message}`);
        continue;
      }
      /* 页面里的地址换成本地的那一份。相对地址对两种放法都成立。 */
      const target = path.posix.relative(path.posix.dirname(rel), local);
      out = out.split(url).join(target);
      urlToLocal[url] = local;
      const host = hostOf(url);
      const dir = path.posix.dirname(local);
      if (!prefix.some(([h]) => h === host))
        prefix.push([`https://${host}/`, dir.endsWith('/') ? dir : dir + '/']);
    }
    if (out !== text) fs.writeFileSync(file, out, 'utf8');
  }

  /*
   * 每一份页面都插上那段脚本，并把基准定在课件自己的目录里。
   *
   * 脚本里的地址是按每一份页面自己的位置算的：课件里有的页面在根上，
   * 有的在自己的子目录里，两处算出来的相对地址不一样。
   */
  for (const file of files) {
    if (!/\.html?$/i.test(file)) continue;
    /* 没有搬过任何东西的页面，原样留着就好，不必多一段脚本。 */
    if (!Object.keys(urlToLocal).length && !prefix.length) continue;
    const rel = path.relative(courseDir, file).replace(/\\/g, '/');
    const dir = path.posix.dirname(rel);
    const pageExact = {};
    for (const [url, local] of Object.entries(urlToLocal)) {
      const target = path.posix.relative(dir, local);
      pageExact[url] = target.startsWith('.') ? target : './' + target;
    }
    const pagePrefix = prefix.map(([h, p]) => [
      h,
      (() => {
        const rel = path.posix.relative(dir, p.replace(/\/$/, ''));
        return rel + '/';
      })(),
    ]);
    let html = fs.readFileSync(file, 'utf8');
    if (!html.includes('<base ')) {
      html = html.replace(
        /<head([^>]*)>/i,
        `<head$1>\n${shim(pageExact, pagePrefix)}\n<base href="./">`
      );
      fs.writeFileSync(file, html, 'utf8');
    }
  }

  return { downloaded, urlToLocal, prefix, label };
}

