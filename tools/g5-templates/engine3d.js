/* Lightweight self-contained 3D renderer for the Grade-5 lessons.
 * Flat-shaded polygons on a 2D canvas: perspective projection, per-face
 * Lambert shading, painter's-algorithm depth sort, drag-to-orbit.
 * No WebGL, no libraries, no network. Inlined into every lesson. */
(function (global) {
  'use strict';
  var PI = Math.PI;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function col(c) {
    if (c && c.length === 3 && typeof c[0] === 'number') return c;
    var s = String(c == null ? '#889a90' : c).replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var n = parseInt(s, 16);
    if (!isFinite(n)) return [136, 154, 144];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(c, k, a) {
    return 'rgba(' + clamp(Math.round(c[0] * k), 0, 255) + ',' +
      clamp(Math.round(c[1] * k), 0, 255) + ',' +
      clamp(Math.round(c[2] * k), 0, 255) + ',' + (a == null ? 1 : a) + ')';
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function unit(a) {
    var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function poly3(p, at) {
    var out = [], i;
    for (i = 0; i < p.length; i++) out.push([p[i][0], at, p[i][1]]);
    return out;
  }

  /* ---------- scene builder: lessons describe solids, the engine draws them ---------- */
  function Builder() { this.items = []; }
  Builder.prototype.add = function (kind, layer, pts, c, o, extra) {
    var it = { k: kind, L: layer, p: pts, c: col(c), o: o == null ? 1 : o };
    if (extra) for (var k in extra) it[k] = extra[k];
    this.items.push(it);
    return this;
  };
  Builder.prototype.face = function (pts, c, o, edge, layer) {
    var base = layer == null ? 2 : layer;
    var t = (o != null && o < 0.92) ? base + 0.6 : base;
    return this.add('f', base, pts, c, o, { e: edge !== false, t: t });
  };
  Builder.prototype.line = function (a, b, c, w, layer) {
    return this.add('l', layer == null ? 3 : layer, [a, b], c, 1, { w: w || 1.6 });
  };
  Builder.prototype.label = function (p, text, c, size) {
    return this.add('t', 4, [p], c || '#2b4034', 1, { s: String(text), z: size || 12 });
  };
  Builder.prototype.shadow = function (poly, alpha) {
    return this.add('f', 1, poly3(poly, 0.035), '#31443a', alpha == null ? 0.16 : alpha, { e: false, t: 1 });
  };
  Builder.prototype.plate = function (poly, y, c, o, layer) {
    return this.face(poly3(poly, y), c, o, false, layer == null ? 0 : layer);
  };
  Builder.prototype.box = function (x, y, z, w, h, d, c, o) {
    var X = w / 2, Y = h / 2, Z = d / 2;
    var v = [[x - X, y - Y, z - Z], [x + X, y - Y, z - Z], [x + X, y - Y, z + Z], [x - X, y - Y, z + Z],
             [x - X, y + Y, z - Z], [x + X, y + Y, z - Z], [x + X, y + Y, z + Z], [x - X, y + Y, z + Z]];
    this.face([v[4], v[5], v[6], v[7]], c, o);
    this.face([v[0], v[1], v[2], v[3]], c, o);
    this.face([v[3], v[2], v[6], v[7]], c, o);
    this.face([v[0], v[4], v[5], v[1]], c, o);
    this.face([v[0], v[3], v[7], v[4]], c, o);
    this.face([v[1], v[5], v[6], v[2]], c, o);
    return this;
  };
  /* polygon in the x/y plane, extruded along z (upright paper shapes) */
  Builder.prototype.prismXY = function (poly, z0, z1, c, o) {
    var front = [], back = [], i, j;
    for (i = 0; i < poly.length; i++) {
      front.push([poly[i][0], poly[i][1], z1]);
      back.push([poly[i][0], poly[i][1], z0]);
    }
    this.face(front, c, o);
    this.face(back.slice().reverse(), c, o);
    for (i = 0; i < poly.length; i++) {
      j = (i + 1) % poly.length;
      this.face([back[i], back[j], front[j], front[i]], c, o);
    }
    return this;
  };
  /* polygon in the x/z plane, extruded along y (strata, blocks, tanks) */
  Builder.prototype.prismXZ = function (poly, y0, y1, c, o) {
    var top = [], bot = [], i, j;
    for (i = 0; i < poly.length; i++) {
      top.push([poly[i][0], y1, poly[i][1]]);
      bot.push([poly[i][0], y0, poly[i][1]]);
    }
    this.face(top, c, o);
    this.face(bot.slice().reverse(), c, o);
    for (i = 0; i < poly.length; i++) {
      j = (i + 1) % poly.length;
      this.face([bot[i], bot[j], top[j], top[i]], c, o);
    }
    return this;
  };
  Builder.prototype.cyl = function (x, y, z, r, h, c, o, seg) {
    seg = seg || 12;
    var lo = [], hi = [], i, a;
    for (i = 0; i < seg; i++) {
      a = 2 * PI * i / seg;
      lo.push([x + r * Math.cos(a), y - h / 2, z + r * Math.sin(a)]);
      hi.push([x + r * Math.cos(a), y + h / 2, z + r * Math.sin(a)]);
    }
    this.face(hi, c, o);
    this.face(lo.slice().reverse(), c, o);
    for (i = 0; i < seg; i++) {
      var j = (i + 1) % seg;
      this.face([lo[i], lo[j], hi[j], hi[i]], c, o);
    }
    return this;
  };
  Builder.prototype.cone = function (x, y, z, r, h, c, o, seg) {
    seg = seg || 12;
    var lo = [], i, a;
    for (i = 0; i < seg; i++) {
      a = 2 * PI * i / seg;
      lo.push([x + r * Math.cos(a), y - h / 2, z + r * Math.sin(a)]);
    }
    var apex = [x, y + h / 2, z];
    this.face(lo.slice().reverse(), c, o);
    for (i = 0; i < seg; i++) this.face([lo[i], lo[(i + 1) % seg], apex], c, o);
    return this;
  };
  Builder.prototype.ball = function (x, y, z, r, c, o, lat, lon) {
    lat = lat || 7; lon = lon || 11;
    var v = [], i, j, th, ph;
    for (i = 0; i <= lat; i++) {
      th = PI * i / lat; v[i] = [];
      for (j = 0; j < lon; j++) {
        ph = 2 * PI * j / lon;
        v[i][j] = [x + r * Math.sin(th) * Math.cos(ph), y + r * Math.cos(th), z + r * Math.sin(th) * Math.sin(ph)];
      }
    }
    for (i = 0; i < lat; i++) for (j = 0; j < lon; j++) {
      var k = (j + 1) % lon;
      this.face([v[i][j], v[i][k], v[i + 1][k], v[i + 1][j]], c, o);
    }
    return this;
  };
  /* rod between two 3D points (string, wire, plant stem) */
  Builder.prototype.rod = function (a, b, r, c, o, seg) {
    seg = seg || 7;
    var ax = unit(sub(b, a));
    var ref = Math.abs(dot(ax, [0, 1, 0])) > 0.94 ? [1, 0, 0] : [0, 1, 0];
    var u = unit(cross(ax, ref)), v = unit(cross(ax, u));
    var A = [], B = [], i, ang;
    for (i = 0; i < seg; i++) {
      ang = 2 * PI * i / seg;
      var off = [r * (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)),
                 r * (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)),
                 r * (u[2] * Math.cos(ang) + v[2] * Math.sin(ang))];
      A.push([a[0] + off[0], a[1] + off[1], a[2] + off[2]]);
      B.push([b[0] + off[0], b[1] + off[1], b[2] + off[2]]);
    }
    this.face(A.slice().reverse(), c, o);
    this.face(B, c, o);
    for (i = 0; i < seg; i++) {
      var j = (i + 1) % seg;
      this.face([A[i], A[j], B[j], B[i]], c, o);
    }
    return this;
  };
  /* standard lab floor: a slab, a grid and a soft shadow catcher */
  Builder.prototype.floor = function (w, d, c) {
    var x = w / 2, z = d / 2, i;
    this.plate([[-x, -z], [x, -z], [x, z], [-x, z]], 0, c || '#e7e0cf', 1, 0);
    for (i = -x; i <= x + 0.001; i += 1) this.line([i, 0.012, -z], [i, 0.012, z], '#c9bfa7', 0.6);
    for (i = -z; i <= z + 0.001; i += 1) this.line([-x, 0.012, i], [x, 0.012, i], '#c9bfa7', 0.6);
    return this;
  };

  /* ---------- shared mechanical layer ----------
   * Craft borrowed from anatomy / machine-skill / factory-skill: a cut-away
   * plinth with a coloured section face, feet and corner screws, a ticked
   * rail with a carriage that follows the active step, and a 16:24:12 gear
   * train whose angular velocity comes from the lesson's live readout.
   * It is appended by the renderer, so no lesson scene has to change. */
  function rigBox(b, x, y, z, w, h, d, c, layer) {
    var X = w / 2, Y = h / 2, Z = d / 2;
    var v = [[x - X, y - Y, z - Z], [x + X, y - Y, z - Z], [x + X, y - Y, z + Z], [x - X, y - Y, z + Z],
             [x - X, y + Y, z - Z], [x + X, y + Y, z - Z], [x + X, y + Y, z + Z], [x - X, y + Y, z + Z]];
    b.face([v[4], v[5], v[6], v[7]], c, 1, true, layer);
    b.face([v[3], v[2], v[6], v[7]], c, 1, true, layer);
    b.face([v[1], v[5], v[6], v[2]], c, 1, true, layer);
    b.face([v[0], v[3], v[7], v[4]], c, 1, true, layer);
    b.face([v[0], v[4], v[5], v[1]], c, 1, true, layer);
  }
  /* closed toothed wheel in the x/y plane, extruded along z */
  function rigGear(b, cx, cy, z, r, teeth, thick, c, ang, layer) {
    var N = teeth * 2, pts = [], front = [], back = [], i, j, a, rr;
    for (i = 0; i < N; i++) {
      a = ang + i * PI / teeth;
      rr = (i % 2 === 0) ? r : r * 0.86;
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
    for (i = 0; i < N; i++) {
      front.push([pts[i][0], pts[i][1], z + thick / 2]);
      back.push([pts[i][0], pts[i][1], z - thick / 2]);
    }
    b.face(front, c, 1, true, layer);
    b.face(back.slice().reverse(), c, 1, true, layer);
    for (i = 0; i < N; i++) {
      j = (i + 1) % N;
      b.face([back[i], back[j], front[j], front[i]], c, 1, true, layer);
    }
    for (i = 0; i < N; i += 4) {
      b.line([cx, cy, z + thick / 2 + 0.012], [pts[i][0], pts[i][1], z + thick / 2 + 0.012],
        '#6d7d72', 0.8, layer);
    }
  }
  function rigOmega(v) {
    var meta = v.meta || {};
    var n = Number(String(meta.value == null ? 0 : meta.value).replace(/[^\d.\-]/g, ''));
    if (!isFinite(n)) n = 0;
    return clamp(0.35 + Math.abs(n) * 0.018, 0.35, 2.1);
  }
  /* A Builder view that lifts the instrument rack above and behind the
   * experiment, so its parts never sit on top of the lesson's apparatus. */
  function translated(b, dx, dy, dz) {
    function pt(p) { return [p[0] + dx, p[1] + dy, p[2] + dz]; }
    return {
      face: function (pts, c, o, e, layer) {
        return b.face(pts.map(pt), c, o, e, layer);
      },
      line: function (a, z, c, w, layer) {
        return b.line(pt(a), pt(z), c, w, layer);
      },
      label: function (p, t, c, size) { return b.label(pt(p), t, c, size); },
      plate: function (poly, y, c, o, layer) { return b.plate(poly, y + dy, c, o, layer); },
      rod: function (a, z, r, c, o, seg) { return b.rod(pt(a), pt(z), r, c, o, seg); },
      cyl: function (x, y, z, r, h, c, o, seg) { return b.cyl(x + dx, y + dy, z + dz, r, h, c, o, seg); }
    };
  }
  function rigItems(b, v) {
    var meta = v.meta || {};
    var step = clamp(Math.round(meta.step || 0), 0, 3);
    var omega = rigOmega(v);
    var t = v.clock || 0;
    var L0 = 1, L2 = 2, i, hx, sx;

    /* cut-away plinth: one shallow front section face with a hatch, plus
     * four brass corner screws. Nothing reaches the right canvas edge. */
    b.face([[-7.8, -0.42, 5.45], [7.8, -0.42, 5.45], [7.8, -0.075, 5.45], [-7.8, -0.075, 5.45]],
      '#c69a63', 1, false, L0);
    for (hx = -7.6; hx <= 7.6; hx += 0.55) {
      b.line([hx, -0.40, 5.46], [hx + 0.2, -0.10, 5.46], '#efd6a8', 0.7, L0);
    }
    for (i = 0; i < 4; i++) {
      sx = i < 2 ? -7.0 : 7.0;
      var sz = i % 2 ? 4.4 : -4.4;
      b.face([[sx - 0.09, 0.045, sz], [sx, 0.045, sz + 0.09],
              [sx + 0.09, 0.045, sz], [sx, 0.045, sz - 0.09]], '#c8a766', 1, false, L0);
    }

    /* All rack parts are lifted 1.5 up and set 1.0 back, forming a compact
     * wall-mounted instrument above and behind the lesson's apparatus. */
    var R = translated(b, -0.7, 1.9, -1.0);
    rigBox(R, -6.5, 0.2, -1.55, 0.12, 0.4, 0.12, '#6f7d73', L0);
    rigBox(R, -6.5, 0.62, -1.55, 2.2, 0.42, 0.1, '#f3ecd6', L0);
    for (i = 0; i < 3; i++) {
      R.line([-7.45, 0.52 + i * 0.09, -1.49], [-5.55 - i * 0.35, 0.52 + i * 0.09, -1.49],
        '#b6a781', 0.8, L0);
    }
    /* the engraved plate keeps its three rule lines but carries no floating
     * text: all live numbers live in the DOM process line and HUD instead. */
    /* ticked rail, end stops, bushings and a carriage driven by the step */
    R.rod([-7.0, 0.22, -3.95], [-2.6, 0.22, -3.95], 0.07, '#9aa9a0', 1, 6);
    R.rod([-7.0, 0.22, -3.62], [-2.6, 0.22, -3.62], 0.07, '#9aa9a0', 1, 6);
    rigBox(R, -7.0, 0.3, -3.78, 0.22, 0.4, 0.62, '#6f7d73', L0);
    rigBox(R, -2.6, 0.3, -3.78, 0.22, 0.4, 0.62, '#6f7d73', L0);
    for (i = 0; i <= 8; i++) {
      hx = -6.5 + i * 0.5;
      R.line([hx, 0.235, -3.95], [hx, 0.235, i % 5 === 0 ? -3.44 : -3.62],
        '#6f7d73', i % 5 === 0 ? 1.2 : 0.7, L0);
    }
    var cx = -6.4 + step * 1.15;
    rigBox(R, cx, 0.42, -3.78, 0.8, 0.3, 0.62, '#c9a678', L2);
    R.cyl(cx, 0.63, -3.78, 0.14, 0.12, '#d7ad52', 1, 8);
    R.face([[cx - 0.3, 0.575, -3.46], [cx - 0.22, 0.575, -3.46],
            [cx - 0.22, 0.575, -3.4], [cx - 0.3, 0.575, -3.4]], '#4c5b50', 1, false, L2);
    R.face([[cx + 0.22, 0.575, -3.46], [cx + 0.3, 0.575, -3.46],
            [cx + 0.3, 0.575, -3.4], [cx + 0.22, 0.575, -3.4]], '#4c5b50', 1, false, L2);

    /* gear train: 16 -> 24 -> 12, each driven at the inverse tooth ratio */
    rigBox(R, -5.35, 0.16, -2.6, 3.6, 0.28, 1.4, '#c9a678', L0);
    var G = [[-6.60, 0.50, 16], [-5.35, 0.75, 24], [-4.225, 0.375, 12]];
    var w = [t * omega, -t * omega * 16 / 24 + 0.13, t * omega * 16 / 12 + 0.26];
    var gc = ['#b9c5bd', '#d7ad52', '#9fb8c4'];
    for (i = 0; i < G.length; i++) {
      rigBox(R, G[i][0], 0.72, -2.6, 0.12, 0.85, 0.12, '#5b6b60', L0);
      rigGear(R, G[i][0], 1.15, -2.6, G[i][1], G[i][2], 0.18, gc[i], w[i], L2);
    }
    /* two posts carry the rack down to the bench */
    rigBox(b, -7.6, 1.03, -3.6, 0.14, 2.06, 0.14, '#6f7d73', L0);
    rigBox(b, -4.5, 1.03, -3.6, 0.14, 2.06, 0.14, '#6f7d73', L0);
  }

  /* ---------- view / camera ---------- */
  function mount(canvas, opts) {
    var ctx = null;
    try { ctx = canvas.getContext ? canvas.getContext('2d') : null; } catch (e) { ctx = null; }
    var W = 960, H = 440;
    var v = {
      canvas: canvas, ctx: ctx, W: W, H: H,
      opt: { yaw: -0.62, pitch: 0.40, dist: 17, focal: 860, cx: 470, cy: 268,
             lift: 2.5, spin: false, rig: true },
      build: null, dirty: true, faces: 0, raf: 0,
      mode: 'assembled', clock: 0, meta: null, animN: 0
    };
    if (opts) for (var k in opts) v.opt[k] = opts[k];

    try {
      var dpr = clamp(global.devicePixelRatio || 1, 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr;
      if (ctx && ctx.setTransform) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } catch (e) { /* DOM shim in the probe has no canvas metrics */ }

    v.scene = function (fn) { v.build = fn; v.dirty = true; };

    v.redraw = function () {
      if (!ctx || !v.build) return;
      var o = v.opt, b = new Builder();
      try { v.build(b); } catch (e) { return; }
      var sceneCount = b.items.length;
      if (o.rig !== false) rigItems(b, v);
      v.faces = b.items.length;
      var cp = Math.cos(o.pitch), sp = Math.sin(o.pitch);
      var ca = Math.cos(o.yaw), sa = Math.sin(o.yaw);
      function tf(p) {
        var x = p[0], y = p[1] - o.lift, z = p[2];
        var y1 = y * cp - z * sp, z1 = y * sp + z * cp;
        var x2 = x * ca + z1 * sa, z2 = -x * sa + z1 * ca;
        var dep = Math.max(0.8, o.dist - z2), s = o.focal / dep;
        return { x: o.cx + x2 * s, y: o.cy - y1 * s, dep: dep, v: [x2, y1, z2], s: s };
      }
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fbfdf9'); g.addColorStop(0.62, '#f0f5ee'); g.addColorStop(1, '#e2ebe1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      var light = unit([-0.42, 0.78, 0.52]);
      var draw = [], n, it, i, pp, sum, p, opa, edge, ctr, dd;
      for (n = 0; n < b.items.length; n++) {
        it = b.items[n];
        p = it.p; opa = it.o; edge = it.e;
        if (n < sceneCount && v.mode !== 'assembled') {
          ctr = [0, 0, 0];
          for (i = 0; i < p.length; i++) {
            ctr[0] += p[i][0]; ctr[1] += p[i][1]; ctr[2] += p[i][2];
          }
          for (i = 0; i < 3; i++) ctr[i] /= p.length;
          if (v.mode === 'explode') {
            var off = [ctr[0] * 0.24, (ctr[1] - 0.9) * 0.16, ctr[2] * 0.24], np = [];
            for (i = 0; i < p.length; i++) {
              np.push([p[i][0] + off[0], p[i][1] + off[1], p[i][2] + off[2]]);
            }
            p = np;
          } else if (v.mode === 'xray' && it.k === 'f') {
            dd = Math.sqrt(ctr[0] * ctr[0] + (ctr[1] - 1.2) * (ctr[1] - 1.2) + ctr[2] * ctr[2]);
            if (dd > 2.0) { opa = Math.min(opa, 0.26); edge = true; }
          }
        }
        pp = []; sum = 0;
        for (i = 0; i < p.length; i++) { var q = tf(p[i]); pp.push(q); sum += q.dep; }
        draw.push({ it: it, pp: pp, dep: sum / pp.length, order: (it.t || it.L), opa: opa, edge: edge });
      }
      draw.sort(function (a, c) {
        var diff = a.order - c.order;
        return diff !== 0 ? diff : c.dep - a.dep;
      });
      for (n = 0; n < draw.length; n++) {
        var d = draw[n];
        it = d.it; pp = d.pp;
        if (it.k === 'f') {
          var shade = 0.66;
          if (pp.length >= 3) {
            var nor = unit(cross(sub(pp[1].v, pp[0].v), sub(pp[2].v, pp[0].v)));
            shade = 0.58 + 0.44 * Math.abs(dot(nor, light));
            if (nor[1] > 0.62) shade *= 1.06;
          }
          ctx.beginPath();
          ctx.moveTo(pp[0].x, pp[0].y);
          for (i = 1; i < pp.length; i++) ctx.lineTo(pp[i].x, pp[i].y);
          ctx.closePath();
          ctx.fillStyle = rgba(it.c, shade, d.opa); ctx.fill();
          if (d.edge && (d.opa > 0.9 || v.mode === 'xray')) {
            ctx.strokeStyle = rgba(it.c, shade * 0.62, 0.55); ctx.lineWidth = 0.7; ctx.stroke();
          }
        } else if (it.k === 'l') {
          ctx.beginPath(); ctx.moveTo(pp[0].x, pp[0].y); ctx.lineTo(pp[1].x, pp[1].y);
          ctx.strokeStyle = rgba(it.c, 1, 0.85); ctx.lineWidth = it.w; ctx.stroke();
        } else if (it.k === 't') {
          var q0 = pp[0];
          ctx.font = '600 ' + it.z + 'px ui-monospace,Consolas,monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.92)';
          ctx.strokeText(it.s, q0.x, q0.y);
          ctx.fillStyle = rgba(it.c, 1, 1); ctx.fillText(it.s, q0.x, q0.y);
        }
      }
      v.dirty = false;
    };

    v.loop = function () {
      if (v.opt.spin) { v.opt.yaw += 0.0032; v.dirty = true; }
      if (v.opt.rig !== false && v.meta) {
        v.animN++;
        if (v.animN % 3 === 0) v.dirty = true; /* gears / belt run at about 20 fps */
      }
      if (v.dirty) v.redraw();
      try { v.raf = global.requestAnimationFrame(v.loop); } catch (e) { /* probe shim */ }
    };
    v.reset = function () {
      v.opt.yaw = -0.62; v.opt.pitch = 0.40; v.opt.dist = 17; v.dirty = true;
    };
    v.spin = function (on) { v.opt.spin = !!on; v.dirty = true; };

    var drag = null;
    try {
      canvas.addEventListener('pointerdown', function (e) {
        drag = { x: e.clientX, y: e.clientY };
        v.opt.spin = false;
      });
      canvas.addEventListener('pointermove', function (e) {
        if (!drag) return;
        v.opt.yaw += (e.clientX - drag.x) * 0.009;
        v.opt.pitch = clamp(v.opt.pitch - (e.clientY - drag.y) * 0.007, -0.15, 1.15);
        drag = { x: e.clientX, y: e.clientY }; v.dirty = true;
      });
      canvas.addEventListener('pointerup', function () { drag = null; });
      canvas.addEventListener('pointerleave', function () { drag = null; });
      canvas.addEventListener('wheel', function (e) {
        v.opt.dist = clamp(v.opt.dist + (e.deltaY > 0 ? 1 : -1), 10, 34);
        v.dirty = true;
        if (e.preventDefault) e.preventDefault();
      }, { passive: false });
      canvas.addEventListener('dblclick', v.reset);
    } catch (e) { /* non-interactive environments */ }
    return v;
  }

  global.G5V = { mount: mount, Builder: Builder, rig: rigItems, omega: rigOmega };
})(window);
