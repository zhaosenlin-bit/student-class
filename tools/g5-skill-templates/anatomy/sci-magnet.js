(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { turns: 60, current: 1, sw: 1, core: 1 }
  var lab = G ? G.create($('#magnetHost'), {
    camera: [5.9, 4.1, 7.1],
    target: [0.1, 1.3, 0],
    minDistance: 4.9,
    maxDistance: 12.5,
    groundRadius: 5.8,
    groundColor: 0xeae5da,
    label: '电池、线圈、铁芯和回形针的三维电磁铁实验台，可拖动旋转，点击开关或线圈通断电'
  }) : null
  var refs = {}

  var el = {
    corner: $('#magnetCorner'), hud: $('#magnetHud'), hudCoil: $('#magnetHudCoil'), dot: $('#magnetDot'),
    switchBtn: $('#magnetSwitchBtn'), coreBtn: $('#magnetCoreBtn'),
    turnsRange: $('#magnetTurnsRange'), currentRange: $('#magnetCurrentRange'),
    turnsOut: $('#magnetTurnsOut'), currentOut: $('#magnetCurrentOut'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-turns]'),
    readTurns: $('#magnetReadTurns'), readCurrent: $('#magnetReadCurrent'), readCore: $('#magnetReadCore'),
    readForce: $('#magnetReadForce'), readClips: $('#magnetReadClips'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function coreFactor() { return state.core ? 1 : 0.35 }
  function strength() { return state.sw ? 0.02 * state.turns * state.current * coreFactor() : 0 }
  function clipCount() { return state.sw ? Math.max(0, Math.min(60, Math.round(strength() / 0.08))) : 0 }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var bench = new T.Mesh(new T.BoxGeometry(6.5, 0.16, 4.0), m(0xc9a16d, { roughness: 0.78 }))
    bench.position.y = 0.08
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)

    // 电池组
    var battery = new T.Group()
    battery.position.set(-2.05, 0.25, -0.42)
    var batteryBody = new T.Mesh(new T.BoxGeometry(1.36, 0.58, 0.92), m(0x39433f, { roughness: 0.44, metalness: 0.26 }))
    batteryBody.position.y = 0.31
    batteryBody.castShadow = true
    battery.add(batteryBody)
    var batteryBand = new T.Mesh(new T.BoxGeometry(1.4, 0.11, 0.96), m(0xd8b04e, { roughness: 0.34, metalness: 0.54 }))
    batteryBand.position.y = 0.43
    battery.add(batteryBand)
    ;[-0.34, 0.34].forEach(function (z) {
      var post = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.16, 14), m(0xb57632, { roughness: 0.3, metalness: 0.7 }))
      post.position.set(0.48, 0.62, z)
      battery.add(post)
    })
    var ledMat = new T.MeshStandardMaterial({ color: 0x58c97a, emissive: 0x39b765, emissiveIntensity: 1.5, roughness: 0.24 })
    var led = new T.Mesh(new T.SphereGeometry(0.09, 16, 12), ledMat)
    led.position.set(-0.34, 0.66, 0.1)
    battery.add(led)
    lab.scene.add(battery)
    var batteryLabel = G.label('电池组', { scale: [1.08, 0.34, 1] })
    batteryLabel.position.set(-2.05, 1.16, -0.42)
    lab.scene.add(batteryLabel)

    // 线圈与铁芯
    var coilGroup = new T.Group()
    coilGroup.position.set(0, 1.35, -0.1)
    var coilMat = m(0xc67a35, { roughness: 0.3, metalness: 0.66 })
    var coilRings = []
    for (var i = 0; i < 12; i++) {
      var ring = new T.Mesh(new T.TorusGeometry(0.24, 0.036, 10, 28), coilMat)
      ring.rotation.y = Math.PI / 2
      ring.position.x = -0.3 + i * 0.12
      ring.castShadow = true
      coilGroup.add(ring)
      coilRings.push(ring)
    }
    lab.scene.add(coilGroup)

    var coreGroup = new T.Group()
    var coreOn = { x: 0.45, y: 1.35, z: -0.1 }
    coreGroup.position.set(coreOn.x, coreOn.y, coreOn.z)
    var ironMat = m(0x9aa5a0, { roughness: 0.32, metalness: 0.74 })
    var rod = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 2.1, 22), ironMat)
    rod.rotation.z = Math.PI / 2
    rod.castShadow = true
    coreGroup.add(rod)
    var tip = new T.Mesh(new T.ConeGeometry(0.075, 0.28, 20), ironMat)
    tip.rotation.z = -Math.PI / 2
    tip.position.x = 1.19
    tip.castShadow = true
    coreGroup.add(tip)
    lab.scene.add(coreGroup)

    var coilLabel = G.label('线圈 60 匝', { scale: [1.35, 0.38, 1] })
    coilLabel.position.set(0.3, 1.93, -0.1)
    lab.scene.add(coilLabel)

    // 导线回路
    var wireMat = new T.LineBasicMaterial({ color: 0xc57b36, transparent: true, opacity: 0.92 })
    function wire(points) {
      var geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(points.length * 3), 3))
      var line = new T.Line(geo, wireMat)
      G.setLine(line, points)
      lab.scene.add(line)
      return line
    }
    wire([[-1.48, 0.84, -0.42], [-0.95, 1.14, -0.28], [-0.33, 1.35, -0.1]])
    wire([[0.99, 1.35, -0.1], [1.62, 1.0, 0.72], [2.15, 0.48, 1.05]])
    wire([[1.35, 0.39, 1.05], [0.45, 0.27, 1.55], [-1.22, 0.54, 0.68], [-1.65, 0.82, -0.12]])

    // 铜刀开关
    var switchGroup = new T.Group()
    switchGroup.position.set(1.75, 0.23, 1.05)
    var swBase = new T.Mesh(new T.BoxGeometry(1.32, 0.16, 0.7), m(0x2e3739, { roughness: 0.5, metalness: 0.18 }))
    swBase.position.y = 0.1
    swBase.castShadow = true
    switchGroup.add(swBase)
    ;[-0.42, 0.42].forEach(function (x) {
      var contact = new T.Mesh(new T.BoxGeometry(0.18, 0.18, 0.3), m(0xc58a3b, { metalness: 0.62, roughness: 0.28 }))
      contact.position.set(x, 0.25, 0)
      contact.castShadow = true
      switchGroup.add(contact)
      var post = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.12, 14), m(0x9a6b2b, { metalness: 0.62, roughness: 0.3 }))
      post.position.set(x, 0.38, 0)
      switchGroup.add(post)
    })
    var swLever = new T.Group()
    swLever.position.set(-0.42, 0.41, 0)
    var blade = new T.Mesh(new T.BoxGeometry(0.98, 0.075, 0.12), m(0xd39b47, { metalness: 0.68, roughness: 0.24 }))
    blade.position.x = 0.48
    blade.castShadow = true
    swLever.add(blade)
    var handle = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.3, 18), m(0xa93427, { roughness: 0.36 }))
    handle.rotation.x = Math.PI / 2
    handle.position.x = 0.98
    swLever.add(handle)
    switchGroup.add(swLever)
    lab.scene.add(switchGroup)
    var switchLabel = G.label('开关', { scale: [0.95, 0.32, 1] })
    switchLabel.position.set(1.75, 1.06, 1.05)
    lab.scene.add(switchLabel)

    // 磁力线与回形针
    var fieldRings = []
    for (var f = 0; f < 3; f++) {
      var fieldMat = new T.MeshBasicMaterial({ color: 0x315bd6, transparent: true, opacity: 0.2, depthWrite: false })
      var field = new T.Mesh(new T.TorusGeometry(0.4 + f * 0.16, 0.015, 6, 44), fieldMat)
      field.rotation.y = Math.PI / 2
      field.position.set(0.86 + f * 0.17, 1.35, -0.1)
      lab.scene.add(field)
      fieldRings.push(field)
    }

    var clipGroup = new T.Group()
    lab.scene.add(clipGroup)
    var clipMat = m(0xaeb8b3, { roughness: 0.26, metalness: 0.76 })
    var clips = []
    for (var c = 0; c < 60; c++) {
      var col = c % 10
      var row = Math.floor(c / 10)
      var clip = new T.Mesh(new T.TorusGeometry(0.058, 0.012, 6, 16, Math.PI * 1.66), clipMat)
      clip.position.set(1.54 + row * 0.045, 1.16 - row * 0.145, -0.46 + col * 0.102)
      clip.rotation.y = (col - 4.5) * 0.035
      clip.rotation.z = (c % 3 - 1) * 0.16
      clip.scale.set(0.72, 1.32, 1)
      clip.userData.baseY = clip.position.y
      clip.visible = false
      clipGroup.add(clip)
      clips.push(clip)
    }

    var forceLabel = G.label('F 1.20 N · 15 枚', { scale: [2.3, 0.5, 1], border: 'rgba(49,91,214,0.38)', fg: '#24449f' })
    forceLabel.position.set(0.55, 3.0, -0.1)
    lab.scene.add(forceLabel)

    var canvasEl = lab.renderer.domElement
    var ray = new T.Raycaster()
    var ndc = new T.Vector2()
    var down = null
    function hitsInteractive(ev) {
      var rect = canvasEl.getBoundingClientRect()
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      ray.setFromCamera(ndc, lab.camera)
      return ray.intersectObjects([switchGroup, coilGroup], true).length > 0
    }
    canvasEl.addEventListener('pointerdown', function (ev) { if (ev.button === 0) down = { x: ev.clientX, y: ev.clientY } })
    canvasEl.addEventListener('pointerup', function (ev) {
      if (!down || ev.button !== 0) return
      var moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y)
      down = null
      if (moved < 6 && hitsInteractive(ev)) toggleSwitch()
    })
    canvasEl.addEventListener('pointermove', function (ev) { canvasEl.style.cursor = hitsInteractive(ev) ? 'pointer' : '' })
    canvasEl.addEventListener('pointerleave', function () { canvasEl.style.cursor = '' })

    refs = {
      T: T, swLever: swLever, switchGroup: switchGroup, coilGroup: coilGroup, coilRings: coilRings,
      coreGroup: coreGroup, coreOn: coreOn, on: 1.5, fieldRings: fieldRings, clips: clips, clipGroup: clipGroup,
      coilLabel: coilLabel, forceLabel: forceLabel, ledMat: ledMat
    }
  }

  function output() {
    var f = strength()
    var clips = clipCount()
    var factor = coreFactor()
    el.turnsOut.textContent = state.turns + ' 匝'
    el.currentOut.textContent = state.current.toFixed(1) + ' A'
    el.readTurns.textContent = state.turns + ' 匝'
    el.readCurrent.textContent = state.current.toFixed(1) + ' A'
    el.readCore.textContent = state.core ? '有' : '无'
    el.readForce.textContent = f.toFixed(2) + ' N'
    el.readClips.textContent = clips + ' 枚'
    el.metric.textContent = f.toFixed(2)
    el.metricUnit.textContent = 'N'
    el.metricState.textContent = state.sw
      ? state.turns + ' 匝 × ' + state.current.toFixed(1) + ' A · ' + (state.core ? '有铁芯' : '无铁芯') + ' · 吸 ' + clips + ' 枚'
      : '开关断开 · 电磁铁没有磁性'
    el.eq.textContent = 'F = 0.02 × ' + state.turns + ' 匝 × ' + state.current.toFixed(1) + ' A × ' + factor.toFixed(2) + ' = ' + f.toFixed(2) + ' N；可吸起 ' + clips + ' 枚回形针'
    el.corner.textContent = !state.sw ? '开关断开 · 无磁性' : state.core ? '电路接通 · 有磁性' : '电路接通 · 无铁芯磁性弱'
    el.hud.textContent = '磁力 ' + f.toFixed(2) + ' N · 吸引 ' + clips + ' 枚'
    el.hudCoil.textContent = state.turns + ' 匝 · ' + state.current.toFixed(1) + ' A · ' + (state.core ? '有铁芯' : '无铁芯')
    el.switchBtn.textContent = state.sw ? '开关：闭合（点击断电）' : '开关：断开（点击接通）'
    el.switchBtn.setAttribute('aria-pressed', state.sw ? 'true' : 'false')
    el.coreBtn.textContent = state.core ? '铁芯：已插入（点击拔出）' : '铁芯：已拔出（点击插入）'
    el.coreBtn.setAttribute('aria-pressed', state.core ? 'true' : 'false')
    el.dot.classList.toggle('off', !state.sw)
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', state.sw === 1 && Number(btn.dataset.turns) === state.turns && Number(btn.dataset.current) === state.current && Number(btn.dataset.core) === state.core)
    })
    if (refs.coilRings) {
      var show = Math.max(2, Math.round(state.turns / 10))
      refs.coilRings.forEach(function (ring, i) { ring.visible = i < show })
      refs.clips.forEach(function (clip, i) { clip.visible = state.sw && i < clips })
      refs.coilLabel.setText('线圈 ' + state.turns + ' 匝')
      refs.forceLabel.setText('F ' + f.toFixed(2) + ' N · ' + clips + ' 枚')
    }
  }

  function toggleSwitch() {
    state.sw = state.sw ? 0 : 1
    output()
  }

  function setValues(turns, current, core) {
    state.turns = turns
    state.current = current
    state.core = core
    state.sw = 1
    el.turnsRange.value = String(turns)
    el.currentRange.value = String(current)
    output()
  }

  if (lab) {
    build()
    lab.addTick(function (dt, t) {
      if (!refs.swLever) return
      var leverTarget = state.sw ? 0 : 0.92
      refs.swLever.rotation.z += (leverTarget - refs.swLever.rotation.z) * Math.min(1, dt * 12)
      var cx = state.core ? refs.coreOn.x : 0.2
      var cy = state.core ? refs.coreOn.y : 0.62
      var cz = state.core ? refs.coreOn.z : 1.1
      refs.coreGroup.position.x += (cx - refs.coreGroup.position.x) * Math.min(1, dt * 7)
      refs.coreGroup.position.y += (cy - refs.coreGroup.position.y) * Math.min(1, dt * 7)
      refs.coreGroup.position.z += (cz - refs.coreGroup.position.z) * Math.min(1, dt * 7)
      var clipX = state.core ? 0 : -0.82
      var clipY = state.core ? 0 : 0.04
      refs.clipGroup.position.x += (clipX - refs.clipGroup.position.x) * Math.min(1, dt * 7)
      refs.clipGroup.position.y += (clipY - refs.clipGroup.position.y) * Math.min(1, dt * 7)

      var f = strength()
      refs.fieldRings.forEach(function (ring, i) {
        ring.visible = state.sw && f > 0.01
        if (!ring.visible) return
        var pulse = 0.5 + 0.5 * Math.sin(t * 3.1 + i * 1.2)
        ring.scale.setScalar(0.94 + pulse * 0.05 + Math.min(0.16, f * 0.03))
        ring.material.opacity = 0.1 + Math.min(0.25, f * 0.065) + pulse * 0.05
      })
      for (var i = 0; i < refs.clips.length; i++) {
        var clip = refs.clips[i]
        if (!clip.visible) continue
        clip.position.y = clip.userData.baseY + Math.sin(t * 4 + i * 0.62) * 0.004
        clip.rotation.z += Math.sin(t * 2.5 + i) * 0.0008
      }
      refs.ledMat.emissiveIntensity = state.sw ? 1.25 + Math.sin(t * 4.2) * 0.25 : 0.02
    })
  }

  el.switchBtn.addEventListener('click', toggleSwitch)
  el.coreBtn.addEventListener('click', function () { state.core = state.core ? 0 : 1; output() })
  A.bindRange(el.turnsRange, function (v) { state.turns = v; output() })
  A.bindRange(el.currentRange, function (v) { state.current = v; output() })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setValues(Number(btn.dataset.turns), Number(btn.dataset.current), Number(btn.dataset.core))
    })
  })

  output()
})()
