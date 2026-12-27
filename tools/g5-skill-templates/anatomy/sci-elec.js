(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { volt: 4.5, res: 3, sw: 1 }
  var lab = G ? G.create($('#elecHost'), {
    camera: [4.9, 3.8, 5.9],
    target: [0, 0.78, 0],
    minDistance: 4.3,
    maxDistance: 10.5,
    groundRadius: 5.4,
    groundColor: 0xeae5da,
    label: '简单电路三维模型，可拖动旋转，点击开关切换通断'
  }) : null
  var sceneRefs = {}

  var el = {
    corner: $('#elecCorner'), hud: $('#elecHud'), hudUR: $('#elecHudUR'), dot: $('#elecDot'),
    switchBtn: $('#elecSwitchBtn'), voltRange: $('#elecVoltRange'), resRange: $('#elecResRange'),
    voltOut: $('#elecVoltOut'), resOut: $('#elecResOut'), presetBtns: A.$$('.a-preset-row .a-btn[data-volt]'), resetBtn: $('#elecResetBtn'),
    readVolt: $('#elecReadVolt'), readRes: $('#elecReadRes'), readI: $('#elecReadI'), readP: $('#elecReadP'), readBright: $('#elecReadBright'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
    else ctx.rect(x, y, w, h)
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material
    var C = G.COLORS

    var bench = new T.Mesh(new T.BoxGeometry(6.35, 0.18, 4.15), m(0xc9a16d, { roughness: 0.76 }))
    bench.position.y = 0.11
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)
    var matInset = new T.Mesh(new T.BoxGeometry(6.02, 0.035, 3.82), m(0xe2c89a, { roughness: 0.88 }))
    matInset.position.y = 0.215
    matInset.receiveShadow = true
    lab.scene.add(matInset)

    // 导线回路
    var wirePts = [
      [-2.74, 0.3, -0.86], [-2.82, 0.3, 0.22], [-2.5, 0.3, 1.25], [-1.25, 0.3, 1.72],
      [0.5, 0.3, 1.78], [2.42, 0.3, 1.48], [2.82, 0.3, 0.5], [2.82, 0.3, -0.72],
      [2.25, 0.3, -1.48], [0.85, 0.3, -1.88], [-0.85, 0.3, -1.88], [-2.15, 0.3, -1.55]
    ].map(function (p) { return new T.Vector3(p[0], p[1], p[2]) })
    var loopCurve = new T.CatmullRomCurve3(wirePts, true, 'catmullrom', 0.18)
    var wire = new T.Mesh(new T.TubeGeometry(loopCurve, 240, 0.046, 10, true), m(0xb45f43, { roughness: 0.42, metalness: 0.22 }))
    wire.castShadow = true
    lab.scene.add(wire)

    // 电池组
    var battery = new T.Group()
    battery.position.set(-1.85, 0.25, -1.05)
    var tray = new T.Mesh(new T.BoxGeometry(1.25, 0.12, 1.1), m(0x353d42, { roughness: 0.5, metalness: 0.25 }))
    tray.position.y = 0.08
    tray.castShadow = true
    battery.add(tray)
    ;[-0.31, 0.31].forEach(function (x, i) {
      var cell = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.96, 28), m(i ? 0x315b6d : 0x3c6b7e, { roughness: 0.42 }))
      cell.rotation.x = Math.PI / 2
      cell.position.set(x, 0.34, 0)
      cell.castShadow = true
      battery.add(cell)
      var cap = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.08, 20), m(0xd69d4c, { metalness: 0.55, roughness: 0.33 }))
      cap.rotation.x = Math.PI / 2
      cap.position.set(x, 0.34, 0.52)
      battery.add(cap)
    })
    lab.scene.add(battery)
    var bLabel = G.label('电池 U', { scale: [1.12, 0.34, 1] })
    bLabel.position.set(-1.85, 1.34, -1.05)
    lab.scene.add(bLabel)

    // 小灯泡
    var bulb = new T.Group()
    bulb.position.set(-0.25, 0.24, 1.12)
    var bulbBase = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 0.26, 28), m(0x434b50, { roughness: 0.42, metalness: 0.35 }))
    bulbBase.position.y = 0.14
    bulbBase.castShadow = true
    bulb.add(bulbBase)
    var screw = new T.Mesh(new T.CylinderGeometry(0.17, 0.2, 0.27, 24), m(0xbdc3bd, { roughness: 0.3, metalness: 0.72 }))
    screw.position.y = 0.41
    bulb.add(screw)
    var bulbMat = new T.MeshStandardMaterial({ color: 0xfff1b8, roughness: 0.08, metalness: 0.02, transparent: true, opacity: 0.66, emissive: 0xffbd3d, emissiveIntensity: 0.1, depthWrite: false })
    var glass = new T.Mesh(new T.SphereGeometry(0.34, 28, 20), bulbMat)
    glass.position.y = 0.86
    glass.scale.y = 1.15
    glass.castShadow = true
    bulb.add(glass)
    var filament = new T.Mesh(new T.TorusGeometry(0.09, 0.022, 8, 20), new T.MeshBasicMaterial({ color: 0xffc447 }))
    filament.position.y = 0.84
    filament.rotation.x = Math.PI / 2
    bulb.add(filament)
    var bulbLight = new T.PointLight(0xffc55a, 0, 4.2, 1.8)
    bulbLight.position.set(0, 0.86, 0)
    bulb.add(bulbLight)
    lab.scene.add(bulb)
    var bulbLabel = G.label('小灯泡', { scale: [1.08, 0.34, 1] })
    bulbLabel.position.set(-0.25, 1.82, 1.12)
    lab.scene.add(bulbLabel)

    // 电阻
    var resistor = new T.Group()
    resistor.position.set(1.95, 0.25, -1.02)
    var body = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.92, 24), m(0xe8ddc6, { roughness: 0.75 }))
    body.rotation.z = Math.PI / 2
    body.position.y = 0.28
    body.castShadow = true
    resistor.add(body)
    ;[[-0.3, 0x5a3b27], [-0.1, 0x1e2022], [0.1, 0xb63e36], [0.32, 0xc7a14c]].forEach(function (band) {
      var ring = new T.Mesh(new T.TorusGeometry(0.185, 0.025, 8, 24), m(band[1], { roughness: 0.55 }))
      ring.rotation.y = Math.PI / 2
      ring.position.set(band[0], 0.28, 0)
      resistor.add(ring)
    })
    ;[-0.56, 0.56].forEach(function (x) {
      var leg = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.36, 10), m(0xaeb5b2, { metalness: 0.72, roughness: 0.3 }))
      leg.rotation.z = Math.PI / 2
      leg.position.set(x, 0.28, 0)
      resistor.add(leg)
    })
    lab.scene.add(resistor)
    var rLabel = G.label('电阻 R', { scale: [1.12, 0.34, 1] })
    rLabel.position.set(1.95, 1.18, -1.02)
    lab.scene.add(rLabel)

    // 铜刀开关
    var switchGroup = new T.Group()
    switchGroup.position.set(1.72, 0.25, 1.1)
    var swBase = new T.Mesh(new T.BoxGeometry(1.34, 0.16, 0.7), m(0x2e3739, { roughness: 0.5, metalness: 0.18 }))
    swBase.position.y = 0.1
    swBase.castShadow = true
    switchGroup.add(swBase)
    ;[-0.42, 0.42].forEach(function (x) {
      var contact = new T.Mesh(new T.BoxGeometry(0.18, 0.18, 0.30), m(0xc58a3b, { metalness: 0.62, roughness: 0.28 }))
      contact.position.set(x, 0.25, 0)
      contact.castShadow = true
      switchGroup.add(contact)
      var post = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.12, 14), m(0x9a6b2b, { metalness: 0.62, roughness: 0.3 }))
      post.position.set(x, 0.38, 0)
      switchGroup.add(post)
    })
    var lever = new T.Group()
    lever.position.set(-0.42, 0.41, 0)
    var blade = new T.Mesh(new T.BoxGeometry(0.98, 0.075, 0.12), m(0xd39b47, { metalness: 0.68, roughness: 0.24 }))
    blade.position.x = 0.48
    blade.castShadow = true
    lever.add(blade)
    var handle = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.3, 18), m(0xa93427, { roughness: 0.36 }))
    handle.rotation.x = Math.PI / 2
    handle.position.x = 0.98
    lever.add(handle)
    switchGroup.add(lever)
    lab.scene.add(switchGroup)
    var swLabel = G.label('开关', { scale: [0.95, 0.32, 1] })
    swLabel.position.set(1.72, 1.06, 1.1)
    lab.scene.add(swLabel)

    // 电流表
    var meter = new T.Group()
    meter.position.set(0.25, 0.25, -1.38)
    var meterBox = new T.Mesh(new T.BoxGeometry(1.35, 0.94, 0.2), m(0x323a3c, { roughness: 0.46, metalness: 0.22 }))
    meterBox.position.y = 0.64
    meterBox.castShadow = true
    meter.add(meterBox)
    ;[-0.38, 0.38].forEach(function (x) {
      var term = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.15, 14), m(0xc28b3b, { metalness: 0.64, roughness: 0.3 }))
      term.position.set(x, 0.14, 0.16)
      term.rotation.x = Math.PI / 2
      meter.add(term)
    })
    var canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 360
    var tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    var face = new T.Mesh(new T.PlaneGeometry(1.16, 0.78), new T.MeshBasicMaterial({ map: tex, toneMapped: false }))
    face.position.set(0, 0.67, 0.108)
    meter.add(face)
    lab.scene.add(meter)
    var meterLabel = G.label('电流表 A', { scale: [1.08, 0.34, 1] })
    meterLabel.position.set(0.25, 1.46, -1.38)
    lab.scene.add(meterLabel)

    // 电流流动小光点
    var dotMat = new T.MeshBasicMaterial({ color: 0xffd766, toneMapped: false })
    var dots = []
    for (var n = 0; n < 10; n++) {
      var d = new T.Mesh(new T.SphereGeometry(0.062, 12, 10), dotMat)
      d.visible = false
      lab.scene.add(d)
      dots.push({ mesh: d, offset: n / 10 })
    }

    // 点击开关
    var canvasEl = lab.renderer.domElement
    var ray = new T.Raycaster()
    var ndc = new T.Vector2()
    var down = null
    var hoverAt = 0
    function hits(ev) {
      var r = canvasEl.getBoundingClientRect()
      ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1
      ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1
      ray.setFromCamera(ndc, lab.camera)
      return ray.intersectObject(switchGroup, true).length > 0
    }
    canvasEl.addEventListener('pointerdown', function (ev) { if (ev.button === 0) down = { x: ev.clientX, y: ev.clientY } })
    canvasEl.addEventListener('pointerup', function (ev) {
      if (!down || ev.button !== 0) return
      var moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y)
      down = null
      if (moved < 6 && hits(ev)) toggleSwitch()
    })
    canvasEl.addEventListener('pointermove', function (ev) {
      var now = performance.now()
      if (now - hoverAt < 70) return
      hoverAt = now
      canvasEl.style.cursor = hits(ev) ? 'pointer' : ''
    })
    canvasEl.addEventListener('pointerleave', function () { canvasEl.style.cursor = '' })

    sceneRefs = {
      T: T, lever: lever, bulbMat: bulbMat, bulbLight: bulbLight, loopCurve: loopCurve, dots: dots,
      canvas: canvas, tex: tex, dotMat: dotMat
    }
    drawMeter(0)
  }

  function drawMeter(I) {
    if (!sceneRefs.canvas) return
    var c = sceneRefs.canvas
    var x = c.getContext('2d')
    x.clearRect(0, 0, 512, 360)
    x.fillStyle = '#f8f3e6'
    roundRect(x, 8, 8, 496, 344, 26)
    x.fill()
    x.strokeStyle = '#343f42'
    x.lineWidth = 10
    x.stroke()
    x.fillStyle = '#2a3335'
    x.font = '800 34px "Microsoft YaHei UI", sans-serif'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillText('电流表  A', 256, 48)
    var cx = 256, cy = 268, r = 164
    x.strokeStyle = '#69716d'
    x.lineWidth = 4
    x.beginPath()
    x.arc(cx, cy, r, Math.PI, Math.PI * 2)
    x.stroke()
    for (var k = 0; k <= 9; k++) {
      var a = Math.PI + (k / 9) * Math.PI
      var r0 = k % 3 === 0 ? r - 22 : r - 13
      x.strokeStyle = k >= 7 ? '#c54a34' : '#58615d'
      x.lineWidth = k % 3 === 0 ? 5 : 3
      x.beginPath()
      x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
      x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      x.stroke()
      if (k % 3 === 0) {
        x.fillStyle = k >= 6 ? '#c54a34' : '#47514d'
        x.font = '700 24px ui-monospace, Consolas, monospace'
        x.fillText(String(k), cx + Math.cos(a) * (r - 48), cy + Math.sin(a) * (r - 48) - 3)
      }
    }
    var na = Math.PI + (A.clamp(I, 0, 9) / 9) * Math.PI
    x.strokeStyle = '#c54a34'
    x.lineWidth = 8
    x.lineCap = 'round'
    x.beginPath()
    x.moveTo(cx, cy)
    x.lineTo(cx + Math.cos(na) * (r - 30), cy + Math.sin(na) * (r - 30))
    x.stroke()
    x.fillStyle = '#283133'
    x.beginPath()
    x.arc(cx, cy, 13, 0, Math.PI * 2)
    x.fill()
    x.fillStyle = '#18211c'
    x.font = '800 38px ui-monospace, Consolas, monospace'
    x.fillText(I.toFixed(2) + ' A', 256, 322)
    sceneRefs.tex.needsUpdate = true
  }

  function output() {
    var I = state.sw ? state.volt / state.res : 0
    var P = I * I * state.res
    var bright = Math.min(100, P / 9 * 100)
    el.voltOut.textContent = A.fmt(state.volt, 1) + ' V'
    el.resOut.textContent = state.res + ' Ω'
    el.readVolt.textContent = A.fmt(state.volt, 1) + ' V'
    el.readRes.textContent = state.res + ' Ω'
    el.readI.textContent = I.toFixed(2) + ' A'
    el.readP.textContent = P.toFixed(2) + ' W'
    el.readBright.textContent = A.fmt(bright, 1) + '%'
    el.metric.textContent = I.toFixed(2)
    el.metricUnit.textContent = 'A'
    el.metricState.textContent = state.sw ? '电路闭合 · 灯泡亮度 ' + A.fmt(bright, 1) + '%' : '开关断开 · 电流为 0'
    el.eq.textContent = 'I = U ÷ R = ' + A.fmt(state.volt, 1) + ' V ÷ ' + state.res + ' Ω = ' + I.toFixed(2) + ' A；P = I²R = ' + P.toFixed(2) + ' W'
    el.switchBtn.textContent = state.sw ? '开关：闭合（点击断开）' : '开关：断开（点击闭合）'
    el.switchBtn.setAttribute('aria-pressed', state.sw ? 'true' : 'false')
    el.switchBtn.classList.toggle('active', !!state.sw)
    el.corner.textContent = state.sw ? '开关闭合' : '开关断开'
    el.hud.textContent = state.sw ? '电流 ' + I.toFixed(2) + ' A · 亮度 ' + A.fmt(bright, 1) + '%' : '电路断开 · 灯泡熄灭'
    el.hudUR.textContent = 'U ' + A.fmt(state.volt, 1) + ' V · R ' + state.res + ' Ω'
    el.dot.classList.toggle('off', !state.sw)
    el.presetBtns.forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.volt) === state.volt && Number(b.dataset.res) === state.res)
    })

    if (sceneRefs.bulbMat) {
      sceneRefs.bulbMat.emissiveIntensity = state.sw ? 0.1 + (bright / 100) * 2.9 : 0.01
      sceneRefs.bulbMat.opacity = state.sw ? 0.56 + (bright / 100) * 0.22 : 0.48
      sceneRefs.bulbLight.intensity = state.sw ? 0.2 + (bright / 100) * 4.0 : 0
      sceneRefs.dots.forEach(function (d) { d.mesh.visible = !!state.sw })
      drawMeter(I)
    }
  }

  function toggleSwitch() {
    state.sw = state.sw ? 0 : 1
    output()
  }

  function setValues(v, r, sw) {
    state.volt = v
    state.res = r
    if (sw !== undefined) state.sw = sw
    el.voltRange.value = String(v)
    el.resRange.value = String(r)
    output()
  }

  if (lab) {
    build()
    lab.addTick(function (dt, t) {
      if (!sceneRefs.lever) return
      var target = state.sw ? 0 : 0.92
      sceneRefs.lever.rotation.z += (target - sceneRefs.lever.rotation.z) * Math.min(1, dt * 12)
      if (state.sw) {
        for (var n = 0; n < sceneRefs.dots.length; n++) {
          var d = sceneRefs.dots[n]
          var p = sceneRefs.loopCurve.getPointAt((t * 0.13 + d.offset) % 1)
          d.mesh.position.set(p.x, p.y + 0.19, p.z)
        }
      }
    })
  }

  el.switchBtn.addEventListener('click', toggleSwitch)
  A.bindRange(el.voltRange, function (v) { state.volt = v; output() })
  A.bindRange(el.resRange, function (v) { state.res = v; output() })
  el.presetBtns.forEach(function (b) { b.addEventListener('click', function () { setValues(Number(b.dataset.volt), Number(b.dataset.res), 1) }) })
  el.resetBtn.addEventListener('click', function () { setValues(4.5, 3, 1) })

  output()
})()
