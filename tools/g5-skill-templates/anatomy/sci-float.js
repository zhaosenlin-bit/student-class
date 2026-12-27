(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { rho: 0.8, vol: 3, liquid: 1.0, blockY: 1.53, settled: true }
  var lab = G ? G.create($('#floatHost'), {
    camera: [5.2, 4.1, 6.2],
    target: [0, 1.45, 0],
    minDistance: 4.6,
    maxDistance: 11.5,
    groundRadius: 5.4,
    groundColor: 0xeae5da,
    label: '沉浮与浮力三维水槽，可拖动旋转'
  }) : null
  var refs = {}

  var el = {
    corner: $('#floatCorner'), hud: $('#floatHud'), hudDensity: $('#floatHudDensity'),
    dropBtn: $('#floatDropBtn'), rhoRange: $('#floatRhoRange'), volRange: $('#floatVolRange'), liquidRange: $('#floatLiquidRange'),
    rhoOut: $('#floatRhoOut'), volOut: $('#floatVolOut'), liquidOut: $('#floatLiquidOut'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-rho]'),
    gOut: $('#floatGOut'), fOut: $('#floatFOut'), compareOut: $('#floatCompareOut'), stateOut: $('#floatStateOut'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  var WATER_BOTTOM = 0.27
  var WATER_TOP = 1.82

  function forceValues() {
    var g = state.rho * state.vol * 9.8 / 1000
    var f = state.liquid * state.vol * 9.8 / 1000
    var st = state.rho < state.liquid - 0.05 ? '上浮' : state.rho > state.liquid + 0.05 ? '下沉' : '悬浮'
    return { g: g, f: f, st: st }
  }

  function blockSize() { return 0.72 + state.vol * 0.085 }

  function targetBlockY() {
    var s = blockSize()
    if (state.rho < state.liquid - 0.05) {
      var frac = A.clamp(state.rho / state.liquid, 0.25, 0.95)
      return WATER_TOP + (0.5 - frac) * s
    }
    if (state.rho > state.liquid + 0.05) return WATER_BOTTOM + s / 2 + 0.04
    return WATER_BOTTOM + (WATER_TOP - WATER_BOTTOM - s) * 0.58 + s / 2
  }

  function drawScaleFace(v) {
    if (!refs.scaleCanvas) return
    var c = refs.scaleCanvas
    var x = c.getContext('2d')
    x.clearRect(0, 0, 384, 384)
    var grd = x.createRadialGradient(192, 165, 24, 192, 192, 180)
    grd.addColorStop(0, '#fffdf6')
    grd.addColorStop(1, '#e7e0cf')
    x.fillStyle = grd
    x.beginPath(); x.arc(192, 192, 176, 0, Math.PI * 2); x.fill()
    x.strokeStyle = '#49534f'; x.lineWidth = 12; x.stroke()
    x.fillStyle = '#4e5955'
    x.font = '800 28px "Microsoft YaHei UI", sans-serif'
    x.textAlign = 'center'
    x.fillText('弹簧秤', 192, 94)
    x.fillStyle = '#c54a34'
    x.font = '800 34px ui-monospace, Consolas, monospace'
    x.fillText('G ' + v.g.toFixed(2) + 'N', 192, 166)
    x.fillStyle = '#315bd6'
    x.fillText('F ' + v.f.toFixed(2) + 'N', 192, 220)
    x.fillStyle = '#68726d'
    x.font = '700 24px ui-monospace, Consolas, monospace'
    x.fillText('ρ ' + state.rho.toFixed(1) + ' / ' + state.liquid.toFixed(1), 192, 284)
    refs.scaleTex.needsUpdate = true
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var bench = new T.Mesh(new T.BoxGeometry(6.1, 0.16, 4.5), m(0xc9a16d, { roughness: 0.78 }))
    bench.position.y = 0.08
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)

    var tankW = 3.34, tankD = 2.52, tankH = 2.34
    var glassMat = new T.MeshStandardMaterial({ color: 0xd8eef1, roughness: 0.1, metalness: 0.02, transparent: true, opacity: 0.17, side: T.DoubleSide, depthWrite: false })
    var bottomMat = m(0x606e6b, { roughness: 0.42, metalness: 0.35 })
    var bottom = new T.Mesh(new T.BoxGeometry(tankW + 0.08, 0.11, tankD + 0.08), bottomMat)
    bottom.position.y = 0.215
    bottom.castShadow = true
    bottom.receiveShadow = true
    lab.scene.add(bottom)

    var sideFront = new T.Mesh(new T.BoxGeometry(tankW, tankH, 0.04), glassMat)
    sideFront.position.set(0, 0.26 + tankH / 2, tankD / 2)
    lab.scene.add(sideFront)
    var sideBack = sideFront.clone()
    sideBack.position.z = -tankD / 2
    lab.scene.add(sideBack)
    var sideL = new T.Mesh(new T.BoxGeometry(0.04, tankH, tankD), glassMat)
    sideL.position.set(-tankW / 2, 0.26 + tankH / 2, 0)
    lab.scene.add(sideL)
    var sideR = sideL.clone()
    sideR.position.x = tankW / 2
    lab.scene.add(sideR)
    var edgeMat = m(0x56635f, { roughness: 0.32, metalness: 0.58 })
    ;[-1, 1].forEach(function (sx) {
      ;[-1, 1].forEach(function (sz) {
        var post = new T.Mesh(new T.BoxGeometry(0.065, tankH + 0.06, 0.065), edgeMat)
        post.position.set(sx * tankW / 2, 0.26 + tankH / 2, sz * tankD / 2)
        post.castShadow = true
        lab.scene.add(post)
      })
      var topEdge = new T.Mesh(new T.BoxGeometry(tankW + 0.05, 0.065, 0.065), edgeMat)
      topEdge.position.set(0, 0.26 + tankH, sx * tankD / 2)
      lab.scene.add(topEdge)
      var sideEdge = new T.Mesh(new T.BoxGeometry(0.065, 0.065, tankD), edgeMat)
      sideEdge.position.set(sx * tankW / 2, 0.26 + tankH, 0)
      lab.scene.add(sideEdge)
    })

    var waterMat = new T.MeshStandardMaterial({ color: 0x4f9fbe, roughness: 0.2, transparent: true, opacity: 0.38, depthWrite: false })
    var water = new T.Mesh(new T.BoxGeometry(tankW - 0.12, WATER_TOP - WATER_BOTTOM, tankD - 0.12), waterMat)
    water.position.set(0, (WATER_TOP + WATER_BOTTOM) / 2, 0)
    lab.scene.add(water)
    var surface = new T.Mesh(new T.PlaneGeometry(tankW - 0.12, tankD - 0.12), new T.MeshBasicMaterial({ color: 0x8ed0e0, transparent: true, opacity: 0.24, side: T.DoubleSide, depthWrite: false }))
    surface.rotation.x = -Math.PI / 2
    surface.position.y = WATER_TOP + 0.004
    lab.scene.add(surface)

    // 物块
    var blockMat = m(0xd6a15d, { roughness: 0.56, metalness: 0.03 })
    var blockGroup = new T.Group()
    var blockMesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), blockMat)
    blockMesh.castShadow = true
    blockMesh.receiveShadow = true
    blockGroup.add(blockMesh)
    var blockEdge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: 0x3e4441, transparent: true, opacity: 0.48 }))
    blockGroup.add(blockEdge)
    blockGroup.position.set(0, state.blockY, 0)
    lab.scene.add(blockGroup)

    // 弹簧秤与支架
    var standMat = m(0x6e7a75, { roughness: 0.34, metalness: 0.62 })
    var standBase = new T.Mesh(new T.CylinderGeometry(0.36, 0.4, 0.12, 28), standMat)
    standBase.position.set(2.16, 0.22, -0.78)
    standBase.castShadow = true
    lab.scene.add(standBase)
    var pole = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 3.05, 14), standMat)
    pole.position.set(2.16, 1.73, -0.78)
    pole.castShadow = true
    lab.scene.add(pole)
    var arm = new T.Mesh(new T.BoxGeometry(2.2, 0.09, 0.09), standMat)
    arm.position.set(1.1, 3.24, -0.78)
    arm.castShadow = true
    lab.scene.add(arm)
    var hanger = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.55, 10), standMat)
    hanger.position.set(0.12, 2.94, -0.78)
    lab.scene.add(hanger)
    var scaleBody = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.68, 28), m(0xf1ecdf, { roughness: 0.45 }))
    scaleBody.position.set(0.12, 2.6, -0.78)
    scaleBody.castShadow = true
    lab.scene.add(scaleBody)
    var scaleCapTop = new T.Mesh(new T.CylinderGeometry(0.21, 0.21, 0.06, 24), standMat)
    scaleCapTop.position.set(0.12, 2.97, -0.78)
    lab.scene.add(scaleCapTop)
    var scaleCapBot = scaleCapTop.clone()
    scaleCapBot.position.y = 2.23
    lab.scene.add(scaleCapBot)
    var hook = new T.Mesh(new T.TorusGeometry(0.08, 0.022, 8, 20), standMat)
    hook.position.set(0.12, 2.09, -0.78)
    lab.scene.add(hook)

    var scaleCanvas = document.createElement('canvas')
    scaleCanvas.width = scaleCanvas.height = 384
    var scaleTex = new T.CanvasTexture(scaleCanvas)
    scaleTex.colorSpace = T.SRGBColorSpace
    var scaleFace = new T.Mesh(new T.CircleGeometry(0.23, 36), new T.MeshBasicMaterial({ map: scaleTex, toneMapped: false }))
    scaleFace.position.set(0.12, 2.65, -0.575)
    lab.scene.add(scaleFace)
    var scaleLabel = G.label('弹簧秤', { scale: [1.0, 0.32, 1] })
    scaleLabel.position.set(0.78, 3.1, -0.78)
    lab.scene.add(scaleLabel)

    var ropeGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(0.12, 2.02, -0.78), new T.Vector3(0, 1.8, 0)])
    var rope = new T.Line(ropeGeo, new T.LineBasicMaterial({ color: 0x4e5652 }))
    lab.scene.add(rope)

    // 受力箭头
    var gArrow = G.arrow(G.COLORS.red, { radius: 0.055 })
    gArrow.rotation.z = Math.PI
    lab.scene.add(gArrow)
    var fArrow = G.arrow(G.COLORS.blue, { radius: 0.055 })
    lab.scene.add(fArrow)
    var gLabel = G.label('重力 G', { scale: [1.08, 0.34, 1], fg: '#a13b29', border: 'rgba(197,74,52,.4)' })
    var fLabel = G.label('浮力 F', { scale: [1.08, 0.34, 1], fg: '#24449f', border: 'rgba(49,91,214,.4)' })
    lab.scene.add(gLabel, fLabel)

    var canvasEl = lab.renderer.domElement
    var ray = new T.Raycaster()
    var ndc = new T.Vector2()
    var down = null
    function hitsBlock(ev) {
      var r = canvasEl.getBoundingClientRect()
      ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1
      ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1
      ray.setFromCamera(ndc, lab.camera)
      return ray.intersectObject(blockGroup, true).length > 0
    }
    canvasEl.addEventListener('pointerdown', function (ev) { if (ev.button === 0) down = { x: ev.clientX, y: ev.clientY } })
    canvasEl.addEventListener('pointerup', function (ev) {
      if (!down || ev.button !== 0) return
      var moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y)
      down = null
      if (moved < 6 && hitsBlock(ev)) dropBlock()
    })
    canvasEl.addEventListener('pointermove', function (ev) { canvasEl.style.cursor = hitsBlock(ev) ? 'pointer' : '' })
    canvasEl.addEventListener('pointerleave', function () { canvasEl.style.cursor = '' })

    refs = {
      T: T, blockGroup: blockGroup, blockMat: blockMat, rope: rope, scaleCanvas: scaleCanvas, scaleTex: scaleTex,
      gArrow: gArrow, fArrow: fArrow, gLabel: gLabel, fLabel: fLabel,
      cWood: new T.Color(0xd6a15d), cStone: new T.Color(0x59625f)
    }
  }

  function dropBlock() {
    state.settled = false
    state.blockY = 2.72
    if (refs.blockGroup) refs.blockGroup.position.y = state.blockY
  }

  function output() {
    var v = forceValues()
    var s = blockSize()
    el.rhoOut.textContent = state.rho.toFixed(1) + ' g/cm³'
    el.volOut.textContent = state.vol + ' cm³'
    el.liquidOut.textContent = state.liquid.toFixed(1) + ' g/cm³'
    el.gOut.textContent = v.g.toFixed(2) + ' N'
    el.fOut.textContent = v.f.toFixed(2) + ' N'
    el.compareOut.textContent = state.rho.toFixed(1) + (state.rho < state.liquid - 0.05 ? ' < ' : state.rho > state.liquid + 0.05 ? ' > ' : ' = ') + state.liquid.toFixed(1)
    el.stateOut.textContent = v.st
    el.metric.textContent = v.f.toFixed(2)
    el.metricUnit.textContent = 'N'
    el.metricState.textContent = v.st + ' · ρ物 ' + state.rho.toFixed(1) + (state.rho < state.liquid ? ' < ' : state.rho > state.liquid ? ' > ' : ' = ') + 'ρ液 ' + state.liquid.toFixed(1)
    el.eq.textContent = 'G = ' + state.rho.toFixed(1) + ' × 9.8 × ' + state.vol + ' ÷ 1000 = ' + v.g.toFixed(2) + ' N；F = ' + state.liquid.toFixed(1) + ' × 9.8 × ' + state.vol + ' ÷ 1000 = ' + v.f.toFixed(2) + ' N → ' + v.st
    el.corner.textContent = v.st
    el.hud.textContent = '重力 G ' + v.g.toFixed(2) + ' N · 浮力 F ' + v.f.toFixed(3) + ' N'.replace('.000', '')
    el.hud.textContent = '重力 G ' + v.g.toFixed(2) + ' N · 浮力 F ' + v.f.toFixed(2) + ' N'
    el.hudDensity.textContent = 'ρ物 ' + state.rho.toFixed(1) + ' · ρ液 ' + state.liquid.toFixed(1)
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.rho) === state.rho && Number(btn.dataset.liquid) === state.liquid)
    })

    if (refs.blockMat) {
      refs.blockMat.color.copy(refs.cWood).lerp(refs.cStone, A.clamp((state.rho - 0.5) / 1.35, 0, 1))
      refs.blockGroup.scale.set(s, s, s)
      refs.gLabel.setText('G ' + v.g.toFixed(2) + ' N')
      refs.fLabel.setText('F ' + v.f.toFixed(2) + ' N')
      drawScaleFace(v)
    }
  }

  if (lab) {
    build()
    state.blockY = targetBlockY()
    if (refs.blockGroup) refs.blockGroup.position.y = state.blockY
    output()
    lab.addTick(function (dt, t) {
      if (!refs.blockGroup) return
      var v = forceValues()
      var s = blockSize()
      var targetY = targetBlockY()
      state.blockY += (targetY - state.blockY) * Math.min(1, dt * 3.8)
      var bob = v.st === '上浮' ? Math.sin(t * 1.8) * 0.022 : 0
      refs.blockGroup.position.set(0, state.blockY + bob, 0)

      var maxLen = 1.28
      var gLen = 0.28 + A.clamp(v.g / 0.05, 0, 1) * (maxLen - 0.28)
      var fLen = 0.28 + A.clamp(v.f / 0.05, 0, 1) * (maxLen - 0.28)
      refs.gArrow.position.set(s * 0.5 + 0.2, state.blockY + bob, s * 0.5 + 0.12)
      refs.gArrow.setLength(gLen)
      refs.fArrow.position.set(-s * 0.5 - 0.2, state.blockY + bob, s * 0.5 + 0.12)
      refs.fArrow.setLength(fLen)
      refs.gLabel.position.set(s * 0.5 + 0.2, state.blockY + bob - gLen - 0.12, s * 0.5 + 0.12)
      refs.fLabel.position.set(-s * 0.5 - 0.2, state.blockY + bob + fLen + 0.12, s * 0.5 + 0.12)

      var pts = [[0.12, 2.02, -0.78], [0, state.blockY + bob + s * 0.5, 0]]
      G.setLine(refs.rope, pts)
    })
  } else {
    output()
  }

  A.bindRange(el.rhoRange, function (v) { state.rho = Number(v.toFixed(1)); output(); dropBlock() })
  A.bindRange(el.volRange, function (v) { state.vol = v; output(); dropBlock() })
  A.bindRange(el.liquidRange, function (v) { state.liquid = Number(v.toFixed(1)); output(); dropBlock() })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.rho = Number(btn.dataset.rho)
      state.liquid = Number(btn.dataset.liquid)
      el.rhoRange.value = String(state.rho)
      el.liquidRange.value = String(state.liquid)
      output(); dropBlock()
    })
  })
  el.dropBtn.addEventListener('click', dropBlock)
})()
