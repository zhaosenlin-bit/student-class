(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { freq: 256, amp: 60, pulse: 1 }
  var lab = G ? G.create($('#soundHost'), {
    camera: [5.7, 4.3, 6.8],
    target: [0, 1.55, 0],
    minDistance: 4.8,
    maxDistance: 12,
    groundRadius: 5.4,
    groundColor: 0xeae5da,
    label: '音叉、拾音器和声波的三维实验台，可拖动旋转，点击音叉重新敲击'
  }) : null
  var refs = {}

  var el = {
    corner: $('#soundCorner'), hud: $('#soundHud'), hudAmp: $('#soundHudAmp'),
    strikeBtn: $('#soundStrikeBtn'), freqRange: $('#soundFreqRange'), ampRange: $('#soundAmpRange'),
    freqOut: $('#soundFreqOut'), ampOut: $('#soundAmpOut'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-freq]'),
    readFreq: $('#soundReadFreq'), readTimes: $('#soundReadTimes'), readPeriod: $('#soundReadPeriod'),
    readAmp: $('#soundReadAmp'), readDb: $('#soundReadDb'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function ampMm() { return state.amp * 1.2 / 100 }
  function loudness() { return 50 + state.amp * 0.3 }
  function pitchName() { return state.freq < 180 ? '低音' : state.freq < 360 ? '中音' : '高音' }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
    else ctx.rect(x, y, w, h)
  }

  function drawMeter() {
    if (!refs.meterCanvas) return
    var c = refs.meterCanvas
    var x = c.getContext('2d')
    var db = loudness()
    var mm = ampMm()
    x.clearRect(0, 0, 512, 400)
    x.fillStyle = '#f8f3e6'
    roundRect(x, 8, 8, 496, 384, 26)
    x.fill()
    x.strokeStyle = '#343f42'
    x.lineWidth = 10
    x.stroke()
    x.fillStyle = '#283234'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '800 31px "Microsoft YaHei UI", sans-serif'
    x.fillText('声级 · 频率表', 256, 48)
    x.font = '800 62px ui-monospace, Consolas, monospace'
    x.fillStyle = '#315bd6'
    x.fillText(state.freq + ' Hz', 256, 130)
    x.font = '800 54px ui-monospace, Consolas, monospace'
    x.fillStyle = '#18714c'
    x.fillText(db.toFixed(1) + ' dB', 256, 208)
    var baseX = 68, baseY = 340, barW = 28, gap = 12
    for (var i = 0; i < 10; i++) {
      var on = state.amp >= (i + 1) * 10
      var h = 24 + i * 7
      x.fillStyle = on ? (i > 6 ? '#c54a34' : '#315bd6') : '#d8d2c4'
      roundRect(x, baseX + i * (barW + gap), baseY - h, barW, h, 8)
      x.fill()
    }
    x.fillStyle = '#657069'
    x.font = '700 24px "Microsoft YaHei UI", sans-serif'
    x.fillText('振幅 ' + mm.toFixed(2) + ' mm', 256, 366)
    refs.meterTex.needsUpdate = true
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var bench = new T.Mesh(new T.BoxGeometry(6.3, 0.16, 3.9), m(0xc9a16d, { roughness: 0.78 }))
    bench.position.y = 0.08
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)

    var resonator = new T.Mesh(new T.BoxGeometry(2.65, 0.22, 0.82), m(0xa87542, { roughness: 0.68 }))
    resonator.position.set(-1.05, 0.28, 0)
    resonator.castShadow = true
    resonator.receiveShadow = true
    lab.scene.add(resonator)
    var resonatorTop = new T.Mesh(new T.BoxGeometry(2.45, 0.035, 0.68), m(0xd7b481, { roughness: 0.72 }))
    resonatorTop.position.set(-1.05, 0.405, 0)
    lab.scene.add(resonatorTop)

    var fork = new T.Group()
    fork.position.set(-1.05, 0.42, 0)
    var metal = m(0xc8d0cb, { roughness: 0.25, metalness: 0.76 })
    var handle = new T.Mesh(new T.CylinderGeometry(0.085, 0.1, 0.78, 22), metal)
    handle.position.y = 0.39
    handle.castShadow = true
    fork.add(handle)
    var crossbar = new T.Mesh(new T.BoxGeometry(0.74, 0.18, 0.25), metal)
    crossbar.position.y = 0.86
    crossbar.castShadow = true
    fork.add(crossbar)
    var leftProng = new T.Mesh(new T.CylinderGeometry(0.09, 0.1, 1.2, 20), metal)
    leftProng.position.set(-0.27, 1.48, 0)
    leftProng.castShadow = true
    fork.add(leftProng)
    var rightProng = new T.Mesh(new T.CylinderGeometry(0.09, 0.1, 1.2, 20), metal)
    rightProng.position.set(0.27, 1.48, 0)
    rightProng.castShadow = true
    fork.add(rightProng)
    lab.scene.add(fork)

    var mallet = new T.Group()
    mallet.position.set(-2.1, 0.34, 0.9)
    mallet.rotation.z = -0.34
    var stick = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 0.92, 12), m(0x8b623e, { roughness: 0.7 }))
    stick.position.y = 0.46
    stick.castShadow = true
    mallet.add(stick)
    var head = new T.Mesh(new T.SphereGeometry(0.13, 18, 14), m(0x3d4542, { roughness: 0.86 }))
    head.position.y = 0.96
    head.castShadow = true
    mallet.add(head)
    lab.scene.add(mallet)

    var meter = new T.Group()
    meter.position.set(1.55, 0.27, -0.92)
    var meterBody = new T.Mesh(new T.BoxGeometry(1.36, 1.64, 0.34), m(0x39433f, { roughness: 0.42, metalness: 0.26 }))
    meterBody.position.y = 0.86
    meterBody.castShadow = true
    meter.add(meterBody)
    var meterFoot = new T.Mesh(new T.BoxGeometry(1.5, 0.14, 0.48), m(0x58635e, { roughness: 0.42, metalness: 0.3 }))
    meterFoot.position.y = 0.09
    meter.add(meterFoot)
    var meterCanvas = document.createElement('canvas')
    meterCanvas.width = 512
    meterCanvas.height = 400
    var meterTex = new T.CanvasTexture(meterCanvas)
    meterTex.colorSpace = T.SRGBColorSpace
    var meterFace = new T.Mesh(new T.PlaneGeometry(1.12, 1.0), new T.MeshBasicMaterial({ map: meterTex, toneMapped: false }))
    meterFace.position.set(0, 0.94, 0.176)
    meter.add(meterFace)
    lab.scene.add(meter)
    var meterLabel = G.label('声级表', { scale: [1.12, 0.34, 1] })
    meterLabel.position.set(1.55, 2.15, -0.92)
    lab.scene.add(meterLabel)

    var mic = new T.Group()
    mic.position.set(0.35, 0.27, 0.58)
    var micBase = new T.Mesh(new T.CylinderGeometry(0.23, 0.27, 0.09, 24), m(0x5f6b66, { roughness: 0.38, metalness: 0.42 }))
    micBase.position.y = 0.045
    mic.add(micBase)
    var micPost = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 0.68, 12), m(0x7a8580, { roughness: 0.36, metalness: 0.5 }))
    micPost.position.y = 0.39
    mic.add(micPost)
    var micHead = new T.Mesh(new T.SphereGeometry(0.2, 20, 16), m(0x3b4541, { roughness: 0.76 }))
    micHead.position.y = 0.82
    micHead.scale.x = 1.25
    mic.add(micHead)
    lab.scene.add(mic)
    var micLabel = G.label('拾音器', { scale: [1.05, 0.33, 1] })
    micLabel.position.set(0.35, 1.48, 0.58)
    lab.scene.add(micLabel)

    var ringMat = new T.MeshBasicMaterial({ color: 0x315bd6, transparent: true, opacity: 0.17, depthWrite: false })
    var rings = []
    for (var r = 0; r < 3; r++) {
      var ring = new T.Mesh(new T.TorusGeometry(0.58 + r * 0.24, 0.013, 6, 52), ringMat.clone())
      ring.position.set(-1.05, 1.82, 0.08)
      lab.scene.add(ring)
      rings.push(ring)
    }

    var dotMat = m(0x315bd6, { roughness: 0.34, emissive: 0x315bd6, emissiveIntensity: 0.14 })
    var waveDots = []
    for (var i = 0; i < 38; i++) {
      var d = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), dotMat)
      d.position.set(i * 0.063, 2.3, 0.48)
      lab.scene.add(d)
      waveDots.push(d)
    }
    var waveLabel = G.label('f 256 Hz · A 0.72 mm', { scale: [2.25, 0.5, 1], border: 'rgba(49,91,214,0.38)', fg: '#24449f' })
    waveLabel.position.set(1.18, 3.02, 0.4)
    lab.scene.add(waveLabel)

    var forkLabel = G.label('音叉', { scale: [0.92, 0.32, 1] })
    forkLabel.position.set(-1.96, 1.35, 0.62)
    lab.scene.add(forkLabel)

    var canvasEl = lab.renderer.domElement
    var ray = new T.Raycaster()
    var ndc = new T.Vector2()
    var down = null
    function hitsFork(ev) {
      var rect = canvasEl.getBoundingClientRect()
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      ray.setFromCamera(ndc, lab.camera)
      return ray.intersectObject(fork, true).length > 0
    }
    canvasEl.addEventListener('pointerdown', function (ev) { if (ev.button === 0) down = { x: ev.clientX, y: ev.clientY } })
    canvasEl.addEventListener('pointerup', function (ev) {
      if (!down || ev.button !== 0) return
      var moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y)
      down = null
      if (moved < 6 && hitsFork(ev)) strike()
    })
    canvasEl.addEventListener('pointermove', function (ev) { canvasEl.style.cursor = hitsFork(ev) ? 'pointer' : '' })
    canvasEl.addEventListener('pointerleave', function () { canvasEl.style.cursor = '' })

    refs = {
      T: T, fork: fork, leftProng: leftProng, rightProng: rightProng, rings: rings,
      waveDots: waveDots, waveLabel: waveLabel, meterCanvas: meterCanvas, meterTex: meterTex
    }
    drawMeter()
  }

  function output() {
    var mm = ampMm()
    var db = loudness()
    var period = 1000 / state.freq
    el.freqOut.textContent = state.freq + ' Hz'
    el.ampOut.textContent = state.amp + ' %'
    el.readFreq.textContent = state.freq + ' Hz'
    el.readTimes.textContent = state.freq + ' 次'
    el.readPeriod.textContent = period.toFixed(2) + ' ms'
    el.readAmp.textContent = mm.toFixed(2) + ' mm'
    el.readDb.textContent = db.toFixed(1) + ' dB'
    el.metric.textContent = String(state.freq)
    el.metricUnit.textContent = 'Hz'
    el.metricState.textContent = pitchName() + ' · 振幅 ' + mm.toFixed(2) + ' mm · ' + db.toFixed(1) + ' dB'
    el.eq.textContent = 'f = ' + state.freq + ' Hz，每秒振动 ' + state.freq + ' 次，周期 T = 1 ÷ ' + state.freq + ' = ' + period.toFixed(2) + ' ms；响度 ≈ 50 + 0.3 × ' + state.amp + ' = ' + db.toFixed(1) + ' dB'
    el.corner.textContent = pitchName() + ' · 音叉正在振动'
    el.hud.textContent = '频率 ' + state.freq + ' Hz · 响度 ' + db.toFixed(1) + ' dB'
    el.hudAmp.textContent = '振幅 ' + mm.toFixed(2) + ' mm'
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.freq) === state.freq && Number(btn.dataset.amp) === state.amp)
    })
    if (refs.waveLabel) refs.waveLabel.setText('f ' + state.freq + ' Hz · A ' + mm.toFixed(2) + ' mm')
    drawMeter()
  }

  function strike() {
    state.pulse = 1.75
    output()
  }

  if (lab) {
    build()
    lab.addTick(function (dt, t) {
      if (!refs.fork) return
      state.pulse += (1 - state.pulse) * Math.min(1, dt * 2.5)
      var mm = ampMm()
      var speed = Math.min(62, 12 + state.freq * 0.045)
      var osc = Math.sin(t * speed) * (0.008 + mm * 0.018) * state.pulse
      refs.leftProng.position.x = -0.27 - osc
      refs.rightProng.position.x = 0.27 + osc
      for (var i = 0; i < refs.waveDots.length; i++) {
        var x = i * 0.063
        var y = Math.sin(i * 0.58 - t * (3.2 + state.freq / 34)) * (0.03 + mm * 0.28) * state.pulse
        refs.waveDots[i].position.set(x, 2.3 + y, 0.48)
      }
      for (var r = 0; r < refs.rings.length; r++) {
        var ring = refs.rings[r]
        var wave = 0.5 + 0.5 * Math.sin(t * 2.6 - r * 1.1)
        ring.scale.setScalar(1 + wave * 0.07)
        ring.material.opacity = (0.1 + wave * 0.16) * Math.min(1.25, state.pulse)
      }
    })
  }

  A.bindRange(el.freqRange, function (v) { state.freq = v; output() })
  A.bindRange(el.ampRange, function (v) { state.amp = v; output() })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.freq = Number(btn.dataset.freq)
      state.amp = Number(btn.dataset.amp)
      el.freqRange.value = String(state.freq)
      el.ampRange.value = String(state.amp)
      state.pulse = 1.75
      output()
    })
  })
  el.strikeBtn.addEventListener('click', strike)

  output()
})()
