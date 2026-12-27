(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var scale = 32
  var x0 = 148, y0 = 382
  var state = { b: 6, h: 4, step: 0 }
  var triPos = { x: 0, y: 0 }
  var cancel = null

  var el = {
    trap: $('#trapPiece'), tri: $('#triPiece'), ghost: $('#ghostShape'), ghostWrap: $('#originalGhost'),
    target: $('#targetGuide'), targetRect: $('#targetGuide rect'), targetText: $('#targetText'),
    cut: $('#cutGroup'), cutLine: $('#cutLine'), cutTick: $('#cutTick'),
    baseDim: $('#baseDim'), baseTickL: $('#baseTickL'), baseTickR: $('#baseTickR'), baseText: $('#baseText'),
    heightDim: $('#heightDim'), heightText: $('#heightText'), svgArea: $('#svgArea'), corner: $('#paraCorner'),
    bRange: $('#bRange'), hRange: $('#hRange'), bOut: $('#bOut'), hOut: $('#hOut'),
    metric: $('#a-metric-value'), metricState: $('#a-metric-state'), eq: $('#a-eq'), rectOut: $('#rectOut'), shapeOut: $('#shapeOut'),
    stepBtns: A.$$('#stepBtns .a-btn')
  }

  function points(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1) }).join(' ') }

  function geometry() {
    var b = state.b, h = state.h
    var slant = Math.min(2.2, b * 0.36)
    var xCut = x0 + slant * scale
    var xBR = x0 + b * scale
    var xTR = x0 + (b + slant) * scale
    var yTop = y0 - h * scale
    var BL = [x0, y0], BC = [xCut, y0], BR = [xBR, y0], TL = [xCut, yTop], TR = [xTR, yTop]
    el.trap.setAttribute('points', points([TL, TR, BR, BC]))
    el.tri.setAttribute('points', points([BL, BC, TL]))
    el.ghost.setAttribute('points', points([BL, BR, TR, TL]))
    el.targetRect.setAttribute('x', xCut.toFixed(1))
    el.targetRect.setAttribute('y', yTop.toFixed(1))
    el.targetRect.setAttribute('width', (b * scale).toFixed(1))
    el.targetRect.setAttribute('height', (h * scale).toFixed(1))
    el.targetText.setAttribute('x', (xCut + b * scale / 2).toFixed(1))
    el.targetText.setAttribute('y', (yTop - 12).toFixed(1))
    el.cutLine.setAttribute('x1', xCut.toFixed(1))
    el.cutLine.setAttribute('y1', (yTop - 6).toFixed(1))
    el.cutLine.setAttribute('x2', xCut.toFixed(1))
    el.cutLine.setAttribute('y2', (y0 + 6).toFixed(1))
    el.cutTick.setAttribute('cx', xCut.toFixed(1))
    el.cutTick.setAttribute('cy', y0.toFixed(1))

    el.baseDim.setAttribute('x1', x0); el.baseDim.setAttribute('y1', y0 + 34)
    el.baseDim.setAttribute('x2', xBR); el.baseDim.setAttribute('y2', y0 + 34)
    el.baseTickL.setAttribute('x1', x0); el.baseTickL.setAttribute('y1', y0 + 27)
    el.baseTickL.setAttribute('x2', x0); el.baseTickL.setAttribute('y2', y0 + 41)
    el.baseTickR.setAttribute('x1', xBR); el.baseTickR.setAttribute('y1', y0 + 27)
    el.baseTickR.setAttribute('x2', xBR); el.baseTickR.setAttribute('y2', y0 + 41)
    el.baseText.setAttribute('x', ((x0 + xBR) / 2).toFixed(1))
    el.baseText.setAttribute('y', y0 + 58)
    el.baseText.textContent = '底 b = ' + b + ' cm'

    el.heightDim.setAttribute('x1', (xCut - 18).toFixed(1)); el.heightDim.setAttribute('y1', yTop)
    el.heightDim.setAttribute('x2', (xCut - 18).toFixed(1)); el.heightDim.setAttribute('y2', y0)
    el.heightText.setAttribute('x', (xCut - 26).toFixed(1))
    el.heightText.setAttribute('y', ((yTop + y0) / 2).toFixed(1))
    el.heightText.setAttribute('text-anchor', 'end')
    el.heightText.textContent = '高 h = ' + h + ' cm'
    applyTriangle(triPos.x, triPos.y)
  }

  function applyTriangle(tx, ty) {
    triPos.x = tx; triPos.y = ty
    el.tri.setAttribute('transform', 'translate(' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ')')
    el.tri.setAttribute('opacity', '1')
  }

  function output() {
    var area = state.b * state.h
    el.bOut.textContent = state.b + ' cm'
    el.hOut.textContent = state.h + ' cm'
    el.metric.textContent = String(area)
    el.metricState.textContent = state.step === 2 ? '等积变换完成 · 面积没有变' : state.step === 1 ? '已经沿高剪开' : '拖动滑块或点击割补步骤'
    el.eq.textContent = 'S = b × h = ' + state.b + ' × ' + state.h + ' = ' + area + ' cm²'
    el.svgArea.textContent = 'S = ' + area + ' cm²'
    el.rectOut.textContent = state.b + ' × ' + state.h + ' cm'
    el.shapeOut.textContent = state.step === 2 ? '平行四边形 → 长方形' : state.step === 1 ? '沿高剪开成两块' : '还没有剪开'
    el.corner.textContent = state.step === 2 ? '长方形 · 等积' : state.step === 1 ? '沿高剪开' : '原图'
    el.ghostWrap.setAttribute('opacity', state.step >= 1 ? '0.75' : '0')
    el.cut.setAttribute('opacity', state.step >= 1 ? '1' : '0')
    el.target.setAttribute('opacity', state.step === 2 ? '1' : '0')
    A.setActive(el.stepBtns, state.step)
  }

  function moveTo(next) {
    if (cancel) cancel()
    var tx = 0, ty = 0
    if (next === 1) { tx = -12; ty = 10 }
    if (next === 2) { tx = state.b * scale; ty = 0 }
    var fromX = triPos.x, fromY = triPos.y
    cancel = A.animate(430, function (t) {
      applyTriangle(A.mix(fromX, tx, t), A.mix(fromY, ty, t))
    })
  }

  function setStep(next) {
    state.step = A.clamp(next, 0, 2)
    moveTo(state.step)
    output()
  }

  A.bindRange(el.bRange, function (v) { state.b = v; geometry(); if (state.step === 2) moveTo(2); output() })
  A.bindRange(el.hRange, function (v) { state.h = v; geometry(); output() })
  el.stepBtns.forEach(function (btn) { btn.addEventListener('click', function () { setStep(Number(btn.dataset.step)) }) })
  ;[el.trap, el.tri].forEach(function (node) { node.addEventListener('click', function () { setStep((state.step + 1) % 3) }) })

  geometry()
  output()
})()
