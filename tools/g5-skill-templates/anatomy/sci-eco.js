(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { plants: 4, fish: 3, big: 1 }
  var lab = G ? G.create($('#ecoHost'), {
    camera: [6.2, 4.25, 7.4],
    target: [0.6, 1.72, 0],
    fov: 36,
    minDistance: 5.2,
    maxDistance: 14.5,
    groundRadius: 5.9,
    groundColor: 0xe8e4d8,
    label: '玻璃生态瓶与溶氧仪三维实验台，可拖动旋转'
  }) : null
  var refs = {}

  var el = {
    corner: $('#ecoCorner'), hud: $('#ecoHud'), hudCounts: $('#ecoHudCounts'),
    plantsRange: $('#ecoPlantsRange'), fishRange: $('#ecoFishRange'), bigRange: $('#ecoBigRange'),
    plantsOut: $('#ecoPlantsOut'), fishOut: $('#ecoFishOut'), bigOut: $('#ecoBigOut'),
    readPlants: $('#ecoReadPlants'), readFish: $('#ecoReadFish'), readFood: $('#ecoReadFood'), readStable: $('#ecoReadStable'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-plants]'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq'),
    flowSvg: $('#ecoFlowSvg'), flowStep: $('#ecoFlowStep'), flowTitle: $('#ecoFlowTitle'), flowDesc: $('#ecoFlowDesc'),
    flowStatus: $('#ecoFlowStatus'), flowSteps: $('#ecoFlowSteps'),
    flowPlay: $('#ecoFlowPlay'), flowPrev: $('#ecoFlowPrev'), flowNext: $('#ecoFlowNext'), flowReset: $('#ecoFlowReset')
  }

  function model() {
    var oxy = 2 * state.plants - (state.fish + 1.5 * state.big)
    var food = state.plants - (0.8 * state.fish + 1.2 * state.big)
    var stable = A.clamp(100 - Math.abs(oxy) * 9 - Math.abs(food) * 8, 0, 100)
    return { oxy: oxy, food: food, stable: stable }
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material
    var TAU = Math.PI * 2

    var table = new T.Mesh(new T.CylinderGeometry(3.85, 4.05, 0.16, 64), m(0xd7c5a4, { roughness: 0.82 }))
    table.position.y = 0.08
    table.castShadow = true
    table.receiveShadow = true
    lab.scene.add(table)

    var bottle = new T.Group()
    bottle.position.set(0, 0, 0)
    lab.scene.add(bottle)

    var glassMat = new T.MeshStandardMaterial({ color: 0xd6eef1, roughness: 0.06, metalness: 0.02, transparent: true, opacity: 0.17, side: T.DoubleSide, depthWrite: false })
    var glass = new T.Mesh(new T.CylinderGeometry(1.72, 1.72, 3.08, 56, 1, true), glassMat)
    glass.position.y = 1.82
    bottle.add(glass)
    var glassBottom = new T.Mesh(new T.CylinderGeometry(1.72, 1.72, 0.05, 56), glassMat)
    glassBottom.position.y = 0.275
    bottle.add(glassBottom)
    var glassRim = new T.Mesh(new T.TorusGeometry(1.72, 0.035, 12, 72), m(0xbcd8da, { roughness: 0.15, transparent: true, opacity: 0.54 }))
    glassRim.rotation.x = Math.PI / 2
    glassRim.position.y = 3.36
    bottle.add(glassRim)

    var neck = new T.Mesh(new T.CylinderGeometry(1.14, 1.42, 0.3, 48, 1, true), glassMat)
    neck.position.y = 3.45
    bottle.add(neck)
    var cap = new T.Mesh(new T.CylinderGeometry(1.18, 1.18, 0.14, 48), m(0x56625e, { roughness: 0.4, metalness: 0.42 }))
    cap.position.y = 3.63
    cap.castShadow = true
    bottle.add(cap)

    var waterMat = new T.MeshStandardMaterial({ color: 0x69b3cc, roughness: 0.18, metalness: 0.02, transparent: true, opacity: 0.34, depthWrite: false })
    var water = new T.Mesh(new T.CylinderGeometry(1.62, 1.62, 2.42, 48), waterMat)
    water.position.y = 1.72
    bottle.add(water)
    var waterTopMat = new T.MeshBasicMaterial({ color: 0xbce9f2, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide })
    var waterTop = new T.Mesh(new T.CircleGeometry(1.62, 48), waterTopMat)
    waterTop.rotation.x = -Math.PI / 2
    waterTop.position.y = 2.94
    bottle.add(waterTop)

    var sand = new T.Mesh(new T.CylinderGeometry(1.63, 1.63, 0.26, 48), m(0xd6c39a, { roughness: 1 }))
    sand.position.y = 0.39
    sand.receiveShadow = true
    bottle.add(sand)

    var pebbleGeo = new T.DodecahedronGeometry(0.12, 0)
    var pebbleMats = [m(0x8d918e, { roughness: 0.88 }), m(0xb5a58c, { roughness: 0.9 }), m(0x6f7775, { roughness: 0.86 })]
    for (var pi = 0; pi < 10; pi++) {
      var pa = pi * 2.399
      var pr = 0.35 + (pi % 4) * 0.28
      var pebble = new T.Mesh(pebbleGeo, pebbleMats[pi % pebbleMats.length])
      pebble.position.set(Math.cos(pa) * pr, 0.53, Math.sin(pa) * pr)
      pebble.scale.set(0.8 + (pi % 3) * 0.28, 0.55 + (pi % 2) * 0.28, 0.8 + (pi % 2) * 0.22)
      pebble.rotation.set(pi * 0.4, pi * 0.7, pi * 0.2)
      pebble.castShadow = true
      bottle.add(pebble)
    }

    // 水草：8 株，按数量显示
    var bladeGeo = new T.ConeGeometry(0.085, 1, 6)
    var bladeMats = [m(0x48915a, { roughness: 0.86 }), m(0x5ca968, { roughness: 0.84 }), m(0x3a7e50, { roughness: 0.88 })]
    var plants = []
    for (var plt = 0; plt < 8; plt++) {
      var pg = new T.Group()
      var ang = plt * TAU / 8 + 0.35
      var rad = 0.86 + (plt % 2) * 0.26
      pg.position.set(Math.cos(ang) * rad, 0.55, Math.sin(ang) * rad)
      pg.userData.phase = plt * 0.9
      var heights = [0.72, 0.96, 0.82, 1.08]
      for (var b = 0; b < 4; b++) {
        var bh = heights[(b + plt) % 4]
        var blade = new T.Mesh(bladeGeo, bladeMats[(b + plt) % 3])
        blade.scale.set(1.1 - b * 0.12, bh, 0.58)
        blade.position.set(Math.cos(b * 1.57) * 0.1, bh / 2, Math.sin(b * 1.57) * 0.1)
        blade.rotation.z = Math.cos(b * 1.57) * 0.14
        blade.rotation.x = Math.sin(b * 1.57) * 0.12
        blade.castShadow = true
        pg.add(blade)
      }
      pg.visible = plt < state.plants
      bottle.add(pg)
      plants.push(pg)
    }

    // 鱼
    var bodyGeo = new T.SphereGeometry(0.2, 16, 12)
    var tailGeo = new T.ConeGeometry(0.14, 0.24, 4)
    var finGeo = new T.ConeGeometry(0.075, 0.15, 4)
    var eyeGeo = new T.SphereGeometry(0.024, 8, 6)
    var eyeMat = m(0x17201d, { roughness: 0.5 })
    var smallMats = [m(0xf09a3e, { roughness: 0.42 }), m(0xf6b45b, { roughness: 0.42 }), m(0xe4862d, { roughness: 0.42 }), m(0xf3a64d, { roughness: 0.42 })]
    var bigMats = [m(0x3f7e8f, { roughness: 0.4 }), m(0x2f697a, { roughness: 0.4 }), m(0x4f93a6, { roughness: 0.4 }), m(0x366f80, { roughness: 0.4 })]

    function makeFish(scale, mats, idx, data) {
      var fg = new T.Group()
      var bodyMat = mats[idx % mats.length]
      var body = new T.Mesh(bodyGeo, bodyMat)
      body.scale.set(1.55, 0.82, 0.52)
      body.castShadow = true
      fg.add(body)
      var tail = new T.Mesh(tailGeo, bodyMat)
      tail.rotation.z = Math.PI / 2
      tail.position.set(-0.34, 0, 0)
      tail.scale.z = 0.32
      fg.add(tail)
      var fin = new T.Mesh(finGeo, bodyMat)
      fin.position.set(-0.02, 0.16, 0)
      fin.scale.z = 0.32
      fg.add(fin)
      for (var s = -1; s <= 1; s += 2) {
        var eye = new T.Mesh(eyeGeo, eyeMat)
        eye.position.set(0.24, 0.055, s * 0.09)
        fg.add(eye)
      }
      fg.scale.setScalar(scale)
      fg.visible = false
      fg.userData = data
      bottle.add(fg)
      return fg
    }

    var smallFish = []
    for (var sf = 0; sf < 8; sf++) {
      smallFish.push(makeFish(0.92 + (sf % 2) * 0.12, smallMats, sf, {
        r: 0.74 + (sf % 3) * 0.2, y: 1.12 + (sf % 4) * 0.4, phase: sf * 0.78,
        speed: 0.3 + (sf % 3) * 0.07, dir: sf % 2 ? 1 : -1
      }))
    }
    var bigFish = []
    for (var bf = 0; bf < 4; bf++) {
      bigFish.push(makeFish(1.52, bigMats, bf, {
        r: 0.7 + (bf % 2) * 0.18, y: 1.02 + bf * 0.38, phase: bf * 1.57,
        speed: 0.2 + bf * 0.035, dir: bf % 2 ? -1 : 1
      }))
    }

    // 气泡
    var BUBBLES = 64
    var bubblePos = new Float32Array(BUBBLES * 3)
    var bubbleSeeds = []
    for (var bub = 0; bub < BUBBLES; bub++) {
      var ba = bub * 2.399
      var br = 0.22 + (bub % 7) * 0.17
      bubbleSeeds.push({ x: Math.cos(ba) * br, z: Math.sin(ba) * br, y: 0.62 + Math.random() * 2.2, speed: 0.24 + Math.random() * 0.24 })
      bubblePos[bub * 3] = bubbleSeeds[bub].x
      bubblePos[bub * 3 + 1] = bubbleSeeds[bub].y
      bubblePos[bub * 3 + 2] = bubbleSeeds[bub].z
    }
    var bubbleGeo = new T.BufferGeometry()
    bubbleGeo.setAttribute('position', new T.BufferAttribute(bubblePos, 3))
    var bubbleMat = new T.PointsMaterial({ color: 0xe9fbff, size: 0.075, transparent: true, opacity: 0.7, depthWrite: false })
    var bubbles = new T.Points(bubbleGeo, bubbleMat)
    bubbles.frustumCulled = false
    bottle.add(bubbles)

    // 溶氧仪与探头
    var monitorCanvas = document.createElement('canvas')
    monitorCanvas.width = 512
    monitorCanvas.height = 320
    var monitorTex = new T.CanvasTexture(monitorCanvas)
    monitorTex.colorSpace = T.SRGBColorSpace
    monitorTex.minFilter = T.LinearFilter
    var monitorMat = new T.MeshBasicMaterial({ map: monitorTex, toneMapped: false })
    var monitor = new T.Group()
    monitor.position.set(2.78, 1.54, 0.52)
    monitor.rotation.y = 0.42
    var casing = new T.Mesh(new T.BoxGeometry(1.1, 0.74, 0.18), m(0x26312f, { roughness: 0.45, metalness: 0.3 }))
    casing.castShadow = true
    monitor.add(casing)
    var screen = new T.Mesh(new T.PlaneGeometry(0.94, 0.59), monitorMat)
    screen.position.z = 0.096
    monitor.add(screen)
    lab.scene.add(monitor)
    var monPost = new T.Mesh(new T.CylinderGeometry(0.05, 0.065, 1.1, 12), m(0x6a7571, { roughness: 0.4, metalness: 0.45 }))
    monPost.position.set(2.7, 0.68, 0.36)
    monPost.castShadow = true
    lab.scene.add(monPost)
    var monBase = new T.Mesh(new T.CylinderGeometry(0.26, 0.3, 0.08, 24), m(0x636e6a, { roughness: 0.42, metalness: 0.4 }))
    monBase.position.set(2.7, 0.2, 0.36)
    lab.scene.add(monBase)
    var probe = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 1.12, 10), m(0x4a5552, { roughness: 0.4, metalness: 0.5 }))
    probe.rotation.z = Math.PI / 2
    probe.position.set(2.0, 1.24, 0.5)
    lab.scene.add(probe)
    var probeTip = new T.Mesh(new T.SphereGeometry(0.055, 12, 10), m(0x9fb8b2, { roughness: 0.25, metalness: 0.35 }))
    probeTip.position.set(1.42, 1.24, 0.5)
    lab.scene.add(probeTip)

    var bottleLabel = G.label('溶氧 3.5 mg/L', { scale: [1.64, 0.46, 1], border: 'rgba(49,91,214,0.45)' })
    bottleLabel.position.set(0, 4.02, 0)
    lab.scene.add(bottleLabel)

    refs = {
      T: T, waterMat: waterMat, plants: plants, smallFish: smallFish, bigFish: bigFish,
      bubbles: bubbles, bubbleGeo: bubbleGeo, bubbleSeeds: bubbleSeeds, bubbleMat: bubbleMat,
      monitorCanvas: monitorCanvas, monitorTex: monitorTex, bottleLabel: bottleLabel
    }
  }

  function drawMonitor(oxy, stable) {
    if (!refs.monitorCanvas) return
    var c = refs.monitorCanvas
    var x = c.getContext('2d')
    x.clearRect(0, 0, c.width, c.height)
    x.fillStyle = '#102b27'
    x.fillRect(0, 0, c.width, c.height)
    x.strokeStyle = 'rgba(120, 220, 185, 0.12)'
    x.lineWidth = 2
    for (var gy = 40; gy < c.height; gy += 40) {
      x.beginPath(); x.moveTo(0, gy); x.lineTo(c.width, gy); x.stroke()
    }
    x.fillStyle = '#82dcb9'
    x.font = '700 32px "Microsoft YaHei UI", sans-serif'
    x.fillText('溶氧仪  DO', 34, 58)
    x.fillStyle = stable < 45 ? '#ffb066' : '#c9fbe5'
    x.font = '800 82px ui-monospace, Consolas, monospace'
    x.fillText(oxy.toFixed(1) + ' mg/L', 32, 162)
    x.fillStyle = '#8fbdb1'
    x.font = '700 30px "Microsoft YaHei UI", sans-serif'
    x.fillText('稳定度 ' + stable.toFixed(1) + '%', 34, 220)
    x.fillStyle = '#21463f'
    x.fillRect(34, 252, 444, 24)
    x.fillStyle = stable < 45 ? '#e58c4a' : stable < 75 ? '#e3be5c' : '#53cf9d'
    x.fillRect(34, 252, 444 * A.clamp(stable / 100, 0, 1), 24)
    refs.monitorTex.needsUpdate = true
  }

  function output() {
    var v = model()
    el.plantsOut.textContent = state.plants + ' 株'
    el.fishOut.textContent = state.fish + ' 条'
    el.bigOut.textContent = state.big + ' 条'
    el.readPlants.textContent = state.plants + ' 株'
    el.readFish.textContent = state.fish + ' / ' + state.big + ' 条'
    el.readFood.textContent = A.fmt(v.food, 1) + ' 份/天'
    el.readStable.textContent = v.stable.toFixed(1) + ' %'
    el.metric.textContent = A.fmt(v.oxy, 1)
    el.metricUnit.textContent = 'mg/L'
    el.metricState.textContent = '食物余量 ' + A.fmt(v.food, 1) + ' 份/天 · 稳定度 ' + v.stable.toFixed(1) + '%'
    el.eq.textContent = '溶氧余量 = 2×' + state.plants + ' − (' + state.fish + ' + 1.5×' + state.big + ') = ' + A.fmt(v.oxy, 1) + ' mg/L；食物余量 = ' + state.plants + ' − (0.8×' + state.fish + ' + 1.2×' + state.big + ') = ' + A.fmt(v.food, 1) + ' 份/天；稳定度 = ' + v.stable.toFixed(1) + '%'
    el.corner.textContent = v.stable > 70 ? '生态瓶接近平衡' : '生物数量失衡 · 调整一下'
    el.hud.textContent = '溶氧余量 ' + A.fmt(v.oxy, 1) + ' mg/L · 食物余量 ' + A.fmt(v.food, 1) + ' 份/天'
    el.hudCounts.textContent = '水草 ' + state.plants + ' · 小鱼 ' + state.fish + ' · 大鱼 ' + state.big
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.plants) === state.plants && Number(btn.dataset.fish) === state.fish && Number(btn.dataset.big) === state.big)
    })
    if (el.flowStatus) {
      el.flowStatus.textContent = '当前：溶氧余量 ' + A.fmt(v.oxy, 1) + ' mg/L · 食物余量 ' + A.fmt(v.food, 1) + ' 份/天 · 稳定度 ' + v.stable.toFixed(1) + '%'
    }
    if (refs.plants) {
      refs.plants.forEach(function (p, i) { p.visible = i < state.plants })
      refs.smallFish.forEach(function (f, i) { f.visible = i < state.fish })
      refs.bigFish.forEach(function (f, i) { f.visible = i < state.big })
      var activeBubbles = Math.round(12 + A.clamp(v.oxy, 0, 10) * 4.8)
      refs.bubbleGeo.setDrawRange(0, Math.min(refs.bubbleSeeds.length, activeBubbles))
      refs.bottleLabel.setText('溶氧 ' + A.fmt(v.oxy, 1) + ' mg/L')
      refs.waterMat.color.setRGB(0.38 + A.clamp(v.oxy, 0, 8) * 0.015, 0.66 + A.clamp(v.oxy, 0, 8) * 0.012, 0.78)
      drawMonitor(v.oxy, v.stable)
    }
  }

  if (lab) {
    build()
    lab.addTick(function (dt, t) {
      if (!refs.plants) return
      var v = model()
      refs.plants.forEach(function (p, i) {
        if (!p.visible) return
        p.rotation.z = Math.sin(t * 1.05 + p.userData.phase) * 0.032
        p.rotation.x = Math.cos(t * 0.86 + p.userData.phase) * 0.024
      })
      function swim(fish, isBig) {
        fish.forEach(function (f) {
          if (!f.visible) return
          var d = f.userData
          var a = d.phase + t * d.speed * d.dir
          var x = Math.cos(a) * d.r
          var z = Math.sin(a) * d.r
          f.position.set(x, d.y + Math.sin(t * 1.65 + d.phase) * 0.05, z)
          var tx = -Math.sin(a) * d.dir
          var tz = Math.cos(a) * d.dir
          f.rotation.y = -Math.atan2(tz, tx)
          f.rotation.z = Math.sin(t * 2.1 + d.phase) * (isBig ? 0.04 : 0.07)
        })
      }
      swim(refs.smallFish, false)
      swim(refs.bigFish, true)
      var speed = 0.24 + A.clamp(v.oxy, 0, 8) * 0.045
      var pos = refs.bubbleGeo.attributes.position.array
      var active = Math.min(refs.bubbleSeeds.length, Math.round(12 + A.clamp(v.oxy, 0, 10) * 4.8))
      for (var i = 0; i < active; i++) {
        var b = refs.bubbleSeeds[i]
        b.y += dt * b.speed * speed * 2.3
        if (b.y > 2.88) b.y = 0.6
        pos[i * 3] = b.x + Math.sin(t * 1.7 + i * 0.7) * 0.04
        pos[i * 3 + 1] = b.y
        pos[i * 3 + 2] = b.z + Math.cos(t * 1.4 + i * 0.5) * 0.035
      }
      refs.bubbleGeo.attributes.position.needsUpdate = true
    })
  }

  A.bindRange(el.plantsRange, function (v) { state.plants = v; output() })
  A.bindRange(el.fishRange, function (v) { state.fish = v; output() })
  A.bindRange(el.bigRange, function (v) { state.big = v; output() })
  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.plants = Number(btn.dataset.plants)
      state.fish = Number(btn.dataset.fish)
      state.big = Number(btn.dataset.big)
      el.plantsRange.value = String(state.plants)
      el.fishRange.value = String(state.fish)
      el.bigRange.value = String(state.big)
      output()
    })
  })

  /* ================= SeeCode 风格物质循环流程图 ================= */
  var NODE_W = 140
  var NODE_H = 64
  var NODES = {
    sun: { x: 82, y: 88, label: '阳光', sub: '能量输入', tag: '光能', kind: 'input', desc: '阳光是生态瓶的能量来源，水草利用光能进行光合作用。' },
    plant: { x: 238, y: 228, label: '水草', sub: '生产者 · 光合', tag: '光合', kind: '', desc: '水草是生产者：吸收二氧化碳和阳光，放出氧气，为小鱼提供食物。' },
    o2: { x: 402, y: 88, label: '溶解氧', sub: '水中 O₂', tag: 'O₂', kind: 'store', desc: '溶解氧是水中溶解的氧气，水草制造它，鱼和分解者消耗它。' },
    small: { x: 402, y: 228, label: '小鱼', sub: '消费者', tag: '消费', kind: '', desc: '小鱼是消费者：吃水草、呼吸溶解氧，也会呼出二氧化碳。' },
    big: { x: 578, y: 228, label: '大鱼', sub: '捕食小鱼', tag: '捕食', kind: '', desc: '大鱼捕食小鱼，需要更多氧气，并产生残体和排泄物。' },
    co2: { x: 578, y: 362, label: '二氧化碳', sub: '呼吸产物', tag: 'CO₂', kind: 'store', desc: '二氧化碳来自生物呼吸，是水草光合作用的原料。' },
    decomp: { x: 760, y: 362, label: '分解者', sub: '细菌 · 真菌', tag: '分解', kind: '', desc: '分解者把残体和排泄物分解成无机盐，让物质重新回到循环。' },
    sensor: { x: 760, y: 88, label: '溶氧仪', sub: '监测 mg/L', tag: 'DO', kind: 'external', desc: '溶氧仪显示水中溶解氧的浓度，单位是 mg/L。' }
  }
  var EDGES = [
    { from: 'sun', to: 'plant', label: '光能', kind: 'primary', desc: '阳光照到水草，水草进行光合作用，把光能变成化学能。' },
    { from: 'co2', to: 'plant', label: '光合原料', kind: 'primary', desc: '水草吸收水里的二氧化碳，作为光合作用的原料。' },
    { from: 'plant', to: 'o2', label: '放出 O₂', kind: 'primary', desc: '水草光合作用放出氧气，溶解在水里成为溶解氧。' },
    { from: 'o2', to: 'small', label: '呼吸', kind: 'primary', desc: '小鱼用鳃呼吸水中的溶解氧，获得能量。' },
    { from: 'plant', to: 'small', label: '食物', kind: '', desc: '水草是生态瓶里小鱼的食物来源。' },
    { from: 'small', to: 'big', label: '捕食', kind: 'primary', desc: '大鱼捕食小鱼，能量沿着食物链传递。' },
    { from: 'o2', to: 'big', label: '呼吸', kind: '', desc: '大鱼同样需要呼吸水中的溶解氧。' },
    { from: 'big', to: 'co2', label: '呼出 CO₂', kind: 'primary', desc: '大鱼呼吸时呼出二氧化碳，回到水里。' },
    { from: 'small', to: 'co2', label: '呼出 CO₂', kind: '', desc: '小鱼呼吸也会呼出二氧化碳。' },
    { from: 'big', to: 'decomp', label: '残体', kind: 'async', desc: '大鱼的残体和排泄物被分解者分解。' },
    { from: 'decomp', to: 'plant', label: '无机盐', kind: 'return', desc: '分解者把有机物分解成无机盐，供植物重新利用。' },
    { from: 'o2', to: 'sensor', label: '读数', kind: '', desc: '溶氧仪实时监测水中溶解氧浓度。' }
  ]
  var ICONS = {
    sun: [['circle', { cx: 24, cy: 32, r: 6.2 }], ['path', { d: 'M24 16v5M24 43v5M8 32h5M35 32h5M13 21l3.5 3.5M31.5 39.5L35 43M35 21l-3.5 3.5M16.5 39.5L13 43' }]],
    plant: [['path', { d: 'M24 45V27M24 35c-6-1-9-4-9-10 6 0 9 4 9 10ZM24 30c5-1 8-4 8-9-5 0-8 3-8 9Z' }]],
    o2: [['circle', { cx: 18, cy: 29, r: 5 }], ['circle', { cx: 31, cy: 36, r: 3.6 }], ['circle', { cx: 30, cy: 22, r: 2.2 }]],
    small: [['path', { d: 'M12 32c5-6 13-6 18 0-5 6-13 6-18 0ZM30 32l7-5v10Z' }], ['circle', { cx: 18, cy: 31, r: 1.4, fill: '#657069', stroke: 'none' }]],
    big: [['path', { d: 'M10 32c6-7 15-7 21 0-6 7-15 7-21 0ZM31 32l8-6v12Z' }], ['circle', { cx: 17, cy: 31, r: 1.6, fill: '#657069', stroke: 'none' }]],
    co2: [['circle', { cx: 16, cy: 35, r: 4.6 }], ['circle', { cx: 24, cy: 28, r: 5.6 }], ['circle', { cx: 33, cy: 35, r: 4.4 }]],
    decomp: [['circle', { cx: 17, cy: 27, r: 2.8 }], ['circle', { cx: 29, cy: 25, r: 2.4 }], ['circle', { cx: 22, cy: 37, r: 3 }], ['circle', { cx: 33, cy: 36, r: 2.6 }]],
    sensor: [['rect', { x: 12, y: 21, width: 24, height: 22, rx: 4 }], ['path', { d: 'M17 32h4l2.5-6 3.5 12 2.5-6h4' }]]
  }
  var flowRefs = { edges: [], nodes: {}, steps: [] }
  var flowState = { step: -1, select: null, playing: false, timer: 0 }

  function pad2(n) { return n < 10 ? '0' + n : String(n) }

  function edgePoint(node, towardX, towardY, margin) {
    var dx = towardX - node.x
    var dy = towardY - node.y
    var len = Math.hypot(dx, dy) || 1
    var ux = dx / len
    var uy = dy / len
    var tx = Math.abs(ux) > 0.0001 ? (NODE_W / 2 + margin) / Math.abs(ux) : 1e9
    var ty = Math.abs(uy) > 0.0001 ? (NODE_H / 2 + margin) / Math.abs(uy) : 1e9
    var t = Math.min(tx, ty)
    return { x: node.x + ux * t, y: node.y + uy * t }
  }

  function edgeGeometry(edge) {
    var a = NODES[edge.from]
    var b = NODES[edge.to]
    var cx = (a.x + b.x) / 2
    var cy = (a.y + b.y) / 2
    if (edge.from === 'decomp' && edge.to === 'plant') { cx = 500; cy = 545 }
    else if (edge.from === 'co2' && edge.to === 'plant') { cx = 365; cy = 338 }
    else if (edge.from === 'o2' && edge.to === 'sensor') { cx = (a.x + b.x) / 2; cy = 88 }
    var s = edgePoint(a, cx, cy, 4)
    var e = edgePoint(b, cx, cy, 10)
    var d = 'M ' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + e.x.toFixed(1) + ' ' + e.y.toFixed(1)
    var ux = e.x - cx
    var uy = e.y - cy
    var len = Math.hypot(ux, uy) || 1
    ux /= len; uy /= len
    var bx = e.x - ux * 10
    var by = e.y - uy * 10
    var px = -uy * 4.6
    var py = ux * 4.6
    var arrow = e.x.toFixed(1) + ',' + e.y.toFixed(1) + ' ' + (bx + px).toFixed(1) + ',' + (by + py).toFixed(1) + ' ' + (bx - px).toFixed(1) + ',' + (by - py).toFixed(1)
    var mx = 0.25 * s.x + 0.5 * cx + 0.25 * e.x
    var my = 0.25 * s.y + 0.5 * cy + 0.25 * e.y
    var ndx = e.x - s.x
    var ndy = e.y - s.y
    var nlen = Math.hypot(ndx, ndy) || 1
    var lx = mx + (-ndy / nlen) * 11
    var ly = my + (ndx / nlen) * 11 - 2
    if (edge.from === 'decomp' && edge.to === 'plant') { lx = 505; ly = 468 }
    else if (edge.from === 'co2' && edge.to === 'plant') { lx = 332; ly = 316 }
    return { d: d, arrow: arrow, lx: lx, ly: ly }
  }

  function buildFlow() {
    if (!el.flowSvg) return
    el.flowSvg.textContent = ''
    var edgeLayer = A.svg('g', { 'aria-hidden': 'true' })
    var nodeLayer = A.svg('g')
    el.flowSvg.appendChild(edgeLayer)
    el.flowSvg.appendChild(nodeLayer)

    EDGES.forEach(function (edge, i) {
      var geo = edgeGeometry(edge)
      var hit = A.svg('path', { d: geo.d, fill: 'none', stroke: 'transparent', 'stroke-width': 18, style: 'cursor:pointer' })
      var path = A.svg('path', { class: 'sc-edge', d: geo.d, 'data-edge': i })
      var arrow = A.svg('polygon', { class: 'sc-edge-arrow', points: geo.arrow, 'data-edge': i })
      var label = A.svg('text', { class: 'sc-edge-label', x: geo.lx.toFixed(1), y: geo.ly.toFixed(1), 'text-anchor': 'middle' }, edge.label)
      hit.addEventListener('click', function (ev) { ev.stopPropagation(); selectStep(i) })
      edgeLayer.appendChild(hit)
      edgeLayer.appendChild(path)
      edgeLayer.appendChild(arrow)
      edgeLayer.appendChild(label)
      flowRefs.edges.push({ path: path, arrow: arrow, label: label, hit: hit })
    })

    Object.keys(NODES).forEach(function (id) {
      var n = NODES[id]
      var cls = 'sc-node' + (n.kind ? ' k-' + n.kind : '')
      var g = A.svg('g', { class: cls, 'data-node': id, transform: 'translate(' + (n.x - NODE_W / 2) + ' ' + (n.y - NODE_H / 2) + ')', tabindex: 0, role: 'button', 'aria-label': n.label + '，' + n.sub })
      g.appendChild(A.svg('rect', { class: 'sc-box', width: NODE_W, height: NODE_H, rx: 13 }))
      var iconG = A.svg('g', { transform: 'translate(2 0)' })
      ;(ICONS[id] || []).forEach(function (spec) {
        var attrs = Object.assign({ class: 'n-icon' }, spec[1] || {})
        iconG.appendChild(A.svg(spec[0], attrs))
      })
      g.appendChild(iconG)
      g.appendChild(A.svg('text', { class: 'n-tag', x: NODE_W - 9, y: 15, 'text-anchor': 'end' }, n.tag))
      g.appendChild(A.svg('text', { class: 'n-label', x: 45, y: 30 }, n.label))
      g.appendChild(A.svg('text', { class: 'n-sub', x: 45, y: 46 }, n.sub))
      g.addEventListener('click', function () { selectNode(id) })
      g.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectNode(id) }
      })
      nodeLayer.appendChild(g)
      flowRefs.nodes[id] = g
    })

    el.flowSteps.textContent = ''
    EDGES.forEach(function (edge, i) {
      var li = document.createElement('li')
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.innerHTML = '<i>' + (i + 1) + '</i><span><b>' + NODES[edge.from].label + ' → ' + NODES[edge.to].label + '</b><small>' + edge.label + ' · ' + edge.desc + '</small></span>'
      btn.addEventListener('click', function () { selectStep(i) })
      li.appendChild(btn)
      el.flowSteps.appendChild(li)
      flowRefs.steps.push(btn)
    })
  }

  function applyFlowState(scroll) {
    var step = flowState.step
    var sel = flowState.select
    var activeEdges = {}
    var activeNodes = {}
    if (step >= 0) {
      activeEdges[step] = true
      activeNodes[EDGES[step].from] = true
      activeNodes[EDGES[step].to] = true
    } else if (sel) {
      activeNodes[sel] = true
      EDGES.forEach(function (edge, i) {
        if (edge.from === sel || edge.to === sel) {
          activeEdges[i] = true
          activeNodes[edge.from] = true
          activeNodes[edge.to] = true
        }
      })
    }
    var focused = step >= 0 || !!sel
    flowRefs.edges.forEach(function (ref, i) {
      var on = !!activeEdges[i]
      ref.path.classList.toggle('is-active', on)
      ref.path.classList.toggle('is-muted', focused && !on)
      ref.arrow.classList.toggle('is-active', on)
      ref.arrow.classList.toggle('is-muted', focused && !on)
      ref.label.classList.toggle('is-active', on)
      ref.label.classList.toggle('is-muted', focused && !on)
    })
    Object.keys(flowRefs.nodes).forEach(function (id) {
      var nodeEl = flowRefs.nodes[id]
      nodeEl.classList.toggle('is-active', !!activeNodes[id])
      nodeEl.classList.toggle('is-muted', focused && !activeNodes[id])
    })
    flowRefs.steps.forEach(function (btn, i) {
      btn.classList.toggle('is-current', step === i)
      btn.classList.toggle('is-past', step >= 0 && i < step)
    })

    if (step >= 0) {
      var edge = EDGES[step]
      el.flowStep.textContent = 'FLOW ' + pad2(step + 1) + ' / ' + pad2(EDGES.length)
      el.flowTitle.textContent = NODES[edge.from].label + ' → ' + NODES[edge.to].label + ' · ' + edge.label
      el.flowDesc.textContent = edge.desc
      if (scroll && flowRefs.steps[step]) {
        var list = el.flowSteps
        var btn = flowRefs.steps[step]
        var br = btn.getBoundingClientRect()
        var lr = list.getBoundingClientRect()
        if (br.top < lr.top || br.bottom > lr.bottom) {
          list.scrollTop += br.top - lr.top - 42
        }
      }
    } else if (sel) {
      var n = NODES[sel]
      var rel = EDGES.filter(function (e) { return e.from === sel || e.to === sel })
      var relText = rel.map(function (e) { return NODES[e.from].label + '→' + NODES[e.to].label + '（' + e.label + '）' }).join('、')
      el.flowStep.textContent = 'NODE · ' + n.tag
      el.flowTitle.textContent = n.label + ' · ' + n.sub
      el.flowDesc.textContent = n.desc + ' 相连关系：' + relText + '。'
    } else {
      el.flowStep.textContent = 'FLOW · 等待选择'
      el.flowTitle.textContent = '点击节点或箭头开始'
      el.flowDesc.textContent = '点击左侧节点或箭头，查看物质和能量的去向。'
    }
  }

  function stopPlay() {
    if (!flowState.playing) return
    flowState.playing = false
    clearInterval(flowState.timer)
    flowState.timer = 0
    el.flowPlay.textContent = '▶ 自动演示'
    el.flowPlay.setAttribute('aria-pressed', 'false')
    el.flowPlay.classList.remove('active')
  }

  function startPlay() {
    flowState.playing = true
    el.flowPlay.textContent = '⏸ 暂停演示'
    el.flowPlay.setAttribute('aria-pressed', 'true')
    el.flowPlay.classList.add('active')
    if (flowState.step < 0 || flowState.step >= EDGES.length - 1) {
      flowState.step = 0
      flowState.select = null
      applyFlowState(true)
    }
    clearInterval(flowState.timer)
    flowState.timer = setInterval(function () {
      flowState.step = (flowState.step + 1) % EDGES.length
      flowState.select = null
      applyFlowState(true)
    }, 2100)
  }

  function selectStep(i, opts) {
    if (!opts || !opts.keepPlaying) stopPlay()
    flowState.step = i
    flowState.select = null
    applyFlowState(true)
  }

  function selectNode(id) {
    stopPlay()
    flowState.step = -1
    flowState.select = id
    applyFlowState(true)
  }

  function resetFlow() {
    stopPlay()
    flowState.step = -1
    flowState.select = null
    applyFlowState(false)
  }

  el.flowPlay.addEventListener('click', function () {
    if (flowState.playing) stopPlay()
    else startPlay()
  })
  el.flowPrev.addEventListener('click', function () {
    stopPlay()
    flowState.select = null
    flowState.step = flowState.step < 0 ? EDGES.length - 1 : (flowState.step - 1 + EDGES.length) % EDGES.length
    applyFlowState(true)
  })
  el.flowNext.addEventListener('click', function () {
    stopPlay()
    flowState.select = null
    flowState.step = flowState.step < 0 ? 0 : (flowState.step + 1) % EDGES.length
    applyFlowState(true)
  })
  el.flowReset.addEventListener('click', resetFlow)

  buildFlow()
  applyFlowState(false)
  output()
})()
