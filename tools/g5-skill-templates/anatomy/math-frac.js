(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var state = { n: 8, k: 3 }
  var cx = 260, cy = 258, r = 166

  var el = {
    whole: $('#fracWhole'), labels: $('#fracLabels'), bar: $('#fracBar'), barLabel: $('#fracBarLabel'),
    svgFraction: $('#fracSvgFraction'), svgPercent: $('#fracSvgPercent'), svgUnit: $('#fracSvgUnit'), corner: $('#fracCorner'),
    nRange: $('#fracNRange'), kRange: $('#fracKRange'), nOut: $('#fracNOut'), kOut: $('#fracKOut'),
    subBtn: $('#fracSubBtn'), addBtn: $('#fracAddBtn'), clearBtn: $('#fracClearBtn'), allBtn: $('#fracAllBtn'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq'),
    fracOut: $('#fracFracOut'), decOut: $('#fracDecOut'), pctOut: $('#fracPctOut'), unitOut: $('#fracUnitOut')
  }

  function polar(ang, rad) { return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad] }

  function slicePath(a0, a1) {
    var p0 = polar(a0, r), p1 = polar(a1, r)
    var large = a1 - a0 > Math.PI ? 1 : 0
    return 'M ' + cx + ' ' + cy + ' L ' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) +
      ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + ' Z'
  }

  function drawCake() {
    var n = state.n, k = state.k
    while (el.whole.firstChild) el.whole.removeChild(el.whole.firstChild)
    while (el.labels.firstChild) el.labels.removeChild(el.labels.firstChild)
    var gap = 0.028
    for (var i = 0; i < n; i++) {
      var a0 = -Math.PI / 2 + (i / n) * Math.PI * 2 + gap / 2
      var a1 = -Math.PI / 2 + ((i + 1) / n) * Math.PI * 2 - gap / 2
      var taken = i < k
      var mid = (a0 + a1) / 2
      var shift = taken ? 17 : 0
      var dx = Math.cos(mid) * shift
      var dy = Math.sin(mid) * shift
      var path = A.svg('path', {
        d: slicePath(a0, a1),
        fill: taken ? 'url(#fracCakeTaken)' : 'url(#fracCake)',
        stroke: taken ? '#274699' : '#97671f',
        'stroke-width': '1.8',
        'stroke-linejoin': 'round',
        transform: 'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ')',
        class: 'hit',
        role: 'button',
        tabindex: '0',
        'aria-label': '第 ' + (i + 1) + ' 份，' + (taken ? '已取走' : '留在整体中')
      })
      path.dataset.idx = String(i)
      path.addEventListener('click', function () { setK(Number(this.dataset.idx) + 1) })
      path.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setK(Number(this.dataset.idx) + 1) }
      })
      el.whole.appendChild(path)
      var lp = polar(mid, r * 0.66)
      el.labels.appendChild(A.svg('text', {
        x: (lp[0] + dx).toFixed(1), y: (lp[1] + dy + 4).toFixed(1), 'text-anchor': 'middle'
      }, String(i + 1)))
    }

    while (el.bar.firstChild) el.bar.removeChild(el.bar.firstChild)
    var bw = 192, bh = 34, gapPx = 3
    var segW = (bw - gapPx * (n - 1)) / n
    for (var j = 0; j < n; j++) {
      el.bar.appendChild(A.svg('rect', {
        x: (j * (segW + gapPx)).toFixed(2), y: 0, width: Math.max(3, segW).toFixed(2), height: bh, rx: '4',
        fill: j < k ? '#4269dc' : '#eee7d9', stroke: j < k ? '#24449f' : '#cfc6b4', 'stroke-width': '1'
      }))
    }
    el.barLabel.textContent = '条形模型：' + k + ' 份涂色 / ' + n + ' 份'
  }

  function output() {
    var n = state.n, k = state.k
    var dec = k / n
    var pct = dec * 100
    drawCake()
    el.nOut.textContent = n + ' 份'
    el.kOut.textContent = k + ' 份'
    el.nRange.value = String(n)
    el.kRange.max = String(n)
    el.kRange.value = String(k)
    el.kRange.style.setProperty('--p', (n ? (k / n) * 100 : 0).toFixed(1) + '%')
    var pctText = A.fmt(pct, 1) + '%'
    var decText = k === 0 ? '0' : A.fmt(dec, 3)
    if (decText === '1') decText = '1'
    var fracText = k + '/' + n
    el.metric.textContent = A.fmt(pct, 1)
    el.metricUnit.textContent = '%'
    el.metricState.textContent = fracText + ' = ' + decText + ' · 分数单位 1/' + n
    el.svgFraction.textContent = fracText
    el.svgPercent.textContent = pctText
    el.svgUnit.textContent = '1/' + n
    el.corner.textContent = '平均分成 ' + n + ' 份'
    el.eq.textContent = k + '/' + n + ' = ' + k + ' ÷ ' + n + ' = ' + decText + ' = ' + pctText
    el.fracOut.textContent = fracText
    el.decOut.textContent = decText
    el.pctOut.textContent = pctText
    el.unitOut.textContent = '1/' + n
    el.subBtn.disabled = k <= 0
    el.addBtn.disabled = k >= n
  }

  function setK(k) { state.k = A.clamp(k, 0, state.n); output() }
  function setN(n) {
    state.n = A.clamp(n, 2, 10)
    if (state.k > state.n) state.k = state.n
    output()
  }

  A.bindRange(el.nRange, function (v) { setN(v) })
  A.bindRange(el.kRange, function (v) { setK(v) })
  el.subBtn.addEventListener('click', function () { setK(state.k - 1) })
  el.addBtn.addEventListener('click', function () { setK(state.k + 1) })
  el.clearBtn.addEventListener('click', function () { setK(0) })
  el.allBtn.addEventListener('click', function () { setK(state.n) })

  output()
})()
