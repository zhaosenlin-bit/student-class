(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { a: 3, b: 2, c: 2, step: 2 }
  var cell = 0.86
  var cubeSize = 0.78
  var explodeGap = 0.56
  var baseY = 0.42
  var cubes = []
  var lab = G ? G.create($('#boxHost'), {
    camera: [5.0, 4.05, 5.9],
    target: [0, 1.0, 0],
    minDistance: 4.3,
    maxDistance: 10.5,
    groundRadius: 4.8,
    groundColor: 0xeae5da,
    label: '长方体单位方块，可拖动旋转'
  }) : null

  var el = {
    corner: $('#boxCorner'), hud: $('#boxHud'), hudDims: $('#boxHudDims'),
    aRange: $('#boxARange'), bRange: $('#boxBRange'), cRange: $('#boxCRange'),
    aOut: $('#boxAOut'), bOut: $('#boxBOut'), cOut: $('#boxCOut'),
    volumeOut: $('#boxVolumeOut'), surfaceOut: $('#boxSurfaceOut'), edgeOut: $('#boxEdgeOut'), typeOut: $('#boxTypeOut'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq'),
    stepBtns: A.$$('#boxStepBtns .a-btn'), presetBtns: A.$$('.a-preset-row .a-btn')
  }

  function buildCubes() {
    if (!lab) return
    var T = lab.THREE
    var colors = [0x7aa0ff, 0x5a80e8, 0x8bd3a8, 0xf1bd6a]
    var edgeColors = [0x24449f, 0x24449f, 0x2d7053, 0x9a611b]
    var geo = new T.BoxGeometry(cubeSize, cubeSize, cubeSize)
    var edgeGeo = new T.EdgesGeometry(geo)

    for (var k = 0; k < 4; k++) {
      var mat = G.material(colors[k], { roughness: 0.48, metalness: 0.04 })
      var edgeMat = new T.LineBasicMaterial({ color: edgeColors[k], transparent: true, opacity: 0.55 })
      for (var j = 0; j < 4; j++) {
        for (var i = 0; i < 4; i++) {
          var g = new T.Group()
          var mesh = new T.Mesh(geo, mat)
          mesh.castShadow = true
          mesh.receiveShadow = true
          g.add(mesh)
          g.add(new T.LineSegments(edgeGeo, edgeMat))
          g.visible = false
          g.userData = { i: i, j: j, k: k, targetY: baseY + cubeSize / 2, targetX: 0, targetZ: 0 }
          lab.scene.add(g)
          cubes.push(g)
        }
      }
    }

    var plateMat = G.material(0xd9d2c3, { roughness: 0.88 })
    var plate = new T.Mesh(new T.BoxGeometry(1, 1, 1), plateMat)
    plate.receiveShadow = true
    plate.position.y = 0.05
    plate.userData.isPlate = true
    lab.scene.add(plate)
    lab.userData = { plate: plate }

    var boxGeo = new T.BoxGeometry(1, 1, 1)
    var boxLineGeo = new T.EdgesGeometry(boxGeo)
    var boxLine = new T.LineSegments(boxLineGeo, new T.LineBasicMaterial({ color: 0xd89036, transparent: true, opacity: 0.78 }))
    lab.userData.bounds = boxLine
    lab.scene.add(boxLine)

    onResize()
  }

  function onResize() { if (lab) lab.resize() }

  function layout(instant) {
    var a = state.a, b = state.b, c = state.c
    var step = state.step
    var gap = step === 1 ? explodeGap : 0
    var visibleLayers = step === 0 ? 1 : c

    cubes.forEach(function (g) {
      var d = g.userData
      var inGrid = d.i < a && d.j < b && d.k < visibleLayers
      g.visible = inGrid
      if (!inGrid) return
      d.targetX = (d.i - (a - 1) / 2) * cell
      d.targetZ = (d.j - (b - 1) / 2) * cell
      d.targetY = baseY + cubeSize / 2 + d.k * (cell + gap)
      d.targetX = Number(d.targetX.toFixed(3))
      d.targetZ = Number(d.targetZ.toFixed(3))
      if (instant) {
        g.position.set(d.targetX, d.targetY, d.targetZ)
      }
    })

    if (lab && lab.userData) {
      var plate = lab.userData.plate
      plate.scale.set(a * cell + 0.34, 0.09, b * cell + 0.34)
      plate.position.set(0, 0.045, 0)

      var bounds = lab.userData.bounds
      var totalH = visibleLayers * cubeSize + Math.max(0, visibleLayers - 1) * gap
      bounds.scale.set(a * cell, totalH, b * cell)
      bounds.position.set(0, baseY + totalH / 2, 0)
    }
  }

  if (lab) {
    buildCubes()
    lab.addTick(function (dt) {
      var k = Math.min(1, dt * 11)
      for (var n = 0; n < cubes.length; n++) {
        var g = cubes[n]
        if (!g.visible) continue
        var d = g.userData
        g.position.x += (d.targetX - g.position.x) * k
        g.position.y += (d.targetY - g.position.y) * k
        g.position.z += (d.targetZ - g.position.z) * k
      }
    })
  }

  function typeLabel() {
    if (state.a === state.b && state.b === state.c) return '正方体'
    if (state.c === 1) return '薄长方体'
    return '长方体'
  }

  function output(instant) {
    var a = state.a, b = state.b, c = state.c
    var V = a * b * c
    var S = 2 * (a * b + a * c + b * c)
    var E = 4 * (a + b + c)
    var type = typeLabel()
    var layer = a * b
    var stepName = state.step === 0 ? '看一层' : state.step === 1 ? '分层展开' : '整体堆叠'

    layout(instant)
    el.aOut.textContent = a + ' cm'
    el.bOut.textContent = b + ' cm'
    el.cOut.textContent = c + ' cm'
    el.volumeOut.textContent = V + ' cm³'
    el.surfaceOut.textContent = S + ' cm²'
    el.edgeOut.textContent = E + ' cm'
    el.typeOut.textContent = type
    el.metric.textContent = String(V)
    el.metricUnit.textContent = 'cm³'
    el.metricState.textContent = state.step === 0
      ? '第一层有 ' + layer + ' 个方块 · 共 ' + c + ' 层'
      : state.step === 1
        ? c + ' 层分开看 · 每层 ' + layer + ' 个'
        : (type === '正方体' ? '长宽高相等 → 这是正方体' : c + ' 层 × 每层 ' + layer + ' 个 = ' + V + ' 个')
    el.eq.textContent = 'V = ' + a + ' × ' + b + ' × ' + c + ' = ' + V + ' cm³；S = 2 × (' + (a * b) + ' + ' + (a * c) + ' + ' + (b * c) + ') = ' + S + ' cm²；棱长和 = ' + E + ' cm'
    el.corner.textContent = stepName + (type === '正方体' ? ' · 正方体' : '')
    el.hudDims.textContent = a + ' × ' + b + ' × ' + c
    el.hud.textContent = state.step === 0 ? '只看第一层 · 拖动旋转' : state.step === 1 ? '各层分开 · 拖动数层数' : '完整堆叠 · 拖动旋转'
    A.setActive(el.stepBtns, state.step)
    el.presetBtns.forEach(function (btn) {
      var on = Number(btn.dataset.a) === a && Number(btn.dataset.b) === b && Number(btn.dataset.c) === c
      btn.classList.toggle('active', on)
    })
  }

  function setStep(next) {
    state.step = A.clamp(next, 0, 2)
    output(false)
  }

  function setDims(a, b, c) {
    state.a = A.clamp(a, 1, 4)
    state.b = A.clamp(b, 1, 4)
    state.c = A.clamp(c, 1, 4)
    el.aRange.value = String(state.a)
    el.bRange.value = String(state.b)
    el.cRange.value = String(state.c)
    output(true)
  }

  A.bindRange(el.aRange, function (v) { state.a = v; output(true) })
  A.bindRange(el.bRange, function (v) { state.b = v; output(true) })
  A.bindRange(el.cRange, function (v) { state.c = v; output(true) })
  el.stepBtns.forEach(function (btn) { btn.addEventListener('click', function () { setStep(Number(btn.dataset.step)) }) })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { setDims(Number(btn.dataset.a), Number(btn.dataset.b), Number(btn.dataset.c)) })
  })

  output(true)
})()
