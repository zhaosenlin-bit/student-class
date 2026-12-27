(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { f1: 2, l1: 20, f2: 2, l2Target: 20, l2Display: 20, tilt: 0 }
  var SCALE = 0.045
  var PIVOT_Y = 1.22
  var lab = G ? G.create($('#leverHost'), {
    camera: [6.0, 4.2, 7.2],
    target: [0, 1.55, 0],
    minDistance: 5.0,
    maxDistance: 13,
    groundRadius: 5.8,
    groundColor: 0xeae5da,
    label: '杠杆尺、支点和两侧钩码的三维平衡实验台，可拖动旋转，点击钩码切换配重'
  }) : null
  var refs = {}

  var el = {
    corner: $('#leverCorner'), hud: $('#leverHud'), hudRight: $('#leverHudRight'),
    resetBtn: $('#leverResetBtn'), f1Range: $('#leverF1Range'), l1Range: $('#leverL1Range'), f2Range: $('#leverF2Range'),
    f1Out: $('#leverF1Out'), l1Out: $('#leverL1Out'), f2Out: $('#leverF2Out'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-f1]'),
    readLeft: $('#leverReadLeft'), readRight: $('#leverReadRight'), readL2: $('#leverReadL2'), readState: $('#leverReadState'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function l2Value() { return state.f1 * state.l1 / state.f2 }

  function makeWeight(color, edge) {
    var T = lab.THREE
    var group = new T.Group()
    var body = new T.Mesh(new T.CylinderGeometry(0.2, 0.22, 1, 24), lab.material(color, { roughness: 0.36, metalness: 0.52 }))
    body.castShadow = true
    body.receiveShadow = true
    group.add(body)
    var ring = new T.Mesh(new T.TorusGeometry(0.075, 0.022, 8, 18), lab.material(edge, { roughness: 0.34, metalness: 0.56 }))
    group.add(ring)
    group.userData.body = body
    group.userData.ring = ring
    return group
  }

  function makeLine(color) {
    var T = lab.THREE
    var geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3))
    return new T.Line(geo, new T.LineBasicMaterial({ color: color, transparent: true, opacity: 0.8 }))
  }

  function setSegment(line, ax, ay, bx, by) {
    G.setLine(line, [[ax, ay, 0], [bx, by, 0]])
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var bench = new T.Mesh(new T.BoxGeometry(6.75, 0.16, 3.65), m(0xc9a16d, { roughness: 0.78 }))
    bench.position.y = 0.08
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)

    var base = new T.Mesh(new T.BoxGeometry(1.35, 0.07, 0.95), m(0x59645f, { roughness: 0.42, metalness: 0.34 }))
    base.position.set(0, 0.195, 0)
    base.castShadow = true
    lab.scene.add(base)
    var fulcrum = new T.Mesh(new T.ConeGeometry(0.57, 0.95, 4), m(0x66736d, { roughness: 0.4, metalness: 0.42 }))
    fulcrum.rotation.y = Math.PI / 4
    fulcrum.position.set(0, 0.655, 0)
    fulcrum.castShadow = true
    lab.scene.add(fulcrum)
    var pivotPin = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.56, 20), m(0xd8b04e, { roughness: 0.3, metalness: 0.66 }))
    pivotPin.rotation.x = Math.PI / 2
    pivotPin.position.set(0, PIVOT_Y, 0)
    pivotPin.castShadow = true
    lab.scene.add(pivotPin)

    var beamGroup = new T.Group()
    beamGroup.position.set(0, PIVOT_Y, 0)
    var beam = new T.Mesh(new T.BoxGeometry(6.0, 0.18, 0.44), m(0xd6a867, { roughness: 0.66 }))
    beam.castShadow = true
    beam.receiveShadow = true
    beamGroup.add(beam)
    beamGroup.add(new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(6.0, 0.18, 0.44)),
      new T.LineBasicMaterial({ color: 0x72512c, transparent: true, opacity: 0.42 })
    ))
    for (var cm = -60; cm <= 60; cm += 10) {
      var tick = new T.Mesh(new T.BoxGeometry(cm === 0 ? 0.055 : 0.026, cm === 0 ? 0.14 : 0.1, 0.032), m(cm === 0 ? 0xc54a34 : 0x5d4529, { roughness: 0.72 }))
      tick.position.set(cm * SCALE, 0, 0.232)
      beamGroup.add(tick)
    }
    lab.scene.add(beamGroup)

    var pivotLabel = G.label('支点 O', { scale: [1.0, 0.32, 1] })
    pivotLabel.position.set(0.38, 0.96, 0.38)
    lab.scene.add(pivotLabel)

    var leftWeight = makeWeight(0x2f7d68, 0xd8b04e)
    var rightWeight = makeWeight(0xe0a35e, 0x9a652b)
    lab.scene.add(leftWeight, rightWeight)

    var leftLine = makeLine(0x315bd6)
    var rightLine = makeLine(0xb96812)
    lab.scene.add(leftLine, rightLine)

    var leftArrow = G.arrow(G.COLORS.green, { radius: 0.045 })
    leftArrow.rotation.z = Math.PI
    lab.scene.add(leftArrow)
    var rightArrow = G.arrow(G.COLORS.amber, { radius: 0.045 })
    rightArrow.rotation.z = Math.PI
    lab.scene.add(rightArrow)

    var leftLabel = G.label('F₁ 2.0 N · L₁ 20 cm', { scale: [2.15, 0.44, 1], border: 'rgba(24,113,76,0.36)', fg: '#145d3e' })
    var rightLabel = G.label('F₂ 2.0 N · L₂ 20 cm', { scale: [2.15, 0.44, 1], border: 'rgba(185,104,18,0.36)', fg: '#8a4c0c' })
    lab.scene.add(leftLabel, rightLabel)

    var topLabel = G.label('40.0 = 40.0 N·cm · 平衡', { scale: [2.45, 0.52, 1], border: 'rgba(49,91,214,0.38)', fg: '#24449f' })
    topLabel.position.set(0, 3.25, 0)
    lab.scene.add(topLabel)

    var canvasEl = lab.renderer.domElement
    var ray = new T.Raycaster()
    var ndc = new T.Vector2()
    var down = null
    function hitWeight(ev) {
      var rect = canvasEl.getBoundingClientRect()
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      ray.setFromCamera(ndc, lab.camera)
      if (ray.intersectObject(leftWeight, true).length > 0) return 'left'
      if (ray.intersectObject(rightWeight, true).length > 0) return 'right'
      return ''
    }
    canvasEl.addEventListener('pointerdown', function (ev) { if (ev.button === 0) down = { x: ev.clientX, y: ev.clientY } })
    canvasEl.addEventListener('pointerup', function (ev) {
      if (!down || ev.button !== 0) return
      var moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y)
      down = null
      if (moved >= 6) return
      var side = hitWeight(ev)
      if (side === 'left') {
        var nextF1 = state.f1 >= 3 ? 1 : state.f1 + 0.5
        setValues(nextF1, state.l1, state.f2, true)
      } else if (side === 'right') {
        var nextF2 = state.f2 >= 4 ? 2 : state.f2 + 0.5
        setValues(state.f1, state.l1, nextF2, true)
      }
    })
    canvasEl.addEventListener('pointermove', function (ev) { canvasEl.style.cursor = hitWeight(ev) ? 'pointer' : '' })
    canvasEl.addEventListener('pointerleave', function () { canvasEl.style.cursor = '' })

    refs = {
      T: T, beamGroup: beamGroup, leftWeight: leftWeight, rightWeight: rightWeight,
      leftLine: leftLine, rightLine: rightLine, leftArrow: leftArrow, rightArrow: rightArrow,
      leftLabel: leftLabel, rightLabel: rightLabel, topLabel: topLabel
    }
  }

  function layout() {
    if (!refs.beamGroup) return
    var cos = Math.cos(state.tilt)
    var sin = Math.sin(state.tilt)
    refs.beamGroup.rotation.z = state.tilt

    var leftX = -state.l1 * SCALE * cos
    var leftY = PIVOT_Y - state.l1 * SCALE * sin
    var rightX = state.l2Display * SCALE * cos
    var rightY = PIVOT_Y + state.l2Display * SCALE * sin
    var stringLen = 0.24
    var h1 = 0.26 + state.f1 * 0.16
    var h2 = 0.26 + state.f2 * 0.16
    var leftCenterY = leftY - stringLen - h1 / 2
    var rightCenterY = rightY - stringLen - h2 / 2

    refs.leftWeight.position.set(leftX, leftCenterY, 0)
    refs.leftWeight.userData.body.scale.y = h1
    refs.leftWeight.userData.ring.position.y = h1 / 2 + 0.07
    refs.rightWeight.position.set(rightX, rightCenterY, 0)
    refs.rightWeight.userData.body.scale.y = h2
    refs.rightWeight.userData.ring.position.y = h2 / 2 + 0.07

    setSegment(refs.leftLine, leftX, leftY, leftX, leftY - stringLen)
    setSegment(refs.rightLine, rightX, rightY, rightX, rightY - stringLen)

    refs.leftArrow.position.set(leftX - 0.4, leftY - 0.18, 0.42)
    refs.leftArrow.setLength(0.32 + state.f1 * 0.16)
    refs.rightArrow.position.set(rightX + 0.4, rightY - 0.18, 0.42)
    refs.rightArrow.setLength(0.32 + state.f2 * 0.16)

    refs.leftLabel.position.set(leftX, leftCenterY - h1 / 2 - 0.36, 0.46)
    refs.rightLabel.position.set(rightX, rightCenterY - h2 / 2 - 0.36, 0.46)
  }

  function output() {
    var l2 = l2Value()
    var leftMoment = state.f1 * state.l1
    var rightMoment = state.f2 * l2
    state.l2Target = l2
    el.f1Out.textContent = state.f1.toFixed(1) + ' N'
    el.l1Out.textContent = state.l1 + ' cm'
    el.f2Out.textContent = state.f2.toFixed(1) + ' N'
    el.readLeft.textContent = leftMoment.toFixed(1) + ' N·cm'
    el.readRight.textContent = rightMoment.toFixed(1) + ' N·cm'
    el.readL2.textContent = A.fmt(l2, 1) + ' cm'
    el.readState.textContent = 'F₁L₁ = F₂L₂ · 平衡'
    el.metric.textContent = A.fmt(l2, 1)
    el.metricUnit.textContent = 'cm'
    el.metricState.textContent = state.f1.toFixed(1) + ' N × ' + state.l1 + ' cm = ' + state.f2.toFixed(1) + ' N × ' + A.fmt(l2, 1) + ' cm'
    el.eq.textContent = 'L₂ = F₁ × L₁ ÷ F₂ = ' + state.f1.toFixed(1) + ' × ' + state.l1 + ' ÷ ' + state.f2.toFixed(1) + ' = ' + A.fmt(l2, 1) + ' cm；F₁L₁ = ' + leftMoment.toFixed(1) + ' N·cm = F₂L₂'
    el.corner.textContent = '杠杆保持水平'
    el.hud.textContent = 'F₁ ' + state.f1.toFixed(1) + ' N · L₁ ' + state.l1 + ' cm'
    el.hudRight.textContent = 'F₂ ' + state.f2.toFixed(1) + ' N · L₂ ' + A.fmt(l2, 1) + ' cm'
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.f1) === state.f1 && Number(btn.dataset.l1) === state.l1 && Number(btn.dataset.f2) === state.f2)
    })
    if (refs.leftLabel) {
      refs.leftLabel.setText('F₁ ' + state.f1.toFixed(1) + ' N · L₁ ' + state.l1 + ' cm')
      refs.rightLabel.setText('F₂ ' + state.f2.toFixed(1) + ' N · L₂ ' + A.fmt(l2, 1) + ' cm')
      refs.topLabel.setText(leftMoment.toFixed(1) + ' = ' + rightMoment.toFixed(1) + ' N·cm · 平衡')
    }
  }

  function setValues(f1, l1, f2, wobble) {
    var previous = state.l2Target
    state.f1 = f1
    state.l1 = l1
    state.f2 = f2
    var next = l2Value()
    state.l2Target = next
    if (wobble) state.tilt = next >= previous ? -0.045 : 0.045
    el.f1Range.value = String(f1)
    el.l1Range.value = String(l1)
    el.f2Range.value = String(f2)
    output()
  }

  if (lab) {
    build()
    lab.addTick(function (dt) {
      if (!refs.beamGroup) return
      state.l2Display += (state.l2Target - state.l2Display) * Math.min(1, dt * 5.5)
      if (Math.abs(state.l2Target - state.l2Display) < 0.01) state.l2Display = state.l2Target
      state.tilt += (0 - state.tilt) * Math.min(1, dt * 4.2)
      layout()
    })
  }

  A.bindRange(el.f1Range, function (v) { setValues(v, state.l1, state.f2, true) })
  A.bindRange(el.l1Range, function (v) { setValues(state.f1, v, state.f2, true) })
  A.bindRange(el.f2Range, function (v) { setValues(state.f1, state.l1, v, true) })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setValues(Number(btn.dataset.f1), Number(btn.dataset.l1), Number(btn.dataset.f2), true)
    })
  })
  el.resetBtn.addEventListener('click', function () { setValues(2, 20, 2, true) })

  output()
  layout()
})()
