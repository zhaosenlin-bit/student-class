/* Lesson definitions for all sixteen Grade-5 3D courseware documents.
 * Each lesson supplies a data model, a 3D scene builder, sliders and a quiz.
 * The shell (shell.html) owns the DOM, the handshake and the camera.
 * Plain browser script, no imports: inlined verbatim into every lesson. */
(function (global) {
  'use strict';
  var PI = Math.PI;
  function F(n) {
    if (!isFinite(n)) return '0';
    return Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : (Math.round(n * 10) / 10).toFixed(1);
  }
  function FX(n) { return isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2) : '0.00'; }
  function RI(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rot(p, m, deg) {
    var r = deg * PI / 180, c = Math.cos(r), s = Math.sin(r), dx = p[0] - m[0], dy = p[1] - m[1];
    return [m[0] + dx * c - dy * s, m[1] + dx * s + dy * c];
  }
  var C = {
    blue: '#5c9fb4', blueD: '#2f6f85', orange: '#e0a35e', purple: '#9a8ac4',
    green: '#4f9c68', wood: '#c69c6b', metal: '#b7c3bc', glass: '#cfe6ea',
    water: '#7fb9cf', brass: '#d7ad52', red: '#c9736a', dark: '#42544a',
    white: '#f6faf6', sand: '#e3d3ae', soil: ['#e6d6b0', '#d4bc90', '#c19c70', '#a8814f']
  };
  var U = 0.6, X0 = -4.3, Y0 = 0.16;

  function paper(V, poly, color, z0, z1, lift) {
    var p = poly.map(function (q) { return [q[0], q[1] + (lift || 0), 0]; });
    V.prismXY(p.map(function (q) { return [q[0], q[1]]; }), z0, z1, color);
  }
  function groundMarks(V, x, w) {
    V.shadow([[x - 0.2, -0.55], [x + w + 0.2, -0.55], [x + w + 0.2, 0.55], [x - 0.2, 0.55]], 0.13);
  }
  function ruler(V, x, len, label) {
    V.box(x + len / 2, 0.14, 1.5, len, 0.22, 0.34, C.metal);
    for (var i = 0; i <= len / U; i++) {
      var px = x + i * U, h = i % 5 === 0 ? 0.3 : 0.16;
      V.line([px, 0.26, 1.5], [px, 0.26 + h, 1.5], '#6b7a70', 1.1);
    }
    /* one caption only: per-tick numbers collided with the b / h annotations */
    if (label) V.label([x + len / 2 + 2.0, 0.06, 1.8], label, '#5b6b60', 10);
  }

  /* ================= 面积四实验（合集与 4 份单实验共用） ================= */
  var MATH_MODES = [
    { id: 'para', name: '平行四边形', steps: ['看原图', '沿高剪开', '平移三角片', '拼成长方形'], tips: ['先用尺看清底和高，每小格 1 cm。', '沿高剪下左边的直角三角形。', '把三角片向右平移 b，注意它是浮起来的。', '形状变了，面积一点没变。'] },
    { id: 'tri', name: '三角形', steps: ['看原图', '复制全等图形', '旋转 180°', '拼成平行四边形'], tips: ['先看清底和高。', '再拿一张完全一样的三角形纸。', '把它在桌面里旋转 180°。', '两张三角形正好是一张平行四边形。'] },
    { id: 'trap', name: '梯形', steps: ['看原图', '复制全等图形', '旋转 180°', '拼成平行四边形'], tips: ['上底 a、下底 b、高 h 分别在哪。', '复制一个全等梯形。', '旋转 180° 后与原来互补。', '底变成 (a+b)，一张梯形占一半。'] },
    { id: 'combo', name: '组合图形', steps: ['看原图', '画出分割线', '分成两块', '分别求面积再相加'], tips: ['这是一面房子形墙面。', '沿屋檐画一条分割线。', '拆成长方形和三角形。', '两块面积相加就是总面积。'] }
  ];
  var MATH_REAL = {
    para: '小区里斜边的花坛、推拉门上的菱形格，剪拼后就是一张长方形草皮。',
    tri: '红领巾、三角尺、路边的警示牌，两个完全一样的三角形能拼成平行四边形。',
    trap: '水渠横截面、堤坝和梯田，上底短下底长，两个全等梯形能推出面积。',
    combo: '教室侧面的「房子形」墙面 = 长方形墙身 + 三角形屋顶，分开算再相加。'
  };
  function mathModel(s) {
    var b = s.b, h = s.h, a = Math.min(s.a, b - 1), h1 = s.h1, h2 = s.h2, S, eq, why, lead;
    if (s.mode === 'para') {
      S = b * h; eq = 'S = b × h = ' + F(b) + ' cm × ' + F(h) + ' cm = ' + F(S) + ' cm²';
      why = '沿高剪下左边的直角三角形，向右平移 b，拼成长 b、宽 h 的长方形。纸片形状变了，面积没变。'; lead = '平行四边形';
    } else if (s.mode === 'tri') {
      S = b * h / 2; eq = '2S = b × h → S = b × h ÷ 2 = ' + F(b) + ' × ' + F(h) + ' ÷ 2 = ' + F(S) + ' cm²';
      why = '两张全等三角形旋转 180° 拼成平行四边形，所以一个三角形是它的一半。'; lead = '三角形';
    } else if (s.mode === 'trap') {
      S = (a + b) * h / 2; eq = '2S = (a + b) × h → S = (a + b) × h ÷ 2 = (' + F(a) + ' + ' + F(b) + ') × ' + F(h) + ' ÷ 2 = ' + F(S) + ' cm²';
      why = '两张全等梯形旋转拼成底 (a+b)、高 h 的平行四边形，一张梯形占一半。'; lead = '梯形';
    } else {
      S = b * h1 + b * h2 / 2;
      eq = 'S = 长方形 + 三角形 = ' + F(b) + '×' + F(h1) + ' + ' + F(b) + '×' + F(h2) + '÷2 = ' + F(S) + ' cm²';
      why = '沿屋檐画分割线，把没学过的图形拆成长方形和三角形，分别算面积再相加。'; lead = '组合图形';
    }
    var rows = [['底 / 下底 b', F(b) + ' cm'], ['高 h', F(s.mode === 'combo' ? h1 : h) + ' cm']];
    if (s.mode === 'trap') rows.splice(1, 0, ['上底 a', F(a) + ' cm']);
    if (s.mode === 'combo') rows.push(['屋顶高 h₂', F(h2) + ' cm']);
    return {
      rows: rows, key: '面积 S', value: F(S), unit: 'cm²', eq: eq, why: why, lead: lead,
      real: MATH_REAL[s.mode], stamp: s.step >= 3 ? '✓ 等积变换完成 · 形状变了面积没变' : '○ 逐步操作以完成变换'
    };
  }
  function mathSliders(s) {
    if (s.mode === 'trap') return [['b', '下底 b (cm)', 3, 8, 1], ['a', '上底 a (cm)', 1, s.b - 1, 1], ['h', '高 h (cm)', 2, 7, 1]];
    if (s.mode === 'combo') return [['b', '宽 b (cm)', 3, 9, 1], ['h1', '墙身高 h₁ (cm)', 1, 5, 1], ['h2', '屋顶高 h₂ (cm)', 1, 4, 1]];
    return [['b', '底 b (cm)', 2, 9, 1], ['h', '高 h (cm)', 2, 7, 1]];
  }
  function mathScene(s, m, V) {
    var b = s.b * U, h = s.h * U, a = Math.min(s.a, s.b - 1) * U, h1 = s.h1 * U, h2 = s.h2 * U;
    var sh = 0.95, t = s.t || 1, step = s.step, x = X0;
    V.plate([[-7.5, -5], [7.5, -5], [7.5, 5], [-7.5, 5]], 0, '#e9dfc6', 1, 0);
    V.plate([[-6, -3.4], [6, -3.4], [6, 3.4], [-6, 3.4]], 0.02, '#fbf8ec', 1, 0);
    for (var g = -6; g <= 6; g += U) {
      V.line([g, 0.035, -3.4], [g, 0.035, 3.4], '#ded7c0', 0.55);
    }
    for (var q = -3.4; q <= 3.4; q += U) {
      V.line([-6, 0.035, q], [6, 0.035, q], '#ded7c0', 0.55);
    }
    ruler(V, x, 8.4, '钢尺 · 1 格 = 1 cm');
    V.box(-5.3, 0.12, -2.6, 0.9, 0.24, 0.5, '#9aa6a0');
    V.label([-5.3, 0.52, -2.6], '方格纸', '#5b6b60', 10);
    groundMarks(V, x, b + sh);
    if (s.mode === 'para') {
      var para = [[x, Y0], [x + b, Y0], [x + b + sh, Y0 + h], [x + sh, Y0 + h]];
      var rest = [[x + sh, Y0], [x + b, Y0], [x + b + sh, Y0 + h], [x + sh, Y0 + h]];
      var triA = [[x, Y0], [x + sh, Y0], [x + sh, Y0 + h]];
      if (step === 0) paper(V, para, C.blue, -0.1, 0.1);
      else {
        paper(V, rest, C.blue, -0.1, 0.1);
        V.line([x + sh, Y0 + 0.02, 0.12], [x + sh, Y0 + h, 0.12], '#c9752f', 1.6);
        var moved = triA.map(function (p) { return [p[0] + b * t, p[1] + 0.55 * Math.sin(PI * t)]; });
        paper(V, moved, C.orange, -0.32, -0.14, 0);
        if (step >= 3 && t > 0.95) V.label([x + b / 2 + sh, Y0 + h + 0.5, 0], '长 b × 宽 h', '#1d6f85', 12);
      }
      V.label([x + b / 2, Y0 - 0.42, 0.9], 'b = ' + F(s.b) + ' cm', '#a35b23', 12);
      V.label([x - 0.35, Y0 + h / 2, 0.9], 'h = ' + F(s.h) + ' cm', '#a35b23', 12);
    } else if (s.mode === 'tri') {
      var p = b * 0.45, T = [[x, Y0], [x + b, Y0], [x + p, Y0 + h]], M = [(x + b + p) / 2, Y0 + h / 2];
      paper(V, T, C.blue, -0.1, 0.1);
      if (step === 1) paper(V, T.map(function (z) { return [z[0] + 0.22, z[1] + 0.2]; }), C.purple, -0.3, -0.14);
      else if (step >= 2) {
        var cp = T.map(function (z) { return rot(z, M, 180); });
        if (step === 2) cp = cp.map(function (z) { return [z[0] - 0.3 * (1 - t), z[1] + 0.6 * (1 - t)]; });
        paper(V, cp, C.purple, -0.32, -0.14);
      }
      V.label([x + b / 2, Y0 - 0.42, 0.9], 'b = ' + F(s.b) + ' cm', '#a35b23', 12);
      V.label([x - 0.35, Y0 + h / 2, 0.9], 'h = ' + F(s.h) + ' cm', '#a35b23', 12);
    } else if (s.mode === 'trap') {
      var c = (b - a) / 2, Q = [[x, Y0], [x + b, Y0], [x + c + a, Y0 + h], [x + c, Y0 + h]];
      var M2 = [(x + b + c + a) / 2, Y0 + h / 2];
      paper(V, Q, C.blue, -0.1, 0.1);
      if (step === 1) paper(V, Q.map(function (z) { return [z[0] + 0.22, z[1] + 0.2]; }), C.purple, -0.3, -0.14);
      else if (step >= 2) {
        var cq = Q.map(function (z) { return rot(z, M2, 180); });
        if (step === 2) cq = cq.map(function (z) { return [z[0] - 0.3 * (1 - t), z[1] + 0.6 * (1 - t)]; });
        paper(V, cq, C.purple, -0.32, -0.14);
      }
      V.label([x + b / 2, Y0 - 0.42, 0.9], 'b = ' + F(s.b) + ' cm', '#a35b23', 12);
      V.label([x + c + a / 2, Y0 + h + 0.42, 0], 'a = ' + F(Math.min(s.a, s.b - 1)) + ' cm', '#6b5ca5', 12);
      V.label([x - 0.35, Y0 + h / 2, 0.9], 'h = ' + F(s.h) + ' cm', '#a35b23', 12);
    } else {
      var rect = [[x, Y0], [x + b, Y0], [x + b, Y0 + h1], [x, Y0 + h1]];
      var roof = [[x, Y0 + h1], [x + b, Y0 + h1], [x + b / 2, Y0 + h1 + h2]];
      var off = step >= 3 ? 0.5 * t : 0;
      paper(V, rect, C.blue, -0.1, 0.1);
      V.line([x, Y0 + h1, 0.12], [x + b, Y0 + h1, 0.12], '#c9752f', 1.6);
      paper(V, roof.map(function (z) { return [z[0], z[1] + off]; }), C.orange, -0.3, -0.14);
      V.label([x + b / 2, Y0 - 0.42, 0.9], 'b = ' + F(s.b) + ' cm', '#a35b23', 12);
      V.label([x - 0.35, Y0 + h1 / 2, 0.9], 'h₁ = ' + F(s.h1) + ' cm', '#a35b23', 12);
    }
    V.label([3.6, Y0 + 3.4, 0], '3D 视角 · 拖动旋转', '#7d8b80', 11);
  }
  function mathQuiz(s) {
    var m = s.mode, p = { b: RI(3, 8), a: 1, h: RI(2, 6), h1: RI(1, 4), h2: RI(1, 4) };
    p.a = RI(1, p.b - 1);
    var right = m === 'para' ? p.b * p.h : m === 'tri' ? p.b * p.h / 2 :
      m === 'trap' ? (p.a + p.b) * p.h / 2 : p.b * p.h1 + p.b * p.h2 / 2;
    var cands = m === 'para' ? [p.b + p.h, right * 2, p.b * 2 + p.h * 2] :
      m === 'tri' ? [p.b * p.h, p.b + p.h, p.b * p.h / 3] :
      m === 'trap' ? [(p.a + p.b) * p.h, p.a + p.b + p.h, p.b * p.h] :
      [p.b * (p.h1 + p.h2), p.b * p.h1 + p.b * p.h2, p.b * p.h1];
    cands = cands.concat([right + 2, right - 2, Math.max(1, Math.round(right / 2))]);
    var opts = [right], i;
    for (i = 0; i < cands.length && opts.length < 4; i++) {
      var d = cands[i];
      if (d > 0 && opts.every(function (o) { return Math.abs(o - d) > 0.01; })) opts.push(d);
    }
    while (opts.length < 4) opts.push(right + opts.length * 7);
    opts.sort(function () { return Math.random() - 0.5; });
    var q = m === 'para' ? '平行四边形彩纸：底 ' + p.b + ' cm，高 ' + p.h + ' cm，面积是多少？' :
      m === 'tri' ? '三角形小红旗：底 ' + p.b + ' cm，高 ' + p.h + ' cm，面积是多少？' :
      m === 'trap' ? '梯形水渠截面：上底 ' + p.a + ' cm，下底 ' + p.b + ' cm，高 ' + p.h + ' cm，面积是多少？' :
      '房子形墙面：宽 ' + p.b + ' cm、墙身高 ' + p.h1 + ' cm，屋顶高 ' + p.h2 + ' cm，总面积是多少？';
    return { q: q, right: right, opts: opts, unit: ' cm²' };
  }

  /* ================= 长方体与正方体 ================= */
  function boxModel(s) {
    var a = s.a, b = s.b, c = s.c, V = a * b * c, S = 2 * (a * b + a * c + b * c), E = 4 * (a + b + c);
    return {
      rows: [['长 a', F(a) + ' cm'], ['宽 b', F(b) + ' cm'], ['高 c', F(c) + ' cm'], ['单位方块', F(V) + ' 个']],
      key: '体积 V', value: F(V), unit: 'cm³',
      eq: 'V = a × b × c = ' + F(a) + ' × ' + F(b) + ' × ' + F(c) + ' = ' + F(V) + ' cm³；表面积 S = 2(ab+ac+bc) = ' + F(S) + ' cm²；棱长总和 = ' + F(E) + ' cm',
      why: '把长方体切成 1 cm³ 的小正方体：每层 a×b 个，一共 c 层，所以体积是 a×b×c。a=b=c 时就是正方体。',
      lead: '长方体与正方体', real: '纸箱、鱼缸、魔方和教室里的粉笔盒，都可以用长宽高三个数算出能装多少。',
      stamp: a === b && b === c ? '✓ 长宽高相等 → 这是正方体' : '○ 调成长宽高相等，看看正方体'
    };
  }
  function boxScene(s, m, V) {
    var a = s.a, b = s.b, c = s.c, u = 0.86;
    V.floor(15, 10, '#e9dfc6');
    V.shadow([[-3.4, -2.2], [3.4, -2.2], [3.4, 2.2], [-3.4, 2.2]], 0.15);
    var i, j, k;
    for (i = 0; i < a; i++) for (j = 0; j < b; j++) for (k = 0; k < c; k++) {
      var x = (i - (a - 1) / 2) * u, z = (j - (b - 1) / 2) * u, y = 0.18 + k * u;
      var col = (i + j + k) % 2 ? C.blue : '#78b6c7';
      V.box(x, y + u / 2 - 0.42, z, u * 0.92, u * 0.92, u * 0.92, col, 0.92);
    }
    V.box(0, 0.1 + (c * u) / 2, 0, a * u + 0.14, c * u + 0.14, b * u + 0.14, C.glass, 0.16);
    V.label([0, 1.15 + c * u, 0], 'a × b × c = ' + F(a * b * c) + ' 个 1 cm³ 方块', '#1d6f85', 12);
    V.label([-2.8, 0.8, 1.9], '长 a = ' + F(a) + ' cm', '#a35b23', 11);
    V.label([3.3, 0.25, -2.6], '宽 b = ' + F(b) + ' cm', '#a35b23', 11);
    V.label([3.6, 2.1 + c * 0.2, 0], '高 c = ' + F(c) + ' cm', '#a35b23', 11);
  }
  function boxQuiz(s) {
    var a = RI(2, 5), b = RI(2, 5), c = RI(2, 5), right = a * b * c;
    var opts = [right, a * b + c, a + b + c, 2 * (a * b + a * c + b * c)];
    opts = opts.filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    while (opts.length < 4) opts.push(right + opts.length * 3);
    opts.sort(function () { return Math.random() - 0.5; });
    return { q: '一个长方体：长 ' + a + ' cm、宽 ' + b + ' cm、高 ' + c + ' cm，体积是多少？', right: right, opts: opts, unit: ' cm³' };
  }

  /* ================= 因数与倍数 ================= */
  function factorModel(s) {
    var n = s.n, fs = [], i;
    for (i = 1; i <= n; i++) if (n % i === 0) fs.push(i);
    var r = fs.length > 2 ? fs[fs.length - 2] : 1, c = n / r;
    return {
      n: n, factors: fs, gridR: r, gridC: c,
      rows: [['数字 n', F(n)], ['因数个数', F(fs.length) + ' 个'], ['因数', fs.join(', ')], ['类型', fs.length === 2 ? '质数' : '合数']],
      key: '阵列', value: F(r) + ' × ' + F(c), unit: '',
      eq: F(n) + ' = ' + F(r) + ' × ' + F(c) + '；' + F(n) + ' 的因数有 ' + fs.join('、') + '，共 ' + fs.length + ' 个。',
      why: '能整除 n 的数叫因数。把 n 个小方块排成 r 行 c 列的矩形，就找到一对因数 r 和 c；只有 1 和它本身两个因数的是质数。',
      lead: '因数与倍数', real: '把 12 块饼干排成 3 行 4 列或 2 行 6 列，就是在找 12 的因数；排不出矩形（只能排一行）的就是质数。',
      stamp: fs.length === 2 ? '✓ ' + F(n) + ' 是质数，只能排成一行' : '✓ 可以排成 ' + F(r) + ' × ' + F(c) + ' 的方块阵列'
    };
  }
  function factorScene(s, m, V) {
    var n = s.n, r = m.gridR, c = m.gridC, u = 0.68, gap = 0.1, i, j;
    V.floor(15, 10, '#e9dfc6');
    var w = c * u, d = r * u;
    V.shadow([[-w / 2 - 0.3, -d / 2 - 0.3], [w / 2 + 0.3, -d / 2 - 0.3], [w / 2 + 0.3, d / 2 + 0.3], [-w / 2 - 0.3, d / 2 + 0.3]], 0.14);
    for (i = 0; i < r; i++) for (j = 0; j < c; j++) {
      var x = (j - (c - 1) / 2) * (u + gap), z = (i - (r - 1) / 2) * (u + gap);
      V.box(x, 0.34, z, u, 0.6, u, i % 2 ? C.orange : '#6aa9bd', 0.95);
    }
    V.label([0, 1.4, 0], F(n) + ' = ' + F(r) + ' × ' + F(c), '#1d6f85', 14);
    V.label([0, 0.1, d / 2 + 0.9], F(r) + ' 行 × ' + F(c) + ' 列 = ' + F(n) + ' 个方块', '#a35b23', 11);
    if (m.factors.length === 2) V.label([0, 2.1, 0], '只能排成 1 × ' + F(n) + ' → 质数', '#6b5ca5', 12);
  }
  function factorQuiz(s) {
    var n = RI(8, 30), fs = [], i;
    for (i = 1; i <= n; i++) if (n % i === 0) fs.push(i);
    var right = fs.length;
    var opts = [right, right + 1, Math.max(2, right - 1), right + 2].filter(function (v, k, a) { return a.indexOf(v) === k; });
    while (opts.length < 4) opts.push(right + opts.length);
    opts.sort(function () { return Math.random() - 0.5; });
    return { q: F(n) + ' 一共有多少个因数？（含 1 和它本身）', right: right, opts: opts, unit: ' 个' };
  }

  /* ================= 分数的意义 ================= */
  function fracModel(s) {
    var n = s.n, k = Math.min(s.k, n), v = k / n;
    return {
      rows: [['平均分成的份数', F(n) + ' 份'], ['取走的份数', F(k) + ' 份'], ['小数', FX(v)], ['百分数', F(v * 100) + ' %']],
      key: '分数', value: F(k) + '/' + F(n), unit: '',
      eq: F(k) + '/' + F(n) + ' = ' + FX(v) + ' = ' + F(v * 100) + '%；分数单位是 1/' + F(n) + '。',
      why: '把一个整体平均分成 n 份，取其中 k 份就是 k/n。分母表示平均分成几份，分子表示取了几份。',
      lead: '分数的意义', real: '一块蛋糕切成 8 块，拿走 3 块就是 3/8；披萨、巧克力和量杯上的刻度都是分数。',
      stamp: k === 0 ? '○ 还没有取任何一份' : k === n ? '✓ 取满 n 份 = 1 个整体' : '✓ ' + F(k) + ' 份被取走，还剩 ' + F(n - k) + ' 份'
    };
  }
  function fracScene(s, m, V) {
    var n = s.n, k = Math.min(s.k, n), R = 2.35, i, j;
    V.floor(15, 10, '#e9dfc6');
    V.shadow([[-R - 0.4, -R - 0.4], [R + 0.4, -R - 0.4], [R + 0.4, R + 0.4], [-R - 0.4, R + 0.4]], 0.13);
    V.cyl(0, 0.22, 0, R + 0.12, 0.3, C.metal, 1, 18);
    for (i = 0; i < n; i++) {
      var a0 = -PI / 2 + 2 * PI * i / n, a1 = -PI / 2 + 2 * PI * (i + 1) / n;
      var poly = [[0, 0]], t;
      for (j = 0; j <= 5; j++) {
        t = a0 + (a1 - a0) * j / 5;
        poly.push([R * Math.cos(t), R * Math.sin(t)]);
      }
      var y0 = 0.38, y1 = i < k ? 0.98 : 0.82;
      V.prismXZ(poly, y0, y1, i < k ? C.orange : '#f2e6cd', 0.98);
      var mid = (a0 + a1) / 2;
      /* one wedge is enough: n labels on a small cake overlapped each other */
      if (i === 0) V.label([R * 0.62 * Math.cos(mid), y1 + 0.3, R * 0.62 * Math.sin(mid)],
        '1/' + F(n), i < k ? '#8a4d18' : '#8e846c', 10);
    }
    V.label([0, 1.85, 0], F(k) + ' / ' + F(n), k > 0 ? '#a35b23' : '#1d6f85', 15);
    V.label([0, 0.1, R + 0.1], '平均分成 ' + F(n) + ' 份 · 取 ' + F(k) + ' 份', '#5b6b60', 11);
  }
  function fracQuiz(s) {
    var n = RI(3, 9), k = RI(1, n - 1), right = Math.round(k / n * 100);
    var opts = [right, Math.round((k + 1) / n * 100), Math.round((k - 1 < 0 ? 1 : k - 1) / n * 100), Math.round(k / (n + 1) * 100)];
    opts = opts.filter(function (v, i, a) { return a.indexOf(v) === i; });
    while (opts.length < 4) opts.push(Math.min(100, right + opts.length * 7));
    opts.sort(function () { return Math.random() - 0.5; });
    return { q: '把一个整体平均分成 ' + n + ' 份，取其中 ' + k + ' 份，大约是百分之多少？', right: right, opts: opts, unit: ' %' };
  }

  /* ================= 科学七实验（4 旧 + 3 新） ================= */
  var SCI_MODES = [
    { id: 'light', name: '① 光与影', steps: ['打开手电', '光沿直线', '被木块挡住', '屏上量影子'] },
    { id: 'time', name: '② 计量时间', steps: ['拉开摆球', '放手摆动', '用秒表计时', '改变摆长'] },
    { id: 'earth', name: '③ 地球表面', steps: ['沉积成层', '地壳抬升', '下雨冲刷', '量峡谷深度'] },
    { id: 'eco', name: '④ 生物与环境', steps: ['铺砂石种草', '放入小鱼', '放入大鱼', '读溶氧仪'] },
    { id: 'heat', name: '⑤ 热', steps: ['点燃酒精灯', '加热烧杯', '读温度计', '观察热胀'] },
    { id: 'elec', name: '⑥ 电', steps: ['装好电池', '接通电路', '闭合开关', '读电流表'] },
    { id: 'float', name: '⑦ 沉浮与浮力', steps: ['放入水槽', '比较密度', '读弹簧秤', '判断沉浮'] }
  ];
  var SCI_REAL = {
    light: '操场上太阳越低，旗杆和影子越长；手电筒、木块和白屏就是缩小版的现场。',
    time: '老式摆钟靠摆的等时性走时；摆长 1 m 左右，一个来回大约 2 s。',
    earth: '雨后的山坡、河边的峡谷，都是雨水一层层冲刷岩层留下的痕迹，通常以毫米/年计。',
    eco: '课桌上的生态瓶：水草造氧，小鱼吃食，溶氧太低鱼会浮头，数量配得刚好才稳定。',
    heat: '温度计里的液柱会随温度升降，这是液体热胀冷缩；烧水时壶口冒出的白气是水蒸气遇冷凝结的小水滴。',
    elec: '手电筒里电池、导线、开关和灯泡连成一圈，电路通了灯才亮；电流表串在电路里读安培。',
    float: '同样大小的铁块沉、木块浮，是因为密度不同；盐水密度大，能让鸡蛋浮起来。'
  };
  var SCI_WHY = {
    light: '光沿直线传播，被不透明木块挡住就在屏上留下影子。由相似三角形，影子高 = 物高 × (d₁+d₂) ÷ d₁。',
    time: '摆的周期只由摆长决定（等时性）：T = 2π√(L/g)。摆长变长，周期变长，1 分钟摆动次数变少。',
    earth: '岩层一层层沉积后被抬升，雨水沿裂隙冲刷，长期积累切出 V 形峡谷，侵蚀速度约以毫米/年计。',
    eco: '水草光合作用产生氧气和食物，鱼消耗它们。任一边过多都会让溶氧或食物失衡，稳定度下降。',
    heat: '加热使液体温度升高、体积膨胀，温度计细管里的液柱随之上升。热量从高温处传向低温处。',
    elec: '电路必须闭合才有电流，I = U/R。电压越高、电阻越小，电流越大，灯泡也越亮。',
    float: '物体受到的浮力等于排开液体的重力 F = ρ液·g·V排。物体密度小于液体就上浮，大于就下沉。'
  };
  function sciModel(s) {
    var u = s.unit;
    if (u === 'light') {
      var shadow = s.ho * (1 + s.d2 / s.d1);
      return {
        rows: [['光源→木块 d₁', F(s.d1) + ' cm'], ['木块→白屏 d₂', F(s.d2) + ' cm'], ['木块高', F(s.ho) + ' cm'], ['屏高', '140 cm']],
        key: '影子高', value: FX(shadow), unit: 'cm', shadow: shadow,
        eq: '影子高 = 物高 × (d₁+d₂) ÷ d₁ = ' + F(s.ho) + ' × (' + F(s.d1) + '+' + F(s.d2) + ') ÷ ' + F(s.d1) + ' = ' + FX(shadow) + ' cm',
        why: SCI_WHY.light, lead: '光与影', real: SCI_REAL.light,
        stamp: shadow > 140 ? '○ 影子超过屏高，被截断了' : '✓ 影子完整落在白屏上'
      };
    }
    if (u === 'time') {
      var T = 2 * PI * Math.sqrt(s.L / 9.8), pm = 60 / T;
      return {
        rows: [['摆长 L', FX(s.L) + ' m'], ['重力加速度 g', '9.8 m/s²'], ['周期 T', FX(T) + ' s'], ['每分钟摆动', F(pm) + ' 次']],
        key: '周期 T', value: FX(T), unit: 's', T: T, perMin: pm,
        eq: 'T = 2π√(L/g) = 2π√(' + FX(s.L) + ' ÷ 9.8) = ' + FX(T) + ' s，1 分钟约摆动 ' + F(pm) + ' 次',
        why: SCI_WHY.time, lead: '计量时间（摆）', real: SCI_REAL.time, stamp: '✓ 摆长不变，每次来回用的时间几乎一样'
      };
    }
    if (u === 'earth') {
      var d = Math.min(20, 0.8 * s.rain * s.years);
      return {
        rows: [['雨量', F(s.rain) + ' 级'], ['时间', F(s.years) + ' 年'], ['侵蚀速率', FX(0.8 * s.rain) + ' mm/年'], ['带走泥沙', FX(d * 1.6) + ' g']],
        key: '侵蚀深度', value: FX(d), unit: 'mm', depth: d,
        eq: '侵蚀深度 ≈ 0.8 mm/年 × 雨量 ' + F(s.rain) + ' 级 × ' + F(s.years) + ' 年 = ' + FX(d) + ' mm；带走泥沙约 ' + FX(d * 1.6) + ' g',
        why: SCI_WHY.earth, lead: '地球表面的变化', real: SCI_REAL.earth, stamp: '✓ 雨量越大、时间越长，峡谷越深'
      };
    }
    if (u === 'eco') {
      var oxy = 2 * s.plants - (s.fish + 1.5 * s.big), food = s.plants - (0.8 * s.fish + 1.2 * s.big);
      var stable = Math.max(0, Math.min(100, 100 - Math.abs(oxy) * 9 - Math.abs(food) * 8));
      return {
        rows: [['水草', F(s.plants) + ' 株'], ['小鱼 / 大鱼', F(s.fish) + ' / ' + F(s.big) + ' 条'], ['食物余量', F(food) + ' 份/天'], ['稳定度', F(stable) + ' %']],
        key: '溶氧余量', value: F(oxy), unit: 'mg/L', oxy: oxy, food: food, stable: stable,
        eq: '溶氧余量 = 2×水草 −(小鱼+1.5×大鱼) = ' + F(oxy) + ' mg/L；食物余量 ' + F(food) + ' 份/天；稳定度 ' + F(stable) + '%',
        why: SCI_WHY.eco, lead: '生物与环境（生态瓶）', real: SCI_REAL.eco,
        stamp: stable > 70 ? '✓ 生态瓶接近平衡' : '○ 生物数量失衡，调整一下'
      };
    }
    if (u === 'heat') {
      var temp = 20 + s.power * s.mins * 2.4, rise = temp - 20, liquid = 1 + rise * 0.055;
      return {
        rows: [['火力', F(s.power) + ' 档'], ['加热时间', F(s.mins) + ' min'], ['起始温度', '20 °C'], ['液柱', FX(liquid) + ' cm']],
        key: '水温', value: FX(temp), unit: '°C', temp: temp, liquid: liquid,
        eq: '水温 = 20 °C + ' + F(s.power) + ' 档 × ' + F(s.mins) + ' min × 2.4 = ' + FX(temp) + ' °C；液柱受热膨胀到 ' + FX(liquid) + ' cm',
        why: SCI_WHY.heat, lead: '热与温度', real: SCI_REAL.heat, stamp: temp >= 100 ? '✓ 水已沸腾，温度不再上升' : '✓ 液柱随温度升高而上升'
      };
    }
    if (u === 'elec') {
      var I = s.sw ? s.volt / s.res : 0, P = I * I * s.res, bright = Math.min(100, P / 9 * 100);
      return {
        rows: [['电压 U', F(s.volt) + ' V'], ['电阻 R', F(s.res) + ' Ω'], ['开关', s.sw ? '闭合' : '断开'], ['功率 P', FX(P) + ' W']],
        key: '电流 I', value: FX(I), unit: 'A', I: I, bright: bright,
        eq: 'I = U ÷ R = ' + F(s.volt) + ' V ÷ ' + F(s.res) + ' Ω = ' + FX(I) + ' A；灯泡功率 P = I²R = ' + FX(P) + ' W',
        why: SCI_WHY.elec, lead: '简单电路', real: SCI_REAL.elec,
        stamp: s.sw ? '✓ 电路闭合，灯泡亮 ' + F(bright) + '%' : '○ 开关断开，电流为 0'
      };
    }
    var rho = s.rho, rhoL = s.liquid, vol = s.vol;
    var G = rho * vol * 9.8 / 1000, Fb = rhoL * vol * 9.8 / 1000;
    var stateTxt = rho < rhoL - 0.05 ? '上浮' : rho > rhoL + 0.05 ? '下沉' : '悬浮';
    return {
      rows: [['物体密度 ρ', FX(rho) + ' g/cm³'], ['液体密度', FX(rhoL) + ' g/cm³'], ['体积 V', F(vol) + ' cm³'], ['状态', stateTxt]],
      key: '浮力 F', value: FX(Fb), unit: 'N', G: G, Fb: Fb, stateTxt: stateTxt,
      eq: '重力 G = ρ物·g·V = ' + FX(G) + ' N；浮力 F = ρ液·g·V排 = ' + FX(Fb) + ' N；ρ物 ' + (rho < rhoL ? '<' : '>') + ' ρ液 → ' + stateTxt,
      why: SCI_WHY.float, lead: '沉浮与浮力', real: SCI_REAL.float,
      stamp: '✓ ' + stateTxt + '：比较 ρ物 与 ρ液 就能判断'
    };
  }
  function sciSliders(s) {
    if (s.unit === 'light') return [['d1', '光源→木块 d₁ (cm)', 60, 160, 20], ['d2', '木块→白屏 d₂ (cm)', 20, 80, 20], ['ho', '木块高 (cm)', 40, 60, 10]];
    if (s.unit === 'time') return [['L', '摆长 L (m)', 0.2, 1.2, 0.1]];
    if (s.unit === 'earth') return [['rain', '雨量 (级)', 1, 5, 1], ['years', '时间 (年)', 1, 5, 1]];
    if (s.unit === 'eco') return [['plants', '水草 (株)', 1, 8, 1], ['fish', '小鱼 (条)', 0, 8, 1], ['big', '大鱼 (条)', 0, 4, 1]];
    if (s.unit === 'heat') return [['power', '火力 (档)', 1, 5, 1], ['mins', '加热时间 (min)', 0, 8, 1]];
    if (s.unit === 'elec') return [['volt', '电压 U (V)', 1.5, 9, 1.5], ['res', '电阻 R (Ω)', 1, 6, 1], ['sw', '开关 (0断/1通)', 0, 1, 1]];
    return [['rho', '物体密度 (g/cm³)', 0.4, 2, 0.2], ['vol', '体积 (cm³)', 1, 5, 1], ['liquid', '液体密度 (g/cm³)', 1, 1.3, 0.1]];
  }
  function sciScene(s, m, V) {
    var u = s.unit, i;
    V.floor(15, 10, '#dfe7e0');
    if (u === 'light') {
      var L = -4.4, O = -1.0, Sx = 3.2;
      V.shadow([[L - 0.4, -1], [Sx + 0.4, -1], [Sx + 0.4, 1], [L - 0.4, 1]], 0.12);
      V.cyl(L, 0.75, 0, 0.42, 0.7, C.dark, 1, 12);
      V.cone(L + 0.48, 0.75, 0, 0.52, 0.55, '#e9cf78', 1, 12);
      V.cyl(L + 0.72, 0.75, 0, 0.42, 0.08, '#ffe9a3', 0.65, 12);
      V.box(O, 0.85, 0, 0.62, 1.7, 0.62, C.wood);
      V.plate([[L + 0.8, -0.3], [L + 0.8, 0.3], [Sx, 0.3], [Sx, -0.3]], 0.4, '#f4f7f2', 1, 2);
      V.box(Sx + 0.08, 1.65, 0, 0.18, 3.3, 2.4, '#fbfdfa');
      var shH = Math.min(3.3, m.shadow / 140 * 3.3);
      V.box(Sx - 0.02, shH / 2, 0, 0.05, shH, 2.1, '#4a5a50', 0.55);
      V.line([L + 0.8, 0.75, 0.24], [Sx, 0.75 + shH, 0.24], '#e6b94e', 1.4);
      V.line([L + 0.8, 0.75, -0.24], [Sx, 0.75 + shH, -0.24], '#e6b94e', 1.4);
      V.line([L + 0.8, 0.8, 0], [Sx, 0.8 + shH, 0], '#ffe9a3', 0.9);
      V.box(-1.2, 0.12, 1.7, 8.4, 0.2, 0.3, C.metal);
      V.label([-2.6, 0.5, 2.0], 'd₁ = ' + F(s.d1) + ' cm', '#a35b23', 11);
      V.label([1.6, 0.5, 2.0], 'd₂ = ' + F(s.d2) + ' cm', '#a35b23', 11);
      V.label([Sx, 3.6, 0], '影子 ' + FX(m.shadow) + ' cm', '#1d6f85', 12);
    } else if (u === 'time') {
      var T = m.T, ang = 0.42 * Math.cos(2 * PI * (s.clock || 0) / T);
      var len = 0.9 + s.L * 2.6, px = 2.2 * Math.sin(ang), py = 4.3 - len * Math.cos(ang);
      V.shadow([[-2.6, -1.6], [2.6, -1.6], [2.6, 1.6], [-2.6, 1.6]], 0.13);
      V.box(-2.1, 2.2, 0, 0.24, 4.4, 0.24, C.wood);
      V.box(2.1, 2.2, 0, 0.24, 4.4, 0.24, C.wood);
      V.box(0, 4.35, 0, 4.5, 0.24, 0.24, C.wood);
      V.box(0, 0.12, 0, 4.8, 0.24, 1.8, '#b98f5e');
      V.rod([0, 4.3, 0], [px, py, 0], 0.045, '#6f7a72', 1, 7);
      V.ball(px, py, 0, 0.42, C.brass, 1, 8, 12);
      V.box(2.9, 0.12, 1.2, 0.22, 4.0, 0.3, C.metal);
      for (i = 0; i <= 8; i++) V.line([2.78, 0.3 + i * 0.45, 1.36], [2.9 + (i % 2 ? 0.12 : 0.22), 0.3 + i * 0.45, 1.36], '#6b7a70', 1);
      V.cyl(3.9, 0.6, 0.4, 1.0, 0.35, C.metal, 1, 18);
      V.cyl(3.9, 0.8, 0.4, 0.84, 0.08, '#fbfdf9', 1, 18);
      var hand = 2 * PI * ((s.clock || 0) % T) / T;
      V.line([3.9, 0.88, 0.4], [3.9 + 0.66 * Math.sin(hand), 0.88, 0.4 + 0.66 * Math.cos(hand)], '#2f7d68', 2);
      V.ball(3.9, 0.88, 0.4, 0.09, '#2f7d68', 1, 6, 8);
      V.label([0, 5.0, 0], 'L = ' + FX(s.L) + ' m · T = ' + FX(T) + ' s', '#1d6f85', 12);
      V.label([3.9, 1.5, 0.4], F(m.perMin) + ' 次/分', '#a35b23', 11);
    } else if (u === 'earth') {
      var dep = Math.min(2.1, m.depth * 0.11), cut = s.step >= 2 ? clamp((s.step - 1) / 2, 0, 1) : 0;
      var d = dep * cut, w = 0.55 + d * 0.6;
      for (i = 0; i < 4; i++) {
        var y0 = 0.25 + i * 0.52, y1 = y0 + 0.52;
        var polyL = [[-3.6, -1.8], [-w, -1.8], [-w * 0.35, 0], [-w, 1.8], [-3.6, 1.8]];
        var polyR = [[w, -1.8], [3.6, -1.8], [3.6, 1.8], [w, 1.8], [w * 0.35, 0]];
        if (d > 0.02) {
          V.prismXZ(polyL, y0, y1, C.soil[i], 1);
          V.prismXZ(polyR, y0, y1, C.soil[i], 1);
        } else V.prismXZ([[-3.6, -1.8], [3.6, -1.8], [3.6, 1.8], [-3.6, 1.8]], y0, y1, C.soil[i], 1);
      }
      if (d > 0.02) V.prismXZ([[-w * 0.35, -0.5], [w * 0.35, -0.5], [w * 0.35, 0.5], [-w * 0.35, 0.5]], 0.25, 0.25 + d, '#7fb9cf', 0.8);
      for (i = 0; i < 9; i++) {
        var rx = -3.2 + i * 0.8, rz = -1.4 + (i % 3) * 1.2;
        V.line([rx, 4.9, rz], [rx - 0.18, 4.4, rz], '#7fb9cf', 1.5);
      }
      V.ball(-1.6, 5.2, 0, 0.7, '#eef4f2', 0.9, 5, 8);
      V.ball(0.2, 5.35, 0, 0.85, '#eef4f2', 0.9, 5, 8);
      V.cyl(4.4, 1.0, 0, 0.55, 2.0, C.glass, 0.35, 14);
      V.cyl(4.4, 0.4 + Math.min(1.5, m.depth * 0.07) / 2, 0, 0.47, Math.min(1.5, m.depth * 0.07), C.water, 0.85, 14);
      for (i = 0; i <= 4; i++) V.line([3.82, 0.3 + i * 0.4, 0.56], [3.98, 0.3 + i * 0.4, 0.56], '#5b6b60', 1.2);
      V.label([4.4, 2.4, 0], F(s.rain) + ' 级 · ' + F(s.years) + ' 年', '#1d6f85', 11);
      V.label([0, 2.9, 0], '侵蚀 ' + FX(m.depth) + ' mm', '#8a6a3a', 12);
    } else if (u === 'eco') {
      V.shadow([[-2.5, -1.8], [2.5, -1.8], [2.5, 1.8], [-2.5, 1.8]], 0.13);
      V.cyl(0, 1.6, 0, 2.35, 3.0, C.glass, 0.22, 20);
      V.cyl(0, 1.15, 0, 2.2, 2.1, C.water, 0.42, 20);
      V.cyl(0, 0.25, 0, 2.2, 0.3, '#d6c49a', 1, 20);
      V.cyl(0, 3.12, 0, 2.4, 0.14, C.metal, 1, 20);
      for (i = 0; i < Math.min(s.plants, 8); i++) {
        var wx = -1.8 + i * 0.52, wz = -0.6 + (i % 3) * 0.55;
        V.rod([wx, 0.4, wz], [wx + 0.12, 1.9 + (i % 2) * 0.3, wz], 0.055, C.green, 1, 6);
        V.ball(wx + 0.16, 1.6, wz, 0.19, '#5aa96d', 1, 5, 7);
        V.ball(wx - 0.08, 1.15, wz + 0.1, 0.16, '#5aa96d', 1, 5, 7);
      }
      for (i = 0; i < Math.min(s.fish, 8); i++) {
        var fx = -1.7 + (i % 4) * 0.95, fy = 1.1 + Math.floor(i / 4) * 0.7, fz = 0.6 + (i % 2) * 0.5;
        V.ball(fx, fy, fz, 0.26, '#e8a86a', 1, 5, 8);
        V.cone(fx - 0.34, fy, fz, 0.2, 0.28, '#d98b4c', 1, 6);
      }
      for (i = 0; i < Math.min(s.big, 4); i++) {
        var bx = -1.2 + i * 1.1, by = 0.85 + (i % 2) * 0.5;
        V.ball(bx, by, -0.7, 0.4, '#c88a8a', 1, 6, 9);
        V.cone(bx - 0.5, by, -0.7, 0.3, 0.36, '#b07070', 1, 6);
      }
      for (i = 0; i < 6; i++) {
        V.ball(-1.6 + i * 0.6, 1.2 + ((i * 7) % 10) * 0.12, 1.0, 0.09 + (i % 2) * 0.04, '#ffffff', 0.75, 5, 7);
      }
      V.box(3.7, 1.3, 0, 0.9, 2.4, 0.6, C.metal);
      V.box(3.7, 1.85, 0.32, 0.68, 0.6, 0.06, '#d7ecdc');
      V.label([3.7, 1.85, 0.4], F(m.oxy), '#174a38', 12);
      V.label([3.7, 1.3, 0.4], 'mg/L', '#5b6b60', 10);
      V.label([0, 3.7, 0], '稳定度 ' + F(m.stable) + ' %', m.stable > 70 ? '#2f7d68' : '#b0603c', 12);
    } else if (u === 'heat') {
      V.shadow([[-3.4, -1.8], [3.4, -1.8], [3.4, 1.8], [-3.4, 1.8]], 0.13);
      V.cyl(-2.1, 0.5, 0, 0.75, 0.9, C.metal, 1, 14);
      V.cyl(-2.1, 1.15, 0, 0.56, 0.5, '#e6cf86', 1, 14);
      V.cone(-2.1, 1.75, 0, 0.4, 0.85, s.mins > 0 ? '#e8943d' : '#9aa69c', 0.95, 12);
      V.cone(-2.1, 2.0, 0, 0.2, 0.5, s.mins > 0 ? '#ffe08a' : '#b8c2b8', 0.9, 10);
      V.box(-2.1, 2.9, 0, 2.6, 0.12, 0.12, C.metal);
      V.cyl(-0.4, 1.85, 0, 1.1, 1.7, C.glass, 0.28, 18);
      V.cyl(-0.4, 1.35, 0, 1.02, 1.0, C.water, 0.55, 18);
      V.box(2.5, 2.0, 0, 0.28, 3.4, 0.28, '#eef2ea');
      V.box(2.5, 0.75 + m.liquid / 2, 0, 0.16, m.liquid, 0.16, C.red);
      V.ball(2.5, 0.35, 0, 0.32, C.red, 1, 7, 10);
      for (i = 0; i <= 5; i++) V.line([2.34, 0.7 + i * 0.5, 0.18], [2.48, 0.7 + i * 0.5, 0.18], '#6b7a70', 1.1);
      for (i = 0; i < 5; i++) {
        V.ball(-1.0 + i * 0.4, 3.05 + (i % 2) * 0.35, 0.2, 0.12, '#ffffff', 0.45, 5, 7);
      }
      V.label([-0.4, 3.2, 0], FX(m.temp) + ' °C', '#b0503c', 13);
      V.label([2.5, 3.9, 0], '液柱 ' + FX(m.liquid) + ' cm', '#a35b23', 11);
    } else if (u === 'elec') {
      V.shadow([[-4.2, -2.4], [4.2, -2.4], [4.2, 2.4], [-4.2, 2.4]], 0.12);
      V.box(0, 0.12, 0, 9.0, 0.24, 5.0, '#e7eee6');
      var wire = s.sw ? '#d07a3c' : '#8b9a8e';
      V.cyl(-3.5, 0.8, 0, 0.42, 1.3, C.dark, 1, 12);
      V.cyl(-3.5, 1.5, 0, 0.2, 0.2, C.brass, 1, 10);
      V.box(-1.8, 0.55, 0, 1.3, 0.3, 0.5, C.metal);
      V.rod([-3.5, 1.6, 0], [-1.8, 0.7, 0], 0.07, wire, 1, 6);
      V.rod([-1.15, 0.7, 0], [1.1, 0.7, 0], 0.07, wire, 1, 6);
      V.box(1.1, 0.95, 0, 0.4, 0.8, 0.4, C.metal);
      V.ball(1.1, 1.65, 0, 0.55, s.sw && m.bright > 3 ? '#ffe49a' : '#e8eee6', 0.92, 8, 12);
      V.cyl(1.1, 0.5, 0, 0.34, 0.5, C.brass, 1, 10);
      V.box(3.0, 0.75, 0, 0.9, 1.1, 0.5, C.metal);
      V.cyl(3.0, 1.32, 0, 0.36, 0.08, '#f7fbf6', 1, 12);
      V.rod([1.1, 0.7, 0], [3.0, 0.7, 0], 0.07, wire, 1, 6);
      V.rod([3.0, 0.7, 0], [3.4, 0.7, 1.6], 0.07, wire, 1, 6);
      V.rod([3.4, 0.7, 1.6], [-3.5, 0.7, 1.6], 0.07, wire, 1, 6);
      V.rod([-3.5, 0.7, 1.6], [-3.5, 0.7, 0], 0.07, wire, 1, 6);
      if (s.sw) {
        V.line([3.0, 1.38, 0.1], [3.0 + 0.24 * Math.sin(m.I), 1.38, 0.1 + 0.24 * Math.cos(m.I)], '#2f7d68', 2);
        for (i = 0; i < 5; i++) V.line([0.4 + i * 0.36, 2.35, 0], [0.55 + i * 0.36, 2.7, 0], '#f0c85e', 1.5);
      }
      V.label([-3.5, 2.1, 0], F(s.volt) + ' V', '#a35b23', 12);
      V.label([3.0, 1.9, 0], FX(m.I) + ' A', '#1d6f85', 12);
      V.label([1.1, 2.5, 0], '亮度 ' + F(m.bright) + ' %', '#a35b23', 11);
    } else {
      V.shadow([[-3.6, -2.4], [3.6, -2.4], [3.6, 2.4], [-3.6, 2.4]], 0.12);
      V.prismXZ([[-3.2, -2.0], [3.2, -2.0], [3.2, 2.0], [-3.2, 2.0]], 0.2, 0.32, C.glass, 0.3);
      V.prismXZ([[-3.05, -1.85], [3.05, -1.85], [3.05, 1.85], [-3.05, 1.85]], 0.32, 2.5, C.water, 0.32);
      var yObj = m.stateTxt === '上浮' ? 2.35 : m.stateTxt === '悬浮' ? 1.4 : 0.72;
      V.box(-1.2, yObj, 0, 1.3, 1.0, 1.3, s.rho < 1 ? '#c9a06a' : '#7d8b92');
      V.ball(1.3, 1.5, 0, 0.55, '#c9c0a4', 0.95, 6, 9);
      V.box(3.9, 2.6, 0, 0.24, 4.6, 0.24, C.metal);
      V.cyl(3.9, 4.7, 0, 0.3, 0.3, C.metal, 1, 10);
      V.rod([3.9, 4.5, 0], [3.9, 3.2, 0], 0.05, '#6f7a72', 1, 6);
      V.label([-1.2, yObj + 0.85, 0], m.stateTxt, '#1d6f85', 12);
      V.label([3.9, 5.3, 0], 'G = ' + FX(m.G) + ' N', '#a35b23', 11);
      /* buoyancy is already the big HUD readout; keep the 3D stage uncluttered */
    }
    V.label([0, 5.7, 0], '3D 实验台 · 拖动旋转', '#7d8b80', 11);
  }
  function sciQuiz(s) {
    var u = s.unit, q = '', right, v;
    if (u === 'light') {
      var p = { d1: RI(3, 8) * 20, d2: RI(1, 4) * 20, ho: RI(2, 3) * 20 };
      v = p.ho * (1 + p.d2 / p.d1); right = Math.round(v * 100) / 100;
      q = '手电筒到木块 ' + p.d1 + ' cm，木块到白屏 ' + p.d2 + ' cm，木块高 ' + p.ho + ' cm，影子约多高（cm）？';
    } else if (u === 'time') {
      var L = RI(2, 12) / 10; v = 60 / (2 * PI * Math.sqrt(L / 9.8)); right = Math.round(v);
      q = '摆长约 ' + FX(L) + ' m 时，1 分钟大约摆动多少次？（T = 2π√(L/9.8)）';
    } else if (u === 'earth') {
      var r = RI(1, 5), y = RI(1, 5); v = Math.min(20, 0.8 * r * y); right = Math.round(v * 10) / 10;
      q = '雨量 ' + r + ' 级、经过 ' + y + ' 年，侵蚀深度大约多少 mm？';
    } else if (u === 'eco') {
      var P = RI(2, 7), Fh = RI(1, 6), B = RI(0, 3); v = 2 * P - (Fh + 1.5 * B); right = Math.round(v * 10) / 10;
      q = '生态瓶里水草 ' + P + ' 株、小鱼 ' + Fh + ' 条、大鱼 ' + B + ' 条，溶氧余量是多少 mg/L？';
    } else if (u === 'heat') {
      var pow = RI(1, 5), mins = RI(1, 8); v = 20 + pow * mins * 2.4; right = Math.round(v * 100) / 100;
      q = '从 20 °C 开始，用 ' + pow + ' 档加热 ' + mins + ' min（每档每分钟升温 2.4 °C），水温是多少？';
    } else if (u === 'elec') {
      var U = RI(1, 6) * 1.5, R = RI(1, 6); v = U / R; right = Math.round(v * 100) / 100;
      q = '电路闭合，电压 ' + F(U) + ' V、电阻 ' + R + ' Ω，电流 I = U/R 是多少 A？';
    } else {
      var rhoL = RI(10, 12) / 10, vol = RI(1, 5); v = rhoL * vol * 9.8 / 1000; right = Math.round(v * 100) / 100;
      q = '物体浸没在密度 ' + FX(rhoL) + ' g/cm³ 的液体中，体积 ' + vol + ' cm³，浮力约多少 N？';
    }
    var span = Math.max(1, Math.round(Math.abs(right) * 0.3));
    var cands = [right + span, right - span, right + 2 * span, right - 2 * span, right + 3 * span, right - 3 * span];
    var opts = [right], i;
    for (i = 0; i < cands.length && opts.length < 4; i++) {
      var c = cands[i];
      if (opts.every(function (o) { return Math.abs(o - c) > 0.01; })) opts.push(c);
    }
    opts.sort(function () { return Math.random() - 0.5; });
    return { q: q, right: right, opts: opts, unit: '' };
  }

  /* ================= 16 份课件 ================= */
  var L = {};
  function make(o) { L[o.id] = o; }

  make({
    id: 'lq-math-g5-polygon-area', subject: '数学', title: '五年级数学 · 多边形的面积｜3D 等积割补台',
    fig: 'FIG 1 · 图形与几何 / 五年级', corner: '3D 等积割补台', aria: '多边形面积三维割补演示台',
    hint: '拖动旋转 3D 纸片 · 调滑块看等积变换', chip: null, back: null,
    modes: MATH_MODES, state: { mode: 'para', b: 6, a: 3, h: 4, h1: 3, h2: 2, step: 3, t: 1, score: 0, asked: 0 },
    sliders: mathSliders, model: mathModel, scene: mathScene, quiz: mathQuiz
  });
  ['para', 'tri', 'trap', 'combo'].forEach(function (md) {
    var def = MATH_MODES.filter(function (x) { return x.id === md; })[0];
    var nm = { para: '平行四边形的面积', tri: '三角形的面积', trap: '梯形的面积', combo: '组合图形的面积' }[md];
    make({
      id: 'lq-g5-math-' + md, subject: '数学', title: '五年级数学 · ' + nm + '（3D）',
      fig: 'FIG 1 · 图形与几何 / ' + def.name, corner: def.name + ' · 3D 等积割补', aria: def.name + '面积三维推导',
      hint: '拖动旋转 3D 纸片 · 点击分步看割补', chip: '实验 · ' + def.name, back: '/courseware/lq-math-g5-polygon-area?local=1',
      modes: null, state: { mode: md, b: 6, a: 3, h: 4, h1: 3, h2: 2, step: 3, t: 1, score: 0, asked: 0 },
      sliders: mathSliders, model: mathModel, scene: mathScene, quiz: mathQuiz, steps: def.steps, tips: def.tips
    });
  });
  make({
    id: 'lq-g5-math-box', subject: '数学', title: '五年级数学 · 长方体与正方体（3D）',
    fig: 'FIG 3 · 图形与几何 / 体积', corner: '3D 单位方块', aria: '长方体体积三维演示',
    hint: '拖动旋转看单位方块 · 调长宽高', chip: '实验 · 长方体与正方体', back: '/courseware/lq-math-g5-polygon-area?local=1',
    modes: null, state: { a: 3, b: 2, c: 2, step: 3, t: 1, score: 0, asked: 0 },
    steps: ['看单位方块', '数一数每层', '堆叠 c 层', '读体积与表面积'],
    tips: ['1 cm³ 的小正方体是体积单位。', '每层有 a×b 个。', '一共有 c 层。', 'V = a×b×c，S = 2(ab+ac+bc)。'],
    sliders: function () { return [['a', '长 a (cm)', 1, 4, 1], ['b', '宽 b (cm)', 1, 4, 1], ['c', '高 c (cm)', 1, 4, 1]]; },
    model: boxModel, scene: boxScene, quiz: boxQuiz
  });
  make({
    id: 'lq-g5-math-factor', subject: '数学', title: '五年级数学 · 因数与倍数（3D）',
    fig: 'FIG 4 · 数与代数 / 因数', corner: '3D 方块阵列', aria: '因数与倍数三维阵列演示',
    hint: '拖动旋转看方块阵列 · 换数字找因数', chip: '实验 · 因数与倍数', back: '/courseware/lq-math-g5-polygon-area?local=1',
    modes: null, state: { n: 12, step: 3, t: 1, score: 0, asked: 0 },
    steps: ['数出 n 个方块', '排成矩形', '找因数对', '判断质数合数'],
    tips: ['先把 n 个小方块摆出来。', '试着排成整齐的矩形。', '行数 × 列数 = n，就是一对因数。', '只有两个因数的是质数。'],
    sliders: function () { return [['n', '数字 n', 6, 24, 1]]; },
    model: factorModel, scene: factorScene, quiz: factorQuiz
  });
  make({
    id: 'lq-g5-math-frac', subject: '数学', title: '五年级数学 · 分数的意义（3D）',
    fig: 'FIG 5 · 数与代数 / 分数', corner: '3D 分块蛋糕', aria: '分数意义三维分块演示',
    hint: '拖动旋转看分块 · 调分子分母', chip: '实验 · 分数的意义', back: '/courseware/lq-math-g5-polygon-area?local=1',
    modes: null, state: { n: 8, k: 3, step: 3, t: 1, score: 0, asked: 0 },
    steps: ['看一个整体', '平均分成 n 份', '取走 k 份', '读分数与百分数'],
    tips: ['先认清整个蛋糕是「1」。', '分母表示平均分成几份。', '分子表示取了几份。', 'k/n 也能写成小数和百分数。'],
    sliders: function (s) { return [['n', '平均分成 n 份', 2, 10, 1], ['k', '取走 k 份', 0, s.n, 1]]; },
    model: fracModel, scene: fracScene, quiz: fracQuiz
  });

  SCI_MODES.forEach(function (u) {
    var uid = { light: 'light', time: 'time', earth: 'earth', eco: 'eco', heat: 'heat', elec: 'elec', float: 'float' }[u.id];
    var extra = {
      heat: { power: 3, mins: 4 }, elec: { volt: 4.5, res: 3, sw: 1 }, float: { rho: 0.8, vol: 3, liquid: 1 }
    }[uid] || {};
    var st = {
      unit: uid, step: 3, d1: 100, d2: 40, ho: 50, L: 0.8, rain: 3, years: 3,
      plants: 4, fish: 3, big: 1, score: 0, asked: 0, clock: 0
    };
    for (var k in extra) st[k] = extra[k];
    var names = {
      light: '光与影', time: '计量时间（摆）', earth: '地球表面的变化', eco: '生物与环境（生态瓶）',
      heat: '热与温度', elec: '简单电路', float: '沉浮与浮力'
    };
    make({
      id: 'lq-g5-sci-' + uid, subject: '科学', title: '五年级科学 · ' + names[uid] + '（3D）',
      fig: 'FIG 2 · 五年级科学 / ' + names[uid], corner: names[uid] + ' · 3D 实验台', aria: names[uid] + '三维交互实验',
      hint: '拖动旋转 3D 实验台 · 调滑块读仪表', chip: '实验 · ' + names[uid], back: '/courseware/lq-science-g5-units?local=1',
      modes: null, state: st, steps: u.steps,
      tips: ['先认清器材和要测量的量。', '让过程开始，注意什么在变化。', '观察中间发生了什么。', '读一读仪表，想想它们为什么这样变。'],
      sliders: sciSliders, model: sciModel, scene: sciScene, quiz: sciQuiz
    });
  });

  global.G5_LESSONS = L;
})(window);
