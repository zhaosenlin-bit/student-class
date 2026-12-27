(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var scale = 34
  var x0 = 132, y0 = 390
  var state = { b: 6, h: 4, step: 0, progress: 0 }
  var cancel = null

  var el = {
    main: $('#triMain'), copy: $('#triCopy'), guide: $('#triGuide'), guidePoly: $('#triGuidePoly'), guideText: $('#triGuideText'),
    pivot: $('#triPivot'), pivotDot: $('#pivotDot'), pivotText: $('#pivotText'),
    baseDim: $('#triBaseDim'), baseText: $('#triBaseText'), heightDim: $('#triHeightDim'), heightText: $('#triHeightText'),
    svgArea: $('#triSvgArea'), corner: $('#triCorner'),
    bRange: $('#triBRange'), hRange: $('#triHRange'), bOut: $('#triBOut'), hOut: $('#triHOut'),
    metric: $('#a-metric-value'), metricState: $('#a-metric-state'), eq: $('#a-eq'), paraOut: $('#triParaOut'), relationOut: $('#triRelationOut'),
    stepBtns: A.$$('#triStepBtns .a-btn')
  }

  function points(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1) }).join(' ') }
  function rotate(p, c, deg) {
    var a = deg * Math.PI / 180, dx = p[0] - c[0], dy = p[1] - c[1]
    return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)]
  }

  function geometry() {
    var b = state.b, h = state.h
    var slant = Math.min(2.2, b * 0.36)
    var p1 = [x0, y0]
    var p2 = [x0 + b * scale, y0]
    var p3 = [x0 + slant * scale, y0 - h * scale]
    var m = [(p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2]
    var p4 = [p2[0] + p3[0] - p1[0], p2[1] + p3[1] - p1[1]]
    el.main.setAttribute('points', points([p1, p2, p3]))
    el.guidePoly.setAttribute('points', points([p1, p2, p4, p3]))
    el.guideText.setAttribute('x', ((p1[0] + p4[0]) / 2).toFixed(1))
    el.guideText.setAttribute('y', (Math.min(p1[1], p3[1]) - 18).toFixed(1))
    el.pivotDot.setAttribute('cx', m[0].toFixed(1)); el.pivotDot.setAttribute('cy', m[1].toFixed(1))
    el.pivotText.setAttribute('x', (m[0] + 10).toFixed(1)); el.pivotText.setAttribute('y', (m[1] - 10).toFixed(1))

    el.baseDim.setAttribute('x1', p1[0]); el.baseDim.setAttribute('y1', y0 + 34)
    el.baseDim.setAttribute('x2', p2[0]); el.baseDim.setAttribute('y2', y0 + 34)
    el.baseText.setAttribute('x', ((p1[0] + p2[0]) / 2).toFixed(1)); el.baseText.setAttribute('y', y0 + 56)
    el.baseText.textContent = '底 b = ' + b + ' cm'
    el.heightDim.setAttribute('x1', p3[0]); el.heightDim.setAttribute('y1', p3[1])
    el.heightDim.setAttribute('x2', p3[0]); el.heightDim.setAttribute('y2', y0)
    el.heightText.setAttribute('x', (p3[0] + 10).toFixed(1)); el.heightText.setAttribute('y', ((p3[1] + y0) / 2).toFixed(1))
    el.heightText.textContent = '高 h = ' + h + ' cm'
    el.copy.dataset.p1 = JSON.stringify(p1); el.copy.dataset.p2 = JSON.stringify(p2); el.copy.dataset.p3 = JSON.stringify(p3)
  }

  function renderCopy() {
    var p1 = JSON.parse(el.copy.dataset.p1), p2 = JSON.parse(el.copy.dataset.p2), p3 = JSON.parse(el.copy.dataset.p3)
    var m = [(p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2]
    var t = state.step === 0 ? 0 : state.step === 1 ? 0 : state.progress
    var offX = A.mix(18, 0, t), offY = A.mix(-16, 0, t)
    var q = [p1, p2, p3].map(function (p) {
      var r = rotate(p, m, 180 * t)
      return [r[0] + offX, r[1] + offY]
    })
    el.copy.setAttribute('points', points(q))
    el.copy.setAttribute('opacity', state.step === 0 ? '0' : state.step === 1 ? '0.9' : String(A.mix(0.9, 0.92, t)))
    el.pivot.setAttribute('opacity', state.step >= 1 ? '1' : '0')
    el.guide.setAttribute('opacity', state.step === 2 && state.progress > 0.94 ? '1' : '0')
  }

  function output() {
    var area = state.b * state.h / 2
    el.bOut.textContent = state.b + ' cm'; el.hOut.textContent = state.h + ' cm'
    el.metric.textContent = A.fmt(area, 1)
    el.metricState.textContent = state.step === 2 ? '倍拼完成 · 一个三角形占一半' : state.step === 1 ? '已复制全等三角形' : '点击“复制一个”开始倍拼'
    el.eq.textContent = '2S = b × h = ' + state.b + ' × ' + state.h + ' = ' + (state.b * state.h) + ' → S = ' + A.fmt(area, 1) + ' cm²'
    el.svgArea.textContent = 'S = ' + A.fmt(area, 1) + ' cm²'
    el.paraOut.textContent = '底 ' + state.b + ' × 高 ' + state.h + ' cm'
    el.relationOut.textContent = state.step === 2 ? '三角形是平行四边形的一半' : state.step === 1 ? '两个三角形完全相同' : '还没有复制'
    el.corner.textContent = state.step === 2 ? '平行四边形的一半' : state.step === 1 ? '两个全等三角形' : '原图'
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

  A.bindRange(el.bRange, function (v) { state.b = v; geometry(); renderCopy(); output() })
  A.bindRange(el.hRange, function (v) { state.h = v; geometry(); renderCopy(); output() })
  el.stepBtns.forEach(function (btn) { btn.addEventListener('click', function () { setStep(Number(btn.dataset.step)) }) })
  ;[el.main, el.copy].forEach(function (node) { node.addEventListener('click', function () { setStep((state.step + 1) % 3) }) })

  geometry(); renderCopy(); output()
})()
