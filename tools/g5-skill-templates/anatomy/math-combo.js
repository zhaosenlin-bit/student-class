(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var scale = 32
  var x0 = 175
  var y0 = 408
  var state = { b: 6, h1: 3, h2: 2, step: 0, sep: 0 }
  var cancel = null

  var el = {
    rect: $('#comboRect'), roof: $('#comboRoof'), ghost: $('#comboGhost'), ghostPoly: $('#comboGhostPoly'),
    cut: $('#comboCut'), cutLine: $('#comboCutLine'), cutDotL: $('#comboCutDotL'), cutDotR: $('#comboCutDotR'), cutText: $('#comboCutText'),
    partLabels: $('#comboPartLabels'), s1Box: $('#comboS1Box'), s1Text: $('#comboS1Text'), s2Box: $('#comboS2Box'), s2Text: $('#comboS2Text'),
    baseDim: $('#comboBaseDim'), baseTickL: $('#comboBaseTickL'), baseTickR: $('#comboBaseTickR'), baseText: $('#comboBaseText'),
    h1Dim: $('#comboH1Dim'), h1Text: $('#comboH1Text'), h2Dim: $('#comboH2Dim'), h2Text: $('#comboH2Text'),
    svgArea: $('#comboSvgArea'), corner: $('#comboCorner'),
    bRange: $('#comboBRange'), h1Range: $('#comboH1Range'), h2Range: $('#comboH2Range'),
    bOut: $('#comboBOut'), h1Out: $('#comboH1Out'), h2Out: $('#comboH2Out'),
    metric: $('#a-metric-value'), metricState: $('#a-metric-state'), eq: $('#a-eq'),
    rectOut: $('#comboRectOut'), triOut: $('#comboTriOut'), totalOut: $('#comboTotalOut'),
    stepBtns: A.$$('#comboStepBtns .a-btn')
  }

  function pts(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1) }).join(' ') }

  function geometry() {
    var b = state.b, h1 = state.h1, h2 = state.h2
    var xR = x0 + b * scale
    var yEave = y0 - h1 * scale
    var yTop = yEave - h2 * scale
    var apexX = x0 + b * scale / 2
    el.rect.setAttribute('points', pts([[x0, yEave], [xR, yEave], [xR, y0], [x0, y0]]))
    el.roof.setAttribute('points', pts([[x0, yEave], [xR, yEave], [apexX, yTop]]))
    el.ghostPoly.setAttribute('points', pts([[x0, y0], [xR, y0], [xR, yEave], [apexX, yTop], [x0, yEave]]))

    el.cutLine.setAttribute('x1', x0 - 8)
    el.cutLine.setAttribute('y1', yEave)
    el.cutLine.setAttribute('x2', xR + 8)
    el.cutLine.setAttribute('y2', yEave)
    el.cutDotL.setAttribute('cx', x0); el.cutDotL.setAttribute('cy', yEave)
    el.cutDotR.setAttribute('cx', xR); el.cutDotR.setAttribute('cy', yEave)
    el.cutText.setAttribute('x', (x0 + xR) / 2)
    el.cutText.setAttribute('y', yEave - 10)

    el.baseDim.setAttribute('x1', x0); el.baseDim.setAttribute('y1', y0 + 35)
    el.baseDim.setAttribute('x2', xR); el.baseDim.setAttribute('y2', y0 + 35)
    el.baseTickL.setAttribute('x1', x0); el.baseTickL.setAttribute('y1', y0 + 28)
    el.baseTickL.setAttribute('x2', x0); el.baseTickL.setAttribute('y2', y0 + 42)
    el.baseTickR.setAttribute('x1', xR); el.baseTickR.setAttribute('y1', y0 + 28)
    el.baseTickR.setAttribute('x2', xR); el.baseTickR.setAttribute('y2', y0 + 42)
    el.baseText.setAttribute('x', (x0 + xR) / 2); el.baseText.setAttribute('y', y0 + 59)
    el.baseText.textContent = '宽 b = ' + b + ' cm'

    el.h1Dim.setAttribute('x1', x0 - 28); el.h1Dim.setAttribute('y1', yEave)
    el.h1Dim.setAttribute('x2', x0 - 28); el.h1Dim.setAttribute('y2', y0)
    el.h1Text.setAttribute('x', x0 - 38); el.h1Text.setAttribute('y', (yEave + y0) / 2)
    el.h1Text.textContent = '高 h₁ = ' + h1 + ' cm'

    el.h2Dim.setAttribute('x1', apexX); el.h2Dim.setAttribute('y1', yTop)
    el.h2Dim.setAttribute('x2', apexX); el.h2Dim.setAttribute('y2', yEave)
    el.h2Text.setAttribute('x', apexX + 12); el.h2Text.setAttribute('y', (yTop + yEave) / 2 + 4)
    el.h2Text.textContent = '屋顶高 h₂ = ' + h2 + ' cm'

    var midR = (yEave + y0) / 2
    var midT = (yTop + yEave) / 2
    el.s1Box.setAttribute('x', apexX - 56); el.s1Box.setAttribute('y', midR - 17)
    el.s1Text.setAttribute('x', apexX); el.s1Text.setAttribute('y', midR + 5)
    el.s2Box.setAttribute('x', apexX - 56); el.s2Box.setAttribute('y', midT - 17)
    el.s2Text.setAttribute('x', apexX); el.s2Text.setAttribute('y', midT + 5)
    applySep(state.sep)
  }

  function applySep(amount) {
    state.sep = amount
    el.rect.setAttribute('transform', 'translate(0 ' + (amount * 0.42).toFixed(2) + ')')
    el.roof.setAttribute('transform', 'translate(0 ' + (-amount).toFixed(2) + ')')
    el.s1Box.setAttribute('transform', 'translate(0 ' + (amount * 0.42).toFixed(2) + ')')
    el.s1Text.setAttribute('transform', 'translate(0 ' + (amount * 0.42).toFixed(2) + ')')
    el.s2Box.setAttribute('transform', 'translate(0 ' + (-amount).toFixed(2) + ')')
    el.s2Text.setAttribute('transform', 'translate(0 ' + (-amount).toFixed(2) + ')')
  }

  function output() {
    var rectArea = state.b * state.h1
    var triArea = state.b * state.h2 / 2
    var total = rectArea + triArea
    el.bOut.textContent = state.b + ' cm'
    el.h1Out.textContent = state.h1 + ' cm'
    el.h2Out.textContent = state.h2 + ' cm'
    el.metric.textContent = A.fmt(total, 1)
    el.metricState.textContent = state.step === 3
      ? '两部分相加 · 总面积 ' + A.fmt(total, 1) + ' cm²'
      : state.step === 2
        ? '已分成 长方形 + 三角形'
        : state.step === 1
          ? '沿屋檐画出分割线'
          : '拖动滑块或点击步骤开始分割'
    el.eq.textContent = 'S = ' + state.b + ' × ' + state.h1 + ' + ' + state.b + ' × ' + state.h2 + ' ÷ 2 = ' + A.fmt(total, 1) + ' cm²'
    el.svgArea.textContent = 'S = ' + A.fmt(total, 1) + ' cm²'
    el.rectOut.textContent = state.b + ' × ' + state.h1 + ' = ' + A.fmt(rectArea, 1) + ' cm²'
    el.triOut.textContent = state.b + ' × ' + state.h2 + ' ÷ 2 = ' + A.fmt(triArea, 1) + ' cm²'
    el.totalOut.textContent = A.fmt(rectArea, 1) + ' + ' + A.fmt(triArea, 1) + ' = ' + A.fmt(total, 1) + ' cm²'
    el.s1Text.textContent = 'S₁ = ' + A.fmt(rectArea, 1) + ' cm²'
    el.s2Text.textContent = 'S₂ = ' + A.fmt(triArea, 1) + ' cm²'
    el.corner.textContent = state.step === 3 ? '分别求 · 再相加' : state.step === 2 ? '长方形 + 三角形' : state.step === 1 ? '画出分割线' : '原图'
    el.ghost.setAttribute('opacity', state.step >= 2 ? '0.7' : '0')
    el.cut.setAttribute('opacity', state.step === 2 || state.step === 3 ? '0.28' : state.step === 1 ? '1' : '0')
    el.partLabels.setAttribute('opacity', state.step >= 2 ? '1' : '0')
    A.setActive(el.stepBtns, state.step)
  }

  function setStep(next) {
    if (cancel) cancel()
    state.step = A.clamp(next, 0, 3)
    var target = state.step >= 2 ? 18 : 0
    var from = state.sep
    cancel = A.animate(380, function (t) { applySep(A.mix(from, target, t)) })
    output()
  }

  A.bindRange(el.bRange, function (v) { state.b = v; geometry(); output() })
  A.bindRange(el.h1Range, function (v) { state.h1 = v; geometry(); output() })
  A.bindRange(el.h2Range, function (v) { state.h2 = v; geometry(); output() })
  el.stepBtns.forEach(function (btn) { btn.addEventListener('click', function () { setStep(Number(btn.dataset.step)) }) })
  ;[el.rect, el.roof].forEach(function (node) { node.addEventListener('click', function () { setStep((state.step + 1) % 4) }) })

  geometry(); output()
})()
