(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var S = 38
  var BLUE = '#315bd6'
  var BLUE_FILL = 'rgba(49,91,214,0.16)'
  var AMBER = '#b96812'
  var AMBER_FILL = 'rgba(184,104,18,0.18)'
  var GREEN = '#18714c'
  var state = { mode: 'para', step: 0 }

  var MODES = {
    para: {
      name: '平行四边形', tag: '等积割补', open: 'lq-g5-math-para.html',
      steps: ['① 看原图', '② 沿高剪开', '③ 平移三角片', '④ 拼成长方形'],
      captions: [
        '这是一个底 6 cm、高 4 cm 的平行四边形。先看清底和高，每小格代表 1 cm。',
        '沿着高把左边的直角三角形剪下来，虚线就是剪开的位置。',
        '把剪下的三角形向右平移 6 cm，补到右边的斜边上。',
        '两块正好拼成一个长 6 cm、宽 4 cm 的长方形，所以 S = b × h = 6 × 4 = 24 cm²。'
      ]
    },
    tri: {
      name: '三角形', tag: '倍拼法', open: 'lq-g5-math-tri.html',
      steps: ['① 看原图', '② 复制一个', '③ 旋转 180°', '④ 拼成平行四边形'],
      captions: [
        '三角形底 6 cm、高 4 cm。先看清底和高，再准备一张完全一样的三角形纸片。',
        '复制一个和原图完全全等的三角形，先和它叠在一起。',
        '把复制的三角形绕公共边中点旋转 180°，让两条斜边正好拼合。',
        '两个三角形拼成底 6 cm、高 4 cm 的平行四边形，所以 S = b × h ÷ 2 = 12 cm²。'
      ]
    },
    trap: {
      name: '梯形', tag: '倍拼法', open: 'lq-g5-math-trap.html',
      steps: ['① 看原图', '② 复制一个', '③ 旋转 180°', '④ 读面积'],
      captions: [
        '梯形上底 3 cm、下底 6 cm、高 4 cm。先认清三条关键线段。',
        '复制一个完全一样的梯形，叠在原图上。',
        '把复制的梯形旋转 180°，和原来的梯形拼在一起。',
        '拼成的平行四边形底是 (3+6)=9 cm，高 4 cm；一个梯形占一半，S = (a+b)×h÷2 = 18 cm²。'
      ]
    },
    combo: {
      name: '组合图形', tag: '分割法', open: 'lq-g5-math-combo.html',
      steps: ['① 看原图', '② 画分割线', '③ 分成两块', '④ 相加'],
      captions: [
        '这是一面房子形墙面：下面长方形宽 6 cm、高 3 cm，上面三角形高 2 cm。',
        '沿屋檐画一条水平分割线，把组合图形分成会计算的两块。',
        '分开后，长方形面积 6×3=18 cm²，三角形面积 6×2÷2=6 cm²。',
        '把两块面积相加：S = 18 + 6 = 24 cm²。'
      ]
    }
  }

  var el = {
    svg: $('#hubSvg'), tag: $('#hubPreviewTag'), caption: $('#hubCaption'),
    modeBtns: A.$$('#hubModeBtns .a-btn'), stepBtns: A.$$('#hubStepBtns .a-btn'),
    nextBtn: $('#hubNextBtn'), openBtn: $('#hubOpenBtn'), cards: A.$$('.hub-card[data-card]')
  }

  function add(tag, attrs, text) {
    var node = A.svg(tag, attrs, text)
    el.svg.appendChild(node)
    return node
  }

  function line(x1, y1, x2, y2, color, width, dash, opacity) {
    return add('line', {
      x1: x1, y1: y1, x2: x2, y2: y2, stroke: color || '#657069',
      'stroke-width': width || 1.4, 'stroke-dasharray': dash || null,
      'stroke-linecap': 'round', opacity: opacity === undefined ? 1 : opacity
    })
  }

  function poly(pts, fill, stroke, width, dash, opacity) {
    return add('polygon', {
      points: pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1) }).join(' '),
      fill: fill || 'none', stroke: stroke || 'none', 'stroke-width': width || 1,
      'stroke-dasharray': dash || null, 'stroke-linejoin': 'round',
      opacity: opacity === undefined ? 1 : opacity
    })
  }

  function path(d, fill, stroke, width, dash) {
    return add('path', { d: d, fill: fill || 'none', stroke: stroke || 'none', 'stroke-width': width || 1, 'stroke-dasharray': dash || null, 'stroke-linejoin': 'round' })
  }

  function label(x, y, text, opts) {
    var o = opts || {}
    return add('text', {
      x: x, y: y, 'text-anchor': o.anchor || 'middle',
      'font-family': '"Microsoft YaHei UI","Microsoft YaHei",sans-serif',
      'font-size': o.size || 13, 'font-weight': o.weight || 700,
      fill: o.fill || '#18211c', 'paint-order': 'stroke', stroke: '#fcfbf7',
      'stroke-width': 4, 'stroke-linejoin': 'round'
    }, text)
  }

  function dimH(x1, x2, y, text) {
    line(x1, y, x2, y, AMBER, 1.3, '5 4')
    line(x1, y - 5, x1, y + 5, AMBER, 1.4)
    line(x2, y - 5, x2, y + 5, AMBER, 1.4)
    label((x1 + x2) / 2, y + 15, text, { size: 11, fill: '#8a5a16' })
  }

  function dimV(x, y1, y2, text) {
    line(x, y1, x, y2, AMBER, 1.3, '5 4')
    line(x - 5, y1, x + 5, y1, AMBER, 1.4)
    line(x - 5, y2, x + 5, y2, AMBER, 1.4)
    label(x - 9, (y1 + y2) / 2 + 4, text, { size: 11, fill: '#8a5a16', anchor: 'end' })
  }

  function drawBg() {
    var defs = add('defs', {})
    var pat = A.svg('pattern', { id: 'hubGrid', width: S, height: S, patternUnits: 'userSpaceOnUse' })
    pat.appendChild(A.svg('path', { d: 'M ' + S + ' 0 H 0 V ' + S, fill: 'none', stroke: 'rgba(24,33,28,0.075)', 'stroke-width': 1 }))
    defs.appendChild(pat)
    add('rect', { x: 0, y: 0, width: 620, height: 380, fill: 'url(#hubGrid)' })
  }

  function drawPara(step) {
    var x0 = 140, y0 = 300, b = 6 * S, h = 4 * S, slant = 2 * S
    var BL = [x0, y0], BC = [x0 + slant, y0], BR = [x0 + b, y0], TL = [x0 + slant, y0 - h], TR = [x0 + b + slant, y0 - h]
    if (step === 0) poly([BL, BR, TR, TL], BLUE_FILL, BLUE, 2.6)
    else {
      poly([TL, TR, BR, BC], BLUE_FILL, BLUE, 2.6)
      var dx = step === 2 ? 198 : b
      var dy = step === 2 ? -36 : 0
      poly([[BL[0] + dx, BL[1] + dy], [BC[0] + dx, BC[1] + dy], [TL[0] + dx, TL[1] + dy]], AMBER_FILL, AMBER, 2.6)
      if (step === 1) line(TL[0], TL[1], BC[0], BC[1], AMBER, 2, '6 5')
      if (step === 2) {
        line(BL[0] + 8, BL[1] - 22, BL[0] + 188, BL[1] - 22, AMBER, 1.4, '4 4')
        label(250, 270, '平移 6 cm', { size: 11, fill: '#8a5a16' })
      }
      if (step === 3) {
        poly([BC, [x0 + b, y0], TR, TL], 'none', GREEN, 2.2, '7 5')
        label(330, 120, '拼成长方形：S = 6 × 4 = 24 cm²', { size: 16, fill: GREEN })
      }
    }
    if (step === 0) label(292, 122, '平行四边形 · 每格 1 cm', { size: 15, fill: BLUE })
    dimH(x0, x0 + b, 342, 'b = 6 cm')
    dimV(x0 - 26, y0 - h, y0, 'h = 4 cm')
  }

  function drawTri(step) {
    var A0 = [140, 300], B0 = [368, 300], C0 = [254, 148]
    var A1 = [482, 148], C1 = [254, 148], B1 = [368, 300]
    poly([A0, B0, C0], BLUE_FILL, BLUE, 2.6)
    if (step === 1) poly([A1, C1, B1], AMBER_FILL, AMBER, 2.2, '6 5')
    if (step === 2) {
      poly([A1, C1, B1], AMBER_FILL, AMBER, 2.6)
      label(400, 188, '旋转 180°', { size: 12, fill: '#8a5a16' })
      var mx = (B0[0] + C0[0]) / 2, my = (B0[1] + C0[1]) / 2
      add('circle', { cx: mx, cy: my, r: 5, fill: '#fcfbf7', stroke: AMBER, 'stroke-width': 1.8 })
    }
    if (step === 3) {
      poly([A1, C1, B1], AMBER_FILL, AMBER, 2.6)
      poly([A0, B0, A1, C0], 'none', GREEN, 2.2, '7 5')
      label(311, 104, '2 个三角形 = 1 个平行四边形，S = 24 ÷ 2 = 12 cm²', { size: 14, fill: GREEN })
    }
    if (step === 0) label(254, 112, '三角形 · 底 6 cm、高 4 cm', { size: 15, fill: BLUE })
    dimH(140, 368, 342, 'b = 6 cm')
    dimV(114, 148, 300, 'h = 4 cm')
  }

  function drawTrap(step) {
    var BL = [120, 300], BR = [348, 300], TR = [291, 148], TL = [177, 148]
    var P1 = [519, 148], P2 = [291, 148], P3 = [348, 300], P4 = [462, 300]
    poly([BL, BR, TR, TL], BLUE_FILL, BLUE, 2.6)
    if (step === 1) poly([P1, P2, P3, P4], AMBER_FILL, AMBER, 2.2, '6 5')
    if (step === 2) {
      poly([P1, P2, P3, P4], AMBER_FILL, AMBER, 2.6)
      label(430, 192, '旋转 180°', { size: 12, fill: '#8a5a16' })
      add('circle', { cx: 319.5, cy: 224, r: 5, fill: '#fcfbf7', stroke: AMBER, 'stroke-width': 1.8 })
    }
    if (step === 3) {
      poly([P1, P2, P3, P4], AMBER_FILL, AMBER, 2.6)
      poly([BL, P4, P1, TL], 'none', GREEN, 2.2, '7 5')
      label(320, 104, 'S = (a+b) × h ÷ 2 = (3+6) × 4 ÷ 2 = 18 cm²', { size: 14, fill: GREEN })
    }
    if (step === 0) label(280, 112, '梯形 · 上底 3 cm、下底 6 cm、高 4 cm', { size: 15, fill: BLUE })
    line(177, 130, 291, 130, AMBER, 1.3, '5 4')
    line(177, 125, 177, 135, AMBER, 1.4)
    line(291, 125, 291, 135, AMBER, 1.4)
    label(234, 122, 'a = 3 cm', { size: 11, fill: '#8a5a16' })
    dimH(120, 348, 342, 'b = 6 cm')
    dimV(98, 148, 300, 'h = 4 cm')
  }

  function drawCombo(step) {
    var x0 = 120, x1 = 348, yBase = 300, ySplit = 186, yApex = 110
    if (step === 0 || step === 1) {
      path('M ' + x0 + ' ' + yBase + ' L ' + x0 + ' ' + ySplit + ' L 234 ' + yApex + ' L ' + x1 + ' ' + ySplit + ' L ' + x1 + ' ' + yBase + ' Z', BLUE_FILL, BLUE, 2.6)
      label(234, 84, '组合图形：长方形 + 三角形', { size: 15, fill: BLUE })
      if (step === 1) {
        line(x0 - 8, ySplit, x1 + 12, ySplit, AMBER, 2.2, '7 5')
        label(360, 182, '分割线', { size: 12, fill: '#8a5a16', anchor: 'start' })
      }
    } else {
      add('rect', { x: x0, y: ySplit, width: x1 - x0, height: yBase - ySplit, fill: BLUE_FILL, stroke: BLUE, 'stroke-width': 2.6 })
      path('M ' + x0 + ' ' + (ySplit - 24) + ' L 234 ' + (yApex - 24) + ' L ' + x1 + ' ' + (ySplit - 24) + ' Z', AMBER_FILL, AMBER, 2.6)
      label(374, 250, '长方形：S₁ = 6 × 3 = 18 cm²', { size: 13, fill: BLUE, anchor: 'start' })
      label(374, 136, '三角形：S₂ = 6 × 2 ÷ 2 = 6 cm²', { size: 13, fill: '#8a5a16', anchor: 'start' })
      if (step === 3) label(234, 76, 'S = S₁ + S₂ = 18 + 6 = 24 cm²', { size: 16, fill: GREEN })
    }
    dimH(x0, x1, 342, 'b = 6 cm')
    label(94, 248, 'h₁ = 3 cm', { size: 11, fill: '#8a5a16', anchor: 'end' })
    label(94, 152, 'h₂ = 2 cm', { size: 11, fill: '#8a5a16', anchor: 'end' })
    line(100, 186, 100, 300, AMBER, 1.3, '5 4')
    line(100, 110, 100, 186, AMBER, 1.3, '5 4')
  }

  function draw() {
    el.svg.textContent = ''
    drawBg()
    if (state.mode === 'para') drawPara(state.step)
    else if (state.mode === 'tri') drawTri(state.step)
    else if (state.mode === 'trap') drawTrap(state.step)
    else drawCombo(state.step)
  }

  function render() {
    var def = MODES[state.mode]
    el.tag.textContent = def.name + ' · ' + def.tag
    el.caption.textContent = def.captions[state.step]
    el.openBtn.href = def.open
    el.modeBtns.forEach(function (btn) {
      var on = btn.dataset.mode === state.mode
      btn.classList.toggle('active', on)
      btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    })
    el.stepBtns.forEach(function (btn, i) {
      btn.textContent = def.steps[i]
      var on = i === state.step
      btn.classList.toggle('active', on)
      btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    })
    el.cards.forEach(function (card) {
      var on = card.dataset.card === state.mode
      card.classList.toggle('is-active', on)
      card.setAttribute('aria-current', on ? 'true' : 'false')
    })
    draw()
  }

  function selectMode(mode) {
    if (!MODES[mode]) return
    state.mode = mode
    state.step = 0
    render()
  }

  el.modeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { selectMode(btn.dataset.mode) })
  })
  el.stepBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.step = A.clamp(Number(btn.dataset.step), 0, 3)
      render()
    })
  })
  el.nextBtn.addEventListener('click', function () {
    state.step = (state.step + 1) % 4
    render()
  })
  el.cards.forEach(function (card) {
    card.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) return
      selectMode(card.dataset.card)
      var board = document.querySelector('.hub-board')
      if (board && board.scrollIntoView) board.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth', block: 'center' })
    })
  })

  render()
})()
