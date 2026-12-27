(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var scale = 34
  var x0 = 128, y0 = 390
  var state = { a: 3, b: 6, h: 4, step: 0, progress: 0 }
  var cancel = null

  var el = {
    main: $('#trapMain'), copy: $('#trapCopy'), guide: $('#trapGuide'), guidePoly: $('#trapGuidePoly'), guideText: $('#trapGuideText'),
    pivot: $('#trapPivot'), pivotDot: $('#trapPivotDot'), pivotText: $('#trapPivotText'),
    baseDim: $('#trapBaseDim'), baseText: $('#trapBaseText'), topDim: $('#trapTopDim'), topText: $('#trapTopText'),
    heightDim: $('#trapHeightDim'), heightText: $('#trapHeightText'), svgArea: $('#trapSvgArea'), corner: $('#trapCorner'),
    aRange: $('#trapARange'), bRange: $('#trapBRange'), hRange: $('#trapHRange'), aOut: $('#trapAOut'), bOut: $('#trapBOut'), hOut: $('#trapHOut'),
    metric: $('#a-metric-value'), metricState: $('#a-metric-state'), eq: $('#a-eq'), paraOut: $('#trapParaOut'), relationOut: $('#trapRelationOut'),
    stepBtns: A.$$('#trapStepBtns .a-btn')
  }

  function points(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1) }).join(' ') }
  function rotate(p, c, deg) {
    var ang = deg * Math.PI / 180, dx = p[0] - c[0], dy = p[1] - c[1]
    return [c[0] + dx * Math.cos(ang) - dy * Math.sin(ang), c[1] + dx * Math.sin(ang) + dy * Math.cos(ang)]
  }

  function geometry() {
    var a = state.a, b = state.b, h = state.h
    var d = (b - a) / 2
    var yTop = y0 - h * scale
    var BL = [x0, y0], BR = [x0 + b * scale, y0]
    var TL = [x0 + d * scale, yTop], TR = [x0 + (d + a) * scale, yTop]
    var pOut = [x0 + (b + a) * scale, y0]
    var qOut = [x0 + (d + a + b) * scale, yTop]
    el.main.setAttribute('points', points([BL, BR, TR, TL]))
    el.guidePoly.setAttribute('points', points([BL, pOut, qOut, TL]))
    el.guideText.setAttribute('x', ((BL[0] + pOut[0]) / 2).toFixed(1))
    el.guideText.setAttribute('y', (yTop - 20).toFixed(1))
    var m = [(BR[0] + TR[0]) / 2, (BR[1] + TR[1]) / 2]
    el.pivotDot.setAttribute('cx', m[0].toFixed(1)); el.pivotDot.setAttribute('cy', m[1].toFixed(1))
    el.pivotText.setAttribute('x', (m[0] - 10).toFixed(1)); el.pivotText.setAttribute('y', (m[1] - 12).toFixed(1))
    el.pivotText.setAttribute('text-anchor', 'end')

    el.baseDim.setAttribute('x1', BL[0]); el.baseDim.setAttribute('y1', y0 + 34)
    el.baseDim.setAttribute('x2', BR[0]); el.baseDim.setAttribute('y2', y0 + 34)
    el.baseText.setAttribute('x', ((BL[0] + BR[0]) / 2).toFixed(1)); el.baseText.setAttribute('y', y0 + 56)
    el.baseText.textContent = '下底 b = ' + b + ' cm'
    el.topDim.setAttribute('x1', TL[0]); el.topDim.setAttribute('y1', yTop - 14)
    el.topDim.setAttribute('x2', TR[0]); el.topDim.setAttribute('y2', yTop - 14)
    el.topText.setAttribute('x', ((TL[0] + TR[0]) / 2).toFixed(1)); el.topText.setAttribute('y', yTop - 22)
    el.topText.textContent = '上底 a = ' + a + ' cm'
    el.heightDim.setAttribute('x1', TL[0]); el.heightDim.setAttribute('y1', yTop)
    el.heightDim.setAttribute('x2', TL[0]); el.heightDim.setAttribute('y2', y0)
    el.heightText.setAttribute('x', (TL[0] + 10).toFixed(1)); el.heightText.setAttribute('y', ((yTop + y0) / 2).toFixed(1))
    el.heightText.textContent = '高 h = ' + h + ' cm'
    el.copy.dataset.p1 = JSON.stringify(BL); el.copy.dataset.p2 = JSON.stringify(BR)
    el.copy.dataset.p3 = JSON.stringify(TR); el.copy.dataset.p4 = JSON.stringify(TL)
  }

  function renderCopy() {
    var BL = JSON.parse(el.copy.dataset.p1), BR = JSON.parse(el.copy.dataset.p2)
    var TR = JSON.parse(el.copy.dataset.p3), TL = JSON.parse(el.copy.dataset.p4)
    var m = [(BR[0] + TR[0]) / 2, (BR[1] + TR[1]) / 2]
    var t = state.step < 2 ? 0 : state.progress
    var offX = A.mix(20, 0, t), offY = A.mix(-18, 0, t)
    var q = [BL, BR, TR, TL].map(function (p) {
      var r = rotate(p, m, 180 * t)
      return [r[0] + offX, r[1] + offY]
    })
    el.copy.setAttribute('points', points(q))
    el.copy.setAttribute('opacity', state.step === 0 ? '0' : '0.9')
    el.pivot.setAttribute('opacity', state.step >= 1 ? '1' : '0')
    el.guide.setAttribute('opacity', state.step === 2 && state.progress > 0.94 ? '1' : '0')
  }

  function output() {
    var area = (state.a + state.b) * state.h / 2
    el.aOut.textContent = state.a + ' cm'; el.bOut.textContent = state.b + ' cm'; el.hOut.textContent = state.h + ' cm'
    el.metric.textContent = A.fmt(area, 1)
    el.metricState.textContent = state.step === 2 ? '倍拼完成 · 梯形占平行四边形的一半' : state.step === 1 ? '已复制全等梯形' : '点击“复制一个”开始倍拼'
    el.eq.textContent = '2S = (a + b) × h = (' + state.a + ' + ' + state.b + ') × ' + state.h + ' = ' + ((state.a + state.b) * state.h) + ' → S = ' + A.fmt(area, 1) + ' cm²'
    el.svgArea.textContent = 'S = ' + A.fmt(area, 1) + ' cm²'
    el.paraOut.textContent = '底 ' + (state.a + state.b) + ' × 高 ' + state.h + ' cm'
    el.relationOut.textContent = state.step === 2 ? '梯形是平行四边形的一半' : state.step === 1 ? '两个梯形完全相同' : '还没有复制'
    el.corner.textContent = state.step === 2 ? '平行四边形的一半' : state.step === 1 ? '两个全等梯形' : '原图'
    A.setActive(el.stepBtns, state.step)
  }

  function setStep(next) {
    if (cancel) cancel()
    state.step = A.clamp(next, 0, 2)
    if (state.step < 2) { state.progress = 0; renderCopy(); output(); return }
    var from = state.progress || 0
    cancel = A.animate(650, function (t) {
      state.progress = A.mix(from, 1, t)
      renderCopy()
    })
    output()
  }

  A.bindRange(el.aRange, function (v) {
    state.a = v
    if (state.a >= state.b) { state.b = Math.min(10, state.a + 1); el.bRange.value = state.b }
    geometry(); renderCopy(); output()
  })
  A.bindRange(el.bRange, function (v) {
    state.b = v
    if (state.a >= state.b) { state.a = Math.max(2, state.b - 1); el.aRange.value = state.a }
    geometry(); renderCopy(); output()
  })
  A.bindRange(el.hRange, function (v) { state.h = v; geometry(); renderCopy(); output() })
  el.stepBtns.forEach(function (btn) { btn.addEventListener('click', function () { setStep(Number(btn.dataset.step)) }) })
  ;[el.main, el.copy].forEach(function (node) { node.addEventListener('click', function () { setStep((state.step + 1) % 3) }) })

  geometry(); renderCopy(); output()
})()
