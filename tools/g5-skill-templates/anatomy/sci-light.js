(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { d1: 100, d2: 40, ho: 50 }
  var U = 0.026
  var RAIL = 0.30
  var SCREEN_CM = 140
  var SCREEN_H = SCREEN_CM * U
  var BLOCK_D = 0.62
  var lab = G ? G.create($('#lightHost'), {
    camera: [6.2, 4.6, 7.2],
    target: [0, 1.55, 0],
    minDistance: 5.0,
    maxDistance: 13.5,
    groundRadius: 5.8,
    groundColor: 0xeae5da,
    label: '手电筒、木块与白屏组成的光影三维实验台，可拖动旋转'
  }) : null
  var refs = {}

  var el = {
    corner: $('#lightCorner'), hud: $('#lightHud'), hudDist: $('#lightHudDist'),
    d1Range: $('#lightD1Range'), d2Range: $('#lightD2Range'), hoRange: $('#lightHoRange'),
    d1Out: $('#lightD1Out'), d2Out: $('#lightD2Out'), hoOut: $('#lightHoOut'),
    readD1: $('#lightReadD1'), readD2: $('#lightReadD2'), readHo: $('#lightReadHo'), readShadow: $('#lightReadShadow'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-d1]'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var bench = new T.Mesh(new T.BoxGeometry(9.2, 0.16, 4.4), m(0xc9a16d, { roughness: 0.78 }))
    bench.position.y = 0.08
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)

    var rail = new T.Mesh(new T.BoxGeometry(8.9, 0.14, 0.34), m(0x7b8781, { roughness: 0.38, metalness: 0.5 }))
    rail.position.y = RAIL - 0.07
    rail.castShadow = true
    rail.receiveShadow = true
    lab.scene.add(rail)

    var ruler = new T.Mesh(new T.BoxGeometry(1, 0.028, 0.54), m(0xf4ecd8, { roughness: 0.86 }))
    ruler.position.set(0, 0.178, 1.02)
    ruler.receiveShadow = true
    lab.scene.add(ruler)
    var tickGeo = new T.BoxGeometry(0.022, 0.018, 0.26)
    var tickMat = m(0x546059, { roughness: 0.7 })
    var ticks = []
    for (var ti = 0; ti < 28; ti++) {
      var tick = new T.Mesh(tickGeo, tickMat)
      tick.position.set(0, 0.198, 1.14)
      tick.visible = false
      lab.scene.add(tick)
      ticks.push(tick)
    }

    var blockGeo = new T.BoxGeometry(0.36, 1, BLOCK_D)
    var block = new T.Mesh(blockGeo, m(0xcaa070, { roughness: 0.64 }))
    block.castShadow = true
    block.receiveShadow = true
    block.add(new T.LineSegments(new T.EdgesGeometry(blockGeo), new T.LineBasicMaterial({ color: 0x7c5a35, transparent: true, opacity: 0.44 })))
    lab.scene.add(block)

    var screenGeo = new T.BoxGeometry(0.08, 1, 2.55)
    var screen = new T.Mesh(screenGeo, m(0xfaf9f3, { roughness: 0.9 }))
    screen.castShadow = true
    screen.receiveShadow = true
    screen.add(new T.LineSegments(new T.EdgesGeometry(screenGeo), new T.LineBasicMaterial({ color: 0x89928c, transparent: true, opacity: 0.5 })))
    lab.scene.add(screen)
    var screenPost = new T.Mesh(new T.BoxGeometry(0.14, 0.18, 0.62), m(0x69736e, { roughness: 0.4, metalness: 0.45 }))
    screenPost.position.y = 0.21
    screenPost.castShadow = true
    lab.scene.add(screenPost)
    var screenFoot = new T.Mesh(new T.BoxGeometry(0.46, 0.07, 1.1), m(0x69736e, { roughness: 0.4, metalness: 0.45 }))
    screenFoot.position.y = 0.19
    screenFoot.castShadow = true
    lab.scene.add(screenFoot)

    var shadowMat = new T.MeshStandardMaterial({ color: 0x364a43, roughness: 0.96, transparent: true, opacity: 0.58, depthWrite: false })
    var shadow = new T.Mesh(new T.BoxGeometry(0.03, 1, 1), shadowMat)
    shadow.receiveShadow = true
    lab.scene.add(shadow)

    // 手电筒（灯头原点在发光面，朝向 +x）
    var flash = new T.Group()
    var bodyMat = m(0x39433f, { roughness: 0.38, metalness: 0.55 })
    var trimMat = m(0xb68a45, { roughness: 0.3, metalness: 0.72 })
    var body = new T.Mesh(new T.CylinderGeometry(0.16, 0.19, 0.66, 24), bodyMat)
    body.rotation.z = Math.PI / 2
    body.position.x = -0.53
    body.castShadow = true
    flash.add(body)
    var grip = new T.Mesh(new T.CylinderGeometry(0.195, 0.195, 0.12, 24), m(0x252d2a, { roughness: 0.78 }))
    grip.rotation.z = Math.PI / 2
    grip.position.x = -0.6
    flash.add(grip)
    var head = new T.Mesh(new T.CylinderGeometry(0.27, 0.17, 0.28, 24), bodyMat)
    head.rotation.z = -Math.PI / 2
    head.position.x = -0.14
    head.castShadow = true
    flash.add(head)
    var rim = new T.Mesh(new T.TorusGeometry(0.262, 0.021, 10, 40), trimMat)
    rim.rotation.y = Math.PI / 2
    rim.position.x = -0.005
    flash.add(rim)
    var lensMat = new T.MeshStandardMaterial({ color: 0xffe38a, emissive: 0xffc84a, emissiveIntensity: 1.7, roughness: 0.2, transparent: true, opacity: 0.94 })
    var lens = new T.Mesh(new T.CylinderGeometry(0.232, 0.232, 0.035, 28), lensMat)
    lens.rotation.z = Math.PI / 2
    lens.position.x = 0.012
    flash.add(lens)
    var glowMat = new T.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.22, depthWrite: false })
    var glow = new T.Mesh(new T.SphereGeometry(0.3, 18, 14), glowMat)
    glow.position.x = 0.06
    flash.add(glow)
    var lampLight = new T.PointLight(0xffe4a0, 1.0, 3.2, 2)
    lampLight.position.set(0.18, 0.04, 0.12)
    flash.add(lampLight)
    lab.scene.add(flash)

    var standBase = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 0.08, 22), m(0x66716c, { roughness: 0.4, metalness: 0.45 }))
    standBase.position.set(0, 0.2, -0.06)
    standBase.castShadow = true
    lab.scene.add(standBase)
    var standPost = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 1, 14), m(0x7a8580, { roughness: 0.35, metalness: 0.55 }))
    standPost.castShadow = true
    lab.scene.add(standPost)
    var cradle = new T.Mesh(new T.BoxGeometry(0.18, 0.14, 0.44), m(0x66716c, { roughness: 0.42, metalness: 0.48 }))
    cradle.castShadow = true
    lab.scene.add(cradle)

    // 4 条沿直线传播的光线
    var rayMat = new T.LineBasicMaterial({ color: 0xe0b343, transparent: true, opacity: 0.72 })
    var rays = []
    for (var r = 0; r < 4; r++) {
      var geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3))
      var line = new T.Line(geo, rayMat)
      line.frustumCulled = false
      lab.scene.add(line)
      rays.push(line)
    }

    var d1Label = G.label('d₁ 100 cm', { scale: [1.42, 0.4, 1] })
    var d2Label = G.label('d₂ 40 cm', { scale: [1.32, 0.38, 1] })
    var hoLabel = G.label('木块 50 cm', { scale: [1.34, 0.38, 1] })
    var shadowLabel = G.label('影子 70.00 cm', { scale: [1.66, 0.46, 1], border: 'rgba(49,91,214,0.45)' })
    lab.scene.add(d1Label, d2Label, hoLabel, shadowLabel)

    refs = {
      T: T, rail: rail, ruler: ruler, ticks: ticks, block: block, screen: screen, shadow: shadow,
      flash: flash, lensMat: lensMat, lens: lens, glowMat: glowMat, glow: glow, lampLight: lampLight,
      standBase: standBase, standPost: standPost, cradle: cradle, rays: rays, rayMat: rayMat,
      d1Label: d1Label, d2Label: d2Label, hoLabel: hoLabel, shadowLabel: shadowLabel,
      screenPost: screenPost, screenFoot: screenFoot
    }
  }

  function geometryValues() {
    var total = (state.d1 + state.d2) * U
    var xL = -total / 2
    var xO = xL + state.d1 * U
    var xS = xL + total
    var blockH = state.ho * U
    var yC = RAIL + blockH / 2
    var shadowCm = state.ho * (1 + state.d2 / state.d1)
    return { total: total, xL: xL, xO: xO, xS: xS, blockH: blockH, yC: yC, shadowCm: shadowCm }
  }

  function layout() {
    if (!refs.block) return
    var T = refs.T
    var g = geometryValues()
    var xL = g.xL, xO = g.xO, xS = g.xS
    var blockH = g.blockH
    var yC = g.yC
    var rawShadowWorld = g.shadowCm * U
    var shownH = Math.min(rawShadowWorld, SCREEN_H)
    var shownY = A.clamp(yC, RAIL + shownH / 2, RAIL + SCREEN_H - shownH / 2)
    var ratio = g.shadowCm / state.ho
    var zRatio = A.clamp(ratio, 0.3, 2.4)

    refs.block.scale.set(1, blockH, 1)
    refs.block.position.set(xO, RAIL + blockH / 2, 0)

    refs.screen.scale.set(1, SCREEN_H, 1)
    refs.screen.position.set(xS, RAIL + SCREEN_H / 2, 0)
    refs.screenPost.position.set(xS, 0.22, 0)
    refs.screenFoot.position.set(xS, 0.19, 0)

    refs.shadow.scale.set(1, shownH, BLOCK_D * zRatio)
    refs.shadow.position.set(xS + 0.062, shownY, 0)
    refs.shadow.material.opacity = g.shadowCm > SCREEN_CM ? 0.46 : 0.58

    refs.flash.position.set(xL, yC, 0)
    refs.standBase.position.set(xL, 0.2, -0.06)
    var postTop = Math.max(0.3, yC - 0.2)
    var postH = postTop - 0.22
    refs.standPost.scale.set(1, postH, 1)
    refs.standPost.position.set(xL, 0.22 + postH / 2, -0.06)
    refs.cradle.position.set(xL, yC - 0.16, 0)

    refs.ruler.scale.x = g.total + 0.5
    refs.ruler.position.x = (xL + xS) / 2

    var tickStep = 10 * U
    var tickIndex = 0
    for (var i = 0; i <= 240 / 10 && tickIndex < refs.ticks.length; i++) {
      var tx = xL + i * tickStep
      if (tx > xS + 0.002) break
      var major = i % 5 === 0
      var tick = refs.ticks[tickIndex++]
      tick.visible = true
      tick.position.x = tx
      tick.scale.z = major ? 1 : 0.58
    }
    for (var j = tickIndex; j < refs.ticks.length; j++) refs.ticks[j].visible = false

    // 光线：灯头原点 -> 木块上下前后角 -> 白屏上的影子上下前后角
    var xLens = xL + 0.05
    var zr = BLOCK_D / 2
    var t = g.total / (state.d1 * U)
    var corners = [
      [xO, RAIL + blockH, zr],
      [xO, RAIL + blockH, -zr],
      [xO, RAIL, zr],
      [xO, RAIL, -zr]
    ]
    for (var k = 0; k < 4; k++) {
      var c = corners[k]
      var screenY = yC + (c[1] - yC) * t
      var screenZ = c[2] * t
      G.setLine(refs.rays[k], [
        [xLens, yC, 0],
        [c[0], c[1], c[2]],
        [xS + 0.048, screenY, screenZ]
      ])
    }

    refs.d1Label.position.set((xL + xO) / 2, 0.68, 1.34)
    refs.d2Label.position.set((xO + xS) / 2, 0.68, 1.34)
    refs.hoLabel.position.set(xO, RAIL + blockH + 0.34, 0.2)
    refs.shadowLabel.position.set(xS, RAIL + SCREEN_H + 0.36, 0)
    refs.d1Label.setText('d₁ ' + state.d1 + ' cm')
    refs.d2Label.setText('d₂ ' + state.d2 + ' cm')
    refs.hoLabel.setText('木块 ' + state.ho + ' cm')
    refs.shadowLabel.setText('影子 ' + g.shadowCm.toFixed(2) + ' cm')
  }

  function output() {
    var shadow = state.ho * (1 + state.d2 / state.d1)
    el.d1Out.textContent = state.d1 + ' cm'
    el.d2Out.textContent = state.d2 + ' cm'
    el.hoOut.textContent = state.ho + ' cm'
    el.readD1.textContent = state.d1 + ' cm'
    el.readD2.textContent = state.d2 + ' cm'
    el.readHo.textContent = state.ho + ' cm'
    el.readShadow.textContent = shadow.toFixed(2) + ' cm'
    el.metric.textContent = shadow.toFixed(2)
    el.metricUnit.textContent = 'cm'
    el.metricState.textContent = shadow > SCREEN_CM ? '影子超过 140 cm 屏高 · 被截断' : '光沿直线传播 · 相似三角形'
    el.eq.textContent = '影子高 = 物高 × (d₁+d₂) ÷ d₁ = ' + state.ho + ' × (' + state.d1 + ' + ' + state.d2 + ') ÷ ' + state.d1 + ' = ' + shadow.toFixed(2) + ' cm'
    el.corner.textContent = shadow > SCREEN_CM ? '影子超出白屏，被截断' : '影子完整落在白屏上'
    el.hud.textContent = '影子 ' + shadow.toFixed(2) + ' cm · 屏高 140 cm'
    el.hudDist.textContent = 'd₁ ' + state.d1 + ' cm · d₂ ' + state.d2 + ' cm'
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.d1) === state.d1 && Number(btn.dataset.d2) === state.d2 && Number(btn.dataset.ho) === state.ho)
    })
  }

  function update() {
    output()
    layout()
  }

  function setValues(d1, d2, ho) {
    state.d1 = A.clamp(Number(d1), 60, 160)
    state.d2 = A.clamp(Number(d2), 20, 80)
    state.ho = A.clamp(Number(ho), 40, 60)
    el.d1Range.value = String(state.d1)
    el.d2Range.value = String(state.d2)
    el.hoRange.value = String(state.ho)
    update()
  }

  if (lab) {
    build()
    A.bindRange(el.d1Range, function (v) { state.d1 = v; update() })
    A.bindRange(el.d2Range, function (v) { state.d2 = v; update() })
    A.bindRange(el.hoRange, function (v) { state.ho = v; update() })
    lab.addTick(function (dt, t) {
      if (!refs.glow) return
      var pulse = 0.5 + Math.sin(t * 3.1) * 0.5
      refs.glowMat.opacity = 0.17 + pulse * 0.09
      refs.glow.scale.setScalar(1 + pulse * 0.05)
      refs.lensMat.emissiveIntensity = 1.5 + pulse * 0.45
      refs.lampLight.intensity = 0.85 + pulse * 0.28
      refs.rayMat.opacity = 0.64 + pulse * 0.1
    })
  } else {
    A.bindRange(el.d1Range, function (v) { state.d1 = v; output() })
    A.bindRange(el.d2Range, function (v) { state.d2 = v; output() })
    A.bindRange(el.hoRange, function (v) { state.ho = v; output() })
  }

  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setValues(btn.dataset.d1, btn.dataset.d2, btn.dataset.ho)
    })
  })

  update()
})()
