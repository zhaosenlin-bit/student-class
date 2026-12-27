(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { power: 3, mins: 4, displayTemp: 48.8 }
  var lab = G ? G.create($('#heatHost'), {
    camera: [5.1, 3.7, 6.1],
    target: [0, 1.55, 0],
    minDistance: 4.5,
    maxDistance: 11,
    groundRadius: 5.2,
    groundColor: 0xeae5da,
    label: '酒精灯加热烧杯的三维实验装置，可拖动旋转'
  }) : null
  var refs = {}

  var el = {
    corner: $('#heatCorner'), hud: $('#heatHud'), hudPower: $('#heatHudPower'),
    runBtn: $('#heatRunBtn'), powerRange: $('#heatPowerRange'), minsRange: $('#heatMinsRange'),
    powerOut: $('#heatPowerOut'), minsOut: $('#heatMinsOut'), presetBtns: A.$$('.a-preset-row .a-btn[data-power]'),
    riseOut: $('#heatRiseOut'), liquidOut: $('#heatLiquidOut'), stateOut: $('#heatStateOut'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var bench = new T.Mesh(new T.BoxGeometry(5.7, 0.16, 3.7), m(0xc9a16d, { roughness: 0.78 }))
    bench.position.y = 0.08
    bench.castShadow = true
    bench.receiveShadow = true
    lab.scene.add(bench)

    // 三脚架
    var metal = m(0x69736e, { roughness: 0.35, metalness: 0.62 })
    for (var i = 0; i < 3; i++) {
      var ang = (i / 3) * Math.PI * 2 + Math.PI / 6
      var leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.08, 12), metal)
      leg.position.set(-0.55 + Math.cos(ang) * 0.9, 0.69, Math.sin(ang) * 0.9)
      leg.castShadow = true
      lab.scene.add(leg)
    }
    var ring = new T.Mesh(new T.TorusGeometry(0.9, 0.045, 12, 64), metal)
    ring.rotation.x = Math.PI / 2
    ring.position.set(-0.55, 1.22, 0)
    ring.castShadow = true
    lab.scene.add(ring)
    var gauze = new T.Mesh(new T.CylinderGeometry(0.79, 0.79, 0.026, 40), m(0x8d9690, { roughness: 0.48, metalness: 0.42 }))
    gauze.position.set(-0.55, 1.245, 0)
    gauze.castShadow = true
    gauze.receiveShadow = true
    lab.scene.add(gauze)

    // 酒精灯
    var lamp = new T.Group()
    lamp.position.set(-0.55, 0.17, 0)
    var lampBody = new T.Mesh(new T.CylinderGeometry(0.37, 0.4, 0.54, 32), m(0xd9d2be, { roughness: 0.5 }))
    lampBody.position.y = 0.27
    lampBody.castShadow = true
    lamp.add(lampBody)
    var shoulder = new T.Mesh(new T.CylinderGeometry(0.18, 0.32, 0.18, 28), m(0xd9d2be, { roughness: 0.5 }))
    shoulder.position.y = 0.63
    lamp.add(shoulder)
    var collar = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.1, 24), m(0xb68a45, { metalness: 0.55, roughness: 0.35 }))
    collar.position.y = 0.76
    lamp.add(collar)
    var wick = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.12, 12), m(0x2d2520, { roughness: 0.9 }))
    wick.position.y = 0.86
    lamp.add(wick)
    lab.scene.add(lamp)

    var flame = new T.Group()
    flame.position.set(-0.55, 0.91, 0)
    var flameOuterMat = new T.MeshStandardMaterial({ color: 0xff8b27, emissive: 0xff6a12, emissiveIntensity: 1.25, transparent: true, opacity: 0.72, depthWrite: false })
    var flameInnerMat = new T.MeshStandardMaterial({ color: 0xffe56e, emissive: 0xffd447, emissiveIntensity: 1.7, transparent: true, opacity: 0.86, depthWrite: false })
    var flameOuter = new T.Mesh(new T.ConeGeometry(0.17, 0.42, 20), flameOuterMat)
    flameOuter.position.y = 0.21
    var flameInner = new T.Mesh(new T.ConeGeometry(0.085, 0.26, 18), flameInnerMat)
    flameInner.position.y = 0.13
    flame.add(flameOuter, flameInner)
    var fireLight = new T.PointLight(0xff8b2c, 2.2, 3.2, 1.8)
    fireLight.position.set(0, 0.25, 0)
    flame.add(fireLight)
    lab.scene.add(flame)

    // 烧杯与水面
    var bx = -0.55
    var glassMat = new T.MeshStandardMaterial({ color: 0xd7eef1, roughness: 0.08, metalness: 0.02, transparent: true, opacity: 0.24, side: T.DoubleSide, depthWrite: false })
    var beaker = new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 0.98, 44, 1, true), glassMat)
    beaker.position.set(bx, 1.77, 0)
    lab.scene.add(beaker)
    var bottom = new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 0.035, 44), glassMat)
    bottom.position.set(bx, 1.265, 0)
    lab.scene.add(bottom)
    var rim = new T.Mesh(new T.TorusGeometry(0.58, 0.025, 10, 64), m(0xc9e3e5, { roughness: 0.12, transparent: true, opacity: 0.55 }))
    rim.rotation.x = Math.PI / 2
    rim.position.set(bx, 2.26, 0)
    lab.scene.add(rim)

    var waterMat = new T.MeshStandardMaterial({ color: 0x5fa8c0, roughness: 0.18, transparent: true, opacity: 0.52, depthWrite: false })
    var water = new T.Mesh(new T.CylinderGeometry(0.53, 0.53, 0.69, 40), waterMat)
    water.position.set(bx, 1.63, 0)
    lab.scene.add(water)

    // 温度计
    var tx = -0.27, tz = 0.18
    var tubeMat = new T.MeshStandardMaterial({ color: 0xeaf7f8, roughness: 0.08, transparent: true, opacity: 0.38, depthWrite: false })
    var tube = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 1.85, 18), tubeMat)
    tube.position.set(tx, 2.34, tz)
    lab.scene.add(tube)
    var thermoCap = new T.Mesh(new T.SphereGeometry(0.065, 16, 12), m(0xcbdadc, { roughness: 0.2, metalness: 0.15 }))
    thermoCap.position.set(tx, 3.28, tz)
    lab.scene.add(thermoCap)
    var redMat = m(0xc94432, { roughness: 0.35, emissive: 0x8f1e12, emissiveIntensity: 0.18 })
    var redBulb = new T.Mesh(new T.SphereGeometry(0.085, 18, 14), redMat)
    redBulb.position.set(tx, 1.49, tz)
    lab.scene.add(redBulb)
    var redCol = new T.Mesh(new T.CylinderGeometry(0.027, 0.027, 1, 12), redMat)
    redCol.position.set(tx, 1.5, tz)
    lab.scene.add(redCol)

    // 标签
    var lampLabel = G.label('酒精灯', { scale: [1.05, 0.34, 1] })
    lampLabel.position.set(-1.55, 1.02, 0.25)
    lab.scene.add(lampLabel)
    var beakerLabel = G.label('烧杯与水', { scale: [1.09, 0.34, 1] })
    beakerLabel.position.set(bx, 2.62, 0)
    lab.scene.add(beakerLabel)
    var tempLabel = G.label('48.80 °C', { scale: [1.34, 0.4, 1] })
    tempLabel.position.set(0.95, 2.75, 0.2)
    lab.scene.add(tempLabel)

    // 蒸汽与气泡
    var steamGeo = new T.BufferGeometry()
    var steamCount = 34
    var steamPos = new Float32Array(steamCount * 3)
    var steamSeed = []
    for (var s = 0; s < steamCount; s++) {
      var a = Math.random() * Math.PI * 2
      var rad = Math.random() * 0.42
      steamSeed.push({ x: bx + Math.cos(a) * rad, z: Math.sin(a) * rad, y: 2.06 + Math.random() * 1.15, speed: 0.14 + Math.random() * 0.2 })
      steamPos[s * 3] = steamSeed[s].x
      steamPos[s * 3 + 1] = steamSeed[s].y
      steamPos[s * 3 + 2] = steamSeed[s].z
    }
    steamGeo.setAttribute('position', new T.BufferAttribute(steamPos, 3))
    var steamMat = new T.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.42, depthWrite: false })
    var steam = new T.Points(steamGeo, steamMat)
    lab.scene.add(steam)

    var bubbleGeo = new T.BufferGeometry()
    var bubbleCount = 22
    var bubblePos = new Float32Array(bubbleCount * 3)
    var bubbleSeed = []
    for (var b = 0; b < bubbleCount; b++) {
      bubbleSeed.push({ x: bx + (Math.random() - 0.5) * 0.72, z: (Math.random() - 0.5) * 0.72, y: 1.34 + Math.random() * 0.62, speed: 0.18 + Math.random() * 0.22 })
      bubblePos[b * 3] = bubbleSeed[b].x
      bubblePos[b * 3 + 1] = bubbleSeed[b].y
      bubblePos[b * 3 + 2] = bubbleSeed[b].z
    }
    bubbleGeo.setAttribute('position', new T.BufferAttribute(bubblePos, 3))
    var bubbleMat = new T.PointsMaterial({ color: 0xe8fbff, size: 0.065, transparent: true, opacity: 0.68, depthWrite: false })
    var bubbles = new T.Points(bubbleGeo, bubbleMat)
    lab.scene.add(bubbles)

    refs = {
      T: T, flame: flame, flameOuter: flameOuter, flameInner: flameInner, fireLight: fireLight,
      waterMat: waterMat, redCol: redCol, tempLabel: tempLabel,
      steam: steam, steamSeed: steamSeed, steamGeo: steamGeo,
      bubbles: bubbles, bubbleSeed: bubbleSeed, bubbleGeo: bubbleGeo, bx: bx
    }
  }

  function targetTemp() { return 20 + state.power * state.mins * 2.4 }

  function output() {
    var temp = targetTemp()
    var rise = temp - 20
    var liquid = 1 + rise * 0.055
    el.powerOut.textContent = state.power + ' 档'
    el.minsOut.textContent = state.mins + ' min'
    el.riseOut.textContent = temp.toFixed(2) === '20.00' ? '0 °C' : rise.toFixed(2) + ' °C'
    el.liquidOut.textContent = liquid.toFixed(2) + ' cm'
    el.stateOut.textContent = temp >= 100 ? '水已沸腾' : state.mins === 0 ? '尚未加热' : '热胀上升'
    el.metric.textContent = temp.toFixed(2)
    el.metricUnit.textContent = '°C'
    el.metricState.textContent = temp >= 100
      ? '水已沸腾 · 温度计液柱已到上限'
      : state.mins === 0
        ? '起始温度 20 °C · 拖动时间开始加热'
        : state.power + ' 档 × ' + state.mins + ' min · 液柱 ' + liquid.toFixed(2) + ' cm'
    el.eq.textContent = '水温 = 20 + ' + state.power + ' × ' + state.mins + ' × 2.4 = ' + temp.toFixed(2) + ' °C；液柱 = 1 + ' + rise.toFixed(2) + ' × 0.055 = ' + liquid.toFixed(2) + ' cm'
    el.corner.textContent = state.mins === 0 ? '尚未加热' : temp >= 100 ? '持续沸腾' : '酒精灯加热中'
    el.hud.textContent = '水温 ' + temp.toFixed(2) + ' °C · 液柱 ' + liquid.toFixed(2) + ' cm'
    el.hudPower.textContent = state.power + ' 档 · ' + state.mins + ' min'
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.power) === state.power && Number(btn.dataset.mins) === state.mins)
    })
  }

  if (lab) {
    build()
    lab.addTick(function (dt, t) {
      if (!refs.flame) return
      var target = targetTemp()
      state.displayTemp += (target - state.displayTemp) * Math.min(1, dt * 2.6)

      var active = state.mins > 0
      var flick = active ? 1 : 0.18
      refs.flame.scale.set(
        (0.94 + Math.sin(t * 15.2) * 0.07) * flick,
        (0.93 + Math.sin(t * 18.4) * 0.09) * flick,
        (0.94 + Math.sin(t * 13.1) * 0.06) * flick
      )
      refs.fireLight.intensity = active ? 2.1 + Math.sin(t * 16) * 0.25 : 0.25

      var capped = Math.max(20, Math.min(100, state.displayTemp))
      var liquid = 1 + (capped - 20) * 0.055
      var colLen = Math.max(0.06, 0.28 + (liquid - 1) * 0.76)
      refs.redCol.scale.y = colLen
      refs.redCol.position.y = 1.5 + colLen / 2
      refs.tempLabel.setText(state.displayTemp.toFixed(2) + ' °C')
      refs.waterMat.color.setRGB(
        A.mix(0.36, 0.84, A.clamp((capped - 20) / 80, 0, 1)),
        A.mix(0.65, 0.48, A.clamp((capped - 20) / 80, 0, 1)),
        A.mix(0.75, 0.34, A.clamp((capped - 20) / 80, 0, 1))
      )

      var steamOn = active && state.displayTemp > 45
      refs.steam.visible = steamOn
      refs.steamGeo.attributes.position.array.forEach(function (v, idx) {})
      if (steamOn) {
        var sp = refs.steamGeo.attributes.position.array
        for (var i = 0; i < refs.steamSeed.length; i++) {
          var s = refs.steamSeed[i]
          s.y += dt * s.speed * (0.7 + state.power * 0.16)
          if (s.y > 3.42) s.y = 2.06
          sp[i * 3] = s.x + Math.sin(t * 1.4 + i) * 0.035
          sp[i * 3 + 1] = s.y
          sp[i * 3 + 2] = s.z + Math.cos(t * 1.2 + i) * 0.03
        }
        refs.steamGeo.attributes.position.needsUpdate = true
      }

      var bubbleOn = active && state.displayTemp > 58
      refs.bubbles.visible = bubbleOn
      if (bubbleOn) {
        var bp = refs.bubbleGeo.attributes.position.array
        for (var j = 0; j < refs.bubbleSeed.length; j++) {
          var b = refs.bubbleSeed[j]
          b.y += dt * b.speed * (0.8 + state.power * 0.14)
          if (b.y > 1.97) b.y = 1.33
          bp[j * 3] = b.x + Math.sin(t * 2.3 + j) * 0.025
          bp[j * 3 + 1] = b.y
          bp[j * 3 + 2] = b.z
        }
        refs.bubbleGeo.attributes.position.needsUpdate = true
      }
    })
  }

  A.bindRange(el.powerRange, function (v) { state.power = v; output() })
  A.bindRange(el.minsRange, function (v) { state.mins = v; output() })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.power = Number(btn.dataset.power)
      state.mins = Number(btn.dataset.mins)
      el.powerRange.value = String(state.power)
      el.minsRange.value = String(state.mins)
      state.displayTemp = 20
      output()
    })
  })
  el.runBtn.addEventListener('click', function () {
    state.displayTemp = 20
    output()
  })

  output()
})()
