(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var state = { n: 12, pair: [2, 6] }

  var el = {
    svg: $('#factorSvg'), blocks: $('#factorBlocks'), marks: $('#factorHeightMarks'),
    title: $('#factorTitle'), sub: $('#factorSub'), svgCount: $('#factorSvgCount'), corner: $('#factorCorner'),
    nRange: $('#factorNRange'), nOut: $('#factorNOut'), pairLabel: $('#factorPairLabel'),
    pairBtns: $('#factorPairBtns'), presetBtns: A.$$('.a-preset-row .a-btn'),
    metric: $('#a-metric-value'), metricState: $('#a-metric-state'), eq: $('#a-eq'),
    listOut: $('#factorListOut'), countOut: $('#factorCountOut'), typeOut: $('#factorTypeOut'), arrayOut: $('#factorArrayOut')
  }

  function factorsOf(n) {
    var out = []
    for (var i = 1; i <= n; i++) if (n % i === 0) out.push(i)
    return out
  }

  function pairsOf(n) {
    var out = []
    for (var i = 1; i <= n; i++) {
      if (n % i === 0 && i <= n / i) out.push([i, n / i])
    }
    return out
  }

  function defaultPair(n, pairs) {
    if (n === 12) return [2, 6]
    var best = pairs[0]
    var bestDiff = Infinity
    pairs.forEach(function (p) {
      var d = Math.abs(p[1] - p[0])
      if (d < bestDiff) { bestDiff = d; best = p }
    })
    return best
  }

  function typeOf(n, count) {
    if (n === 1) return '1 · 既不是质数也不是合数'
    if (count === 2) return '质数 · 只有 1 和 ' + n
    return '合数 · 因数超过两个'
  }

  function drawArray() {
    while (el.blocks.firstChild) el.blocks.removeChild(el.blocks.firstChild)
    while (el.marks.firstChild) el.marks.removeChild(el.marks.firstChild)
    var rows = state.pair[0], cols = state.pair[1]
    var maxW = 576, maxH = 276
    var gap = 7
    var size = Math.min((maxW - gap * (cols - 1)) / cols, (maxH - gap * (rows - 1)) / rows)
    size = Math.max(13, size)
    var gridW = cols * size + (cols - 1) * gap
    var gridH = rows * size + (rows - 1) * gap
    var left = 380 - gridW / 2
    var top = 168 + (262 - gridH) / 2

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        el.blocks.appendChild(A.svg('rect', {
          x: (left + c * (size + gap)).toFixed(1),
          y: (top + r * (size + gap)).toFixed(1),
          width: (size - 1).toFixed(1),
          height: (size - 1).toFixed(1),
          rx: Math.max(3, Math.min(9, size * 0.18)).toFixed(1),
          fill: (r + c) % 2 ? 'url(#factorAlt)' : 'url(#factorFill)',
          stroke: (r + c) % 2 ? '#2d7053' : '#24449f',
          'stroke-width': '1.35'
        }))
      }
    }

    el.marks.appendChild(A.svg('text', { x: (left + gridW / 2).toFixed(1), y: (top + gridH + 28).toFixed(1), 'text-anchor': 'middle', fill: '#315bd6' }, cols + ' 列 × ' + rows + ' 行 = ' + state.n))
    el.marks.appendChild(A.svg('text', { x: (left - 14).toFixed(1), y: (top + gridH / 2).toFixed(1), 'text-anchor': 'end', fill: '#18714c' }, rows + ' 行'))

    el.title.textContent = '把 ' + state.n + ' 个方块排成 ' + cols + ' × ' + rows + ' 的矩形'
    el.sub.textContent = '每一行 ' + cols + ' 个，一共 ' + rows + ' 行：' + cols + ' × ' + rows + ' = ' + state.n
  }

  function renderPairButtons(pairs) {
    el.pairBtns.innerHTML = ''
    pairs.forEach(function (p) {
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'a-btn green'
      btn.dataset.rows = String(p[0])
      btn.dataset.cols = String(p[1])
      btn.textContent = p[1] + ' × ' + p[0]
      var on = state.pair[0] === p[0] && state.pair[1] === p[1]
      btn.classList.toggle('active', on)
      btn.setAttribute('aria-pressed', on ? 'true' : 'false')
      btn.addEventListener('click', function () {
        state.pair = [Number(btn.dataset.rows), Number(btn.dataset.cols)]
        output()
      })
      el.pairBtns.appendChild(btn)
    })
  }

  function output() {
    var factors = factorsOf(state.n)
    var pairs = pairsOf(state.n)
    var valid = pairs.some(function (p) { return p[0] === state.pair[0] && p[1] === state.pair[1] })
    if (!valid) state.pair = defaultPair(state.n, pairs)
    var rows = state.pair[0], cols = state.pair[1]
    var type = typeOf(state.n, factors.length)
    renderPairButtons(pairs)
    drawArray()
    el.nOut.textContent = String(state.n)
    el.pairLabel.textContent = cols + ' × ' + rows
    el.metric.textContent = String(factors.length)
    el.metricState.textContent = state.n + ' 是' + (state.n === 1 ? '特殊数 1' : factors.length === 2 ? '质数' : '合数') + ' · 当前阵列 ' + cols + ' × ' + rows
    el.svgCount.textContent = factors.length + ' 个'
    el.corner.textContent = state.n + ' 的因数'
    el.eq.textContent = state.n + ' = ' + pairs.map(function (p) { return p[0] + ' × ' + p[1] }).join(' = ')
    el.listOut.textContent = factors.join(', ')
    el.countOut.textContent = factors.length + ' 个'
    el.typeOut.textContent = type
    el.arrayOut.textContent = cols + ' 列 × ' + rows + ' 行'
    el.presetBtns.forEach(function (b) { b.classList.toggle('active', Number(b.dataset.n) === state.n) })
  }

  function setN(n) {
    state.n = A.clamp(n, 1, 24)
    el.nRange.value = String(state.n)
    state.pair = defaultPair(state.n, pairsOf(state.n))
    output()
  }

  A.bindRange(el.nRange, function (v) { setN(v) })
  el.presetBtns.forEach(function (b) { b.addEventListener('click', function () { setN(Number(b.dataset.n)) }) })

  setN(12)
})()
