(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { mu: 0.35, press: 2, pullOffset: 0, pulling: false }
  var lab = G ? G.create($('#frictionHost'), {
    camera: [5.9, 4.1, 7.1],
    target: [0, 1.05, 0],
    minDistance: 4.8,
    maxDistance: 12,
    groundRadius: 5.6,
    groundColor: 0xeae5da,
    label: '物块、接触面和弹簧秤的三维摩擦力实验台，可拖动旋转，点击物块开始拉动'
  }) : null
  var refs = {}

  var el = {
    corner: $('#frictionCorner'), hud: $('#frictionHud'), hudMu: $('#frictionHudMu'),
    pullBtn: $('#frictionPullBtn'), muRange: $('#frictionMuRange'), pressRange: $('#frictionPressRange'),
    muOut: $('#frictionMuOut'), pressOut: $('#frictionPressOut'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-mu]'),
    readMu: $('#frictionReadMu'), readPress: $('#frictionReadPress'),
    readForce: $('#frictionReadForce'), readState: $('#frictionReadState'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function force() { return state.mu * state.press }
  function surfaceName(mu) {
    return mu <= 0.2 ? '光滑木板' : mu <= 0.45 ? '木板' : mu <= 0.65 ? '砂纸' : '毛巾'
  }
  function surfaceColor(mu) {
    return mu <= 0.2 ? 0xb9d1d9 : mu <= 0.45 ? 0xd2aa71 : mu <= 0.65 ? 0xb8844e : 0x9f6849
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
    else ctx.rect(x, y, w, h)
  }

  function drawScale(f) {
    if (!refs.scaleCanvas) return
    var c = refs.scaleCanvas
    var x = c.getContext('2d')
    x.clearRect(0, 0, 512, 224)
    x.fillStyle = '#f8f3e6'
    roundRect(x, 8, 8, 496, 208, 24)
    x.fill()
    x.strokeStyle = '#343f42'
    x.lineWidth = 10
    x.stroke()
    x.fillStyle = '#2a3335'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '800 29px "Microsoft YaHei UI", sans-serif'
    x.fillText('弹簧秤', 256, 42)
    x.font = '800 72px ui-monospace, Consolas, monospace'
    x.fillStyle = '#18714c'
    x.fillText(f.toFixed(2) + ' N', 256, 106)
    var bx = 64, by = 176, bw = 384, bh = 20
    x.fillStyle = '#d8d2c4'
    roundRect(x, bx, by, bw, bh, 10)
    x.fill()
    x.fillStyle = '#315bd6'
    roundRect(x, bx, by, Math.max(22, bw * A.clamp(f / 4, 0, 1)), bh, 10)
    x.fill()
    refs.scaleTex.needsUpdate = true
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var bench = new T.Mesh(new T.BoxGeometry(6.2, 0.16, 3.8), m(0xc9a16d, { roughness: 0.78 }))
    bench.position.y = 0.08
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)

    var surfaceMat = new T.MeshStandardMaterial({ color: surfaceColor(state.mu), roughness: 0.6, metalness: 0.02 })
    var surface = new T.Mesh(new T.BoxGeometry(5.45, 0.12, 1.18), surfaceMat)
    surface.position.set(-0.08, 0.22, 0)
    surface.castShadow = true
    surface.receiveShadow = true
    lab.scene.add(surface)
    var railFront = new T.Mesh(new T.BoxGeometry(5.55, 0.07, 0.09), m(0x8d6840, { roughness: 0.8 }))
    railFront.position.set(-0.08, 0.18, 0.64)
    lab.scene.add(railFront)
    var railBack = railFront.clone()
    railBack.position.z = -0.64
    lab.scene.add(railBack)

    var bumpMat = m(0x684b35, { roughness: 0.96 })
    var bumps = []
    for (var b = 0; b < 32; b++) {
      var bump = new T.Mesh(new T.SphereGeometry(0.036 + (b % 3) * 0.008, 8, 6), bumpMat)
      bump.position.set(-2.55 + b * 0.16, 0.292, -0.46 + ((b * 37) % 92) / 100)
      bump.scale.y = 0.62
      bump.visible = false
      lab.scene.add(bump)
      bumps.push(bump)
    }

    var pullGroup = new T.Group()
    lab.scene.add(pullGroup)

    var blockGroup = new T.Group()
    blockGroup.position.set(-1.2, 0.66, 0)
    var blockMat = m(0xd2a15f, { roughness: 0.72 })
    var block = new T.Mesh(new T.BoxGeometry(0.88, 0.68, 0.72), blockMat)
    block.castShadow = true
    block.receiveShadow = true
    blockGroup.add(block)
    blockGroup.add(new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(0.88, 0.68, 0.72)),
      new T.LineBasicMaterial({ color: 0x644726, transparent: true, opacity: 0.48 })
    ))
    var blockTop = new T.Mesh(new T.BoxGeometry(0.72, 0.045, 0.58), m(0xe6c694, { roughness: 0.68 }))
    blockTop.position.y = 0.362
    blockGroup.add(blockTop)
    pullGroup.add(blockGroup)

    var blockLabel = G.label('物块 2.0 N', { scale: [1.42, 0.38, 1], border: 'rgba(185,104,18,0.35)', fg: '#8a4c0c' })
    blockLabel.position.set(-1.05, 1.48, 0)
    pullGroup.add(blockLabel)

    var scaleGroup = new T.Group()
    scaleGroup.position.set(1.35, 0.86, 0)
    var scaleBody = new T.Mesh(new T.BoxGeometry(1.24, 0.6, 0.26), m(0x3d4744, { roughness: 0.42, metalness: 0.34 }))
    scaleBody.position.y = 0.02
    scaleBody.castShadow = true
    scaleGroup.add(scaleBody)
    var scaleCanvas = document.createElement('canvas')
    scaleCanvas.width = 512
    scaleCanvas.height = 224
    var scaleTex = new T.CanvasTexture(scaleCanvas)
    scaleTex.colorSpace = T.SRGBColorSpace
    var scaleFace = new T.Mesh(new T.PlaneGeometry(1.1, 0.48), new T.MeshBasicMaterial({ map: scaleTex, toneMapped: false }))
    scaleFace.position.set(0, 0.02, 0.134)
    scaleGroup.add(scaleFace)
    var hookBody = new T.Mesh(new T.TorusGeometry(0.075, 0.025, 8, 20), m(0xb9c3bd, { roughness: 0.28, metalness: 0.72 }))
    hookBody.position.set(-0.72, 0.02, 0)
    scaleGroup.add(hookBody)
    pullGroup.add(scaleGroup)

    var ropeGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(-0.76, 0.66, 0), new T.Vector3(0.58, 0.88, 0)])
    var rope = new T.Line(ropeGeo, new T.LineBasicMaterial({ color: 0x4e5652 }))
    pullGroup.add(rope)

    var pullArrow = G.arrow(G.COLORS.blue, { radius: 0.05 })
    pullArrow.rotation.z = -Math.PI / 2
    pullArrow.position.set(-0.74, 0.66, 0.46)
    pullGroup.add(pullArrow)
    var frictionArrow = G.arrow(G.COLORS.red, { radius: 0.05 })
    frictionArrow.rotation.z = Math.PI / 2
    frictionArrow.position.set(-1.66, 0.66, 0.46)
    pullGroup.add(frictionArrow)
    var pullLabel = G.label('拉力 F拉', { scale: [1.22, 0.34, 1], border: 'rgba(49,91,214,0.36)', fg: '#24449f' })
    pullLabel.position.set(0.02, 1.15, 0.52)
    pullGroup.add(pullLabel)
    var frictionLabel = G.label('摩擦力 f', { scale: [1.22, 0.34, 1], border: 'rgba(197,74,52,0.38)', fg: '#a13b29' })
    frictionLabel.position.set(-1.92, 1.15, 0.52)
    pullGroup.add(frictionLabel)

    var surfaceLabel = G.label('木板 μ = 0.35', { scale: [1.95, 0.48, 1], border: 'rgba(24,113,76,0.3)', fg: '#145d3e' })
    surfaceLabel.position.set(-1.85, 1.95, -0.45)
    lab.scene.add(surfaceLabel)

    var scaleLabel = G.label('弹簧秤', { scale: [1.08, 0.34, 1] })
    scaleLabel.position.set(1.35, 1.66, 0)
    pullGroup.add(scaleLabel)

    var canvasEl = lab.renderer.domElement
    var ray = new T.Raycaster()
    var ndc = new T.Vector2()
    var down = null
    function hitsBlock(ev) {
      var rect = canvasEl.getBoundingClientRect()
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      ray.setFromCamera(ndc, lab.camera)
      return ray.intersectObject(blockGroup, true).length > 0
    }
    canvasEl.addEventListener('pointerdown', function (ev) { if (ev.button === 0) down = { x: ev.clientX, y: ev.clientY } })
    canvasEl.addEventListener('pointerup', function (ev) {
      if (!down || ev.button !== 0) return
      var moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y)
      down = null
      if (moved < 6 && hitsBlock(ev)) startPull()
    })
    canvasEl.addEventListener('pointermove', function (ev) { canvasEl.style.cursor = hitsBlock(ev) ? 'pointer' : '' })
    canvasEl.addEventListener('pointerleave', function () { canvasEl.style.cursor = '' })

    refs = {
      T: T, pullGroup: pullGroup, blockGroup: blockGroup, surfaceMat: surfaceMat,
      bumps: bumps, scaleCanvas: scaleCanvas, scaleTex: scaleTex,
      blockLabel: blockLabel, surfaceLabel: surfaceLabel,
      pullArrow: pullArrow, frictionArrow: frictionArrow, pullLabel: pullLabel, frictionLabel: frictionLabel
    }
    drawScale(force())
  }

  function startPull() {
    state.pullOffset = 0
    state.pulling = true
    if (refs.pullGroup) refs.pullGroup.position.x = 0
    output()
  }

  function output() {
    var f = force()
    var name = surfaceName(state.mu)
    el.muOut.textContent = state.mu.toFixed(2)
    el.pressOut.textContent = state.press.toFixed(1) + ' N'
    el.readMu.textContent = state.mu.toFixed(2)
    el.readPress.textContent = state.press.toFixed(1) + ' N'
    el.readForce.textContent = f.toFixed(2) + ' N'
    el.readState.textContent = state.pulling ? '匀速拉动中' : '匀速滑动'
    el.metric.textContent = f.toFixed(2)
    el.metricUnit.textContent = 'N'
    el.metricState.textContent = name + ' · μ ' + state.mu.toFixed(2) + ' × 压力 ' + state.press.toFixed(1) + ' N'
    el.eq.textContent = 'f = μ × N = ' + state.mu.toFixed(2) + ' × ' + state.press.toFixed(1) + ' N = ' + f.toFixed(2) + ' N'
    el.corner.textContent = state.pulling ? '匀速拉动中' : name + ' · 匀速滑动'
    el.hud.textContent = '摩擦力 f ' + f.toFixed(2) + ' N · 压力 ' + state.press.toFixed(1) + ' N'
    el.hudMu.textContent = 'μ ' + state.mu.toFixed(2) + ' · ' + name
    el.pullBtn.textContent = state.pulling ? '匀速拉动中…' : (state.pullOffset > 0.2 ? '再拉一次（回到起点）' : '匀速拉动（开始演示）')
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.mu) === state.mu && Number(btn.dataset.press) === state.press)
    })

    if (refs.surfaceMat) {
      refs.surfaceMat.color.setHex(surfaceColor(state.mu))
      refs.surfaceMat.roughness = 0.34 + state.mu * 0.78
      var onCount = Math.round((state.mu - 0.1) / 0.7 * refs.bumps.length)
      refs.bumps.forEach(function (bump, i) { bump.visible = i < onCount })
      var len = 0.32 + f * 0.23
      refs.pullArrow.setLength(len)
      refs.frictionArrow.setLength(len)
      refs.blockLabel.setText('物块 ' + state.press.toFixed(1) + ' N')
      refs.surfaceLabel.setText(name + ' μ = ' + state.mu.toFixed(2))
      refs.pullLabel.setText('拉力 F拉 ' + f.toFixed(2) + ' N')
      refs.frictionLabel.setText('摩擦力 f ' + f.toFixed(2) + ' N')
      drawScale(f)
    }
  }

  if (lab) {
    build()
    lab.addTick(function (dt) {
      if (!refs.pullGroup) return
      if (state.pulling) {
        state.pullOffset += dt * 0.44
        if (state.pullOffset >= 0.54) {
          state.pullOffset = 0.54
          state.pulling = false
          output()
        }
      }
      refs.pullGroup.position.x = state.pullOffset
    })
  }

  A.bindRange(el.muRange, function (v) { state.mu = v; output() })
  A.bindRange(el.pressRange, function (v) { state.press = v; output() })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.mu = Number(btn.dataset.mu)
      state.press = Number(btn.dataset.press)
      el.muRange.value = String(state.mu)
      el.pressRange.value = String(state.press)
      output()
    })
  })
  el.pullBtn.addEventListener('click', startPull)

  output()
})()
