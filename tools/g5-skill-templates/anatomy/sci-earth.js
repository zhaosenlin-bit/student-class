(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var state = { rain: 3, years: 3 }
  var ROCK_W = 6.2
  var ROCK_D = 3.3
  var LAYER_COUNT = 4
  var LAYER_H = 0.55
  var BASE_Y = 0.24
  var TOP_Y = BASE_Y + LAYER_COUNT * LAYER_H
  var MAX_DEPTH = 20
  var MM_TO_WORLD = 0.11
  var SOIL_COLORS = [0x69736f, 0x8d7c6b, 0xc3a068, 0x7a583d]

  var lab = G ? G.create($('#earthHost'), {
    camera: [7.0, 5.5, 8.2],
    target: [0.25, 2.05, 0],
    fov: 35,
    minDistance: 5.6,
    maxDistance: 15.5,
    groundRadius: 6.5,
    groundColor: 0xe8e4d8,
    label: '四层沉积岩与人工降雨的三维实验台，可拖动旋转'
  }) : null
  var refs = {}

  var el = {
    corner: $('#earthCorner'), hud: $('#earthHud'), hudWeather: $('#earthHudWeather'),
    rainBtn: $('#earthRainBtn'), rainRange: $('#earthRainRange'), yearsRange: $('#earthYearsRange'),
    rainOut: $('#earthRainOut'), yearsOut: $('#earthYearsOut'),
    readRain: $('#earthReadRain'), readYears: $('#earthReadYears'), readRate: $('#earthReadRate'), readSediment: $('#earthReadSediment'),
    presetBtns: A.$$('.a-preset-row .a-btn[data-rain]'),
    metric: $('#a-metric-value'), metricUnit: $('.a-metric i'), metricState: $('#a-metric-state'), eq: $('#a-eq')
  }

  function makeShape(pts) {
    var shape = new lab.THREE.Shape()
    for (var i = 0; i < pts.length; i++) {
      if (i === 0) shape.moveTo(pts[i][0], pts[i][1])
      else shape.lineTo(pts[i][0], pts[i][1])
    }
    shape.closePath()
    return shape
  }

  function clearRock() {
    if (!refs.rockGroup) return
    refs.rockGroup.children.slice().forEach(function (child) {
      child.traverse(function (node) {
        if (node.geometry) node.geometry.dispose()
      })
      refs.rockGroup.remove(child)
    })
  }

  function addRockPiece(pts, mat, edgeMat) {
    var T = refs.T
    var shape = makeShape(pts)
    var geo = new T.ExtrudeGeometry(shape, { depth: ROCK_D, bevelEnabled: false, curveSegments: 1, steps: 1 })
    geo.translate(0, 0, -ROCK_D / 2)
    var mesh = new T.Mesh(geo, mat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    var edges = new T.LineSegments(new T.EdgesGeometry(geo, 28), edgeMat)
    mesh.add(edges)
    refs.rockGroup.add(mesh)
  }

  function rebuildRock(depth) {
    if (!refs.rockGroup) return
    var T = refs.T
    clearRock()
    var worldDepth = depth * MM_TO_WORLD
    var bottomY = TOP_Y - worldDepth
    var halfW = 3.1
    function canyonHalf(y) {
      return A.clamp(0.12 + Math.max(0, y - bottomY) * 0.9, 0.1, halfW - 0.08)
    }

    for (var i = 0; i < LAYER_COUNT; i++) {
      var y0 = BASE_Y + i * LAYER_H
      var y1 = y0 + LAYER_H
      var mat = refs.layerMats[i]
      if (y1 <= bottomY + 0.003) {
        addRockPiece([[-ROCK_W / 2, y0], [ROCK_W / 2, y0], [ROCK_W / 2, y1], [-ROCK_W / 2, y1]], mat, refs.edgeMat)
        continue
      }
      var leftPts, rightPts
      if (y0 >= bottomY - 0.003) {
        leftPts = [[-ROCK_W / 2, y0], [-canyonHalf(y0), y0], [-canyonHalf(y1), y1], [-ROCK_W / 2, y1]]
        rightPts = [[canyonHalf(y0), y0], [ROCK_W / 2, y0], [ROCK_W / 2, y1], [canyonHalf(y1), y1]]
      } else {
        leftPts = [[-ROCK_W / 2, y0], [0, y0], [0, bottomY], [-canyonHalf(y1), y1], [-ROCK_W / 2, y1]]
        rightPts = [[0, y0], [ROCK_W / 2, y0], [ROCK_W / 2, y1], [canyonHalf(y1), y1], [0, bottomY]]
      }
      addRockPiece(leftPts, mat, refs.edgeMat)
      addRockPiece(rightPts, mat, refs.edgeMat)
    }
    refs.stream.visible = worldDepth > 0.03
    refs.stream.position.set(0, Math.max(BASE_Y + 0.03, bottomY + 0.026), 0)
    refs.lastDepth = depth
  }

  function build() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var plinth = new T.Mesh(new T.BoxGeometry(ROCK_W + 0.5, 0.22, ROCK_D + 0.5), m(0x4f5a56, { roughness: 0.62, metalness: 0.12 }))
    plinth.position.y = 0.11
    plinth.castShadow = true
    plinth.receiveShadow = true
    lab.scene.add(plinth)

    var rockGroup = new T.Group()
    lab.scene.add(rockGroup)
    var layerMats = SOIL_COLORS.map(function (c) { return m(c, { roughness: 0.92, metalness: 0.01 }) })
    var edgeMat = new T.LineBasicMaterial({ color: 0x473a2f, transparent: true, opacity: 0.34 })

    var streamMat = new T.MeshStandardMaterial({ color: 0x62afd2, roughness: 0.18, metalness: 0.02, transparent: true, opacity: 0.76 })
    var stream = new T.Mesh(new T.BoxGeometry(0.16, 0.032, ROCK_D - 0.08), streamMat)
    stream.receiveShadow = true
    lab.scene.add(stream)

    // 表面草丛与小树
    var grassMat = m(0x6f9c5f, { roughness: 0.88 })
    var grassPos = [[-2.55, 1.05], [-2.0, -1.15], [-2.72, -0.35], [2.52, 1.0], [2.05, -1.0], [2.68, 0.25]]
    grassPos.forEach(function (p, idx) {
      var g = new T.Group()
      for (var b = 0; b < 3; b++) {
        var blade = new T.Mesh(new T.ConeGeometry(0.075, 0.34 + b * 0.08, 6), grassMat)
        blade.position.set((b - 1) * 0.1, 0.19 + b * 0.03, (b % 2 ? 0.05 : -0.04))
        blade.rotation.z = (b - 1) * 0.22
        blade.castShadow = true
        g.add(blade)
      }
      g.position.set(p[0], TOP_Y, p[1])
      g.rotation.y = idx * 0.9
      lab.scene.add(g)
    })

    var tree = new T.Group()
    var trunk = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, 0.55, 10), m(0x7b5a3c, { roughness: 0.9 }))
    trunk.position.y = 0.275
    trunk.castShadow = true
    tree.add(trunk)
    var crown = new T.Mesh(new T.SphereGeometry(0.33, 16, 12), m(0x4f8a57, { roughness: 0.86 }))
    crown.position.y = 0.68
    crown.scale.set(1, 1.15, 1)
    crown.castShadow = true
    tree.add(crown)
    tree.position.set(-2.42, TOP_Y, -1.05)
    lab.scene.add(tree)

    // 云朵
    var cloudMat = new T.MeshStandardMaterial({ color: 0xf7f9f7, roughness: 1, transparent: true, opacity: 0.88, depthWrite: false })
    var clouds = []
    ;[[-1.75, 4.85, -0.2, 1.0], [0.55, 5.05, 0.25, 1.16], [2.55, 4.8, -0.15, 0.88]].forEach(function (c, ci) {
      var cloud = new T.Group()
      ;[[-0.38, -0.03, 0.22], [0.02, 0.08, 0.3], [0.42, -0.02, 0.24], [0.8, -0.08, 0.16]].forEach(function (p, pi) {
        var puff = new T.Mesh(new T.SphereGeometry(p[2], 16, 12), cloudMat)
        puff.position.set(p[0], p[1], (pi % 2 ? 0.12 : -0.08))
        puff.scale.set(1.15, 0.72, 0.9)
        cloud.add(puff)
      })
      cloud.position.set(c[0], c[1], c[2])
      cloud.scale.setScalar(c[3])
      cloud.userData.baseX = c[0]
      cloud.userData.baseY = c[1]
      cloud.userData.phase = ci * 1.7
      lab.scene.add(cloud)
      clouds.push(cloud)
    })

    // 雨丝：每滴一条短线段
    var DROPS = 180
    var rainPos = new Float32Array(DROPS * 6)
    var drops = []
    for (var d = 0; d < DROPS; d++) {
      drops.push({
        x: A.mix(-3.3, 3.3, Math.random()),
        y: A.mix(TOP_Y + 0.25, 5.0, Math.random()),
        z: A.mix(-1.95, 1.95, Math.random()),
        len: 0.16 + Math.random() * 0.16,
        speed: 0.82 + Math.random() * 0.38
      })
    }
    var rainGeo = new T.BufferGeometry()
    rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3))
    var rainMat = new T.LineBasicMaterial({ color: 0x9fd3ed, transparent: true, opacity: 0.58, depthWrite: false })
    var rainLines = new T.LineSegments(rainGeo, rainMat)
    rainLines.frustumCulled = false
    lab.scene.add(rainLines)

    // 雨量计
    var gaugeX = 4.4, gaugeZ = 1.0
    var gaugeGlassMat = new T.MeshStandardMaterial({ color: 0xd7edf0, roughness: 0.08, metalness: 0.02, transparent: true, opacity: 0.24, side: T.DoubleSide, depthWrite: false })
    var gauge = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 1.95, 32, 1, true), gaugeGlassMat)
    gauge.position.set(gaugeX, 1.4, gaugeZ)
    lab.scene.add(gauge)
    var gaugeRim = new T.Mesh(new T.TorusGeometry(0.42, 0.025, 10, 44), m(0x7b8782, { roughness: 0.35, metalness: 0.42 }))
    gaugeRim.rotation.x = Math.PI / 2
    gaugeRim.position.set(gaugeX, 2.375, gaugeZ)
    lab.scene.add(gaugeRim)
    var gaugeBase = new T.Mesh(new T.CylinderGeometry(0.46, 0.48, 0.12, 32), m(0x69746f, { roughness: 0.45, metalness: 0.35 }))
    gaugeBase.position.set(gaugeX, 0.44, gaugeZ)
    gaugeBase.castShadow = true
    lab.scene.add(gaugeBase)
    var gaugeWaterMat = new T.MeshStandardMaterial({ color: 0x5ea9ca, roughness: 0.18, transparent: true, opacity: 0.72, depthWrite: false })
    var gaugeWater = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1, 28), gaugeWaterMat)
    lab.scene.add(gaugeWater)
    var gaugeTickMat = m(0x4c5a55, { roughness: 0.6 })
    for (var gt = 0; gt <= 5; gt++) {
      var gtick = new T.Mesh(new T.BoxGeometry(gt === 5 || gt === 0 ? 0.32 : 0.22, 0.022, 0.022), gaugeTickMat)
      gtick.position.set(gaugeX - 0.28, 0.56 + gt * 0.33, gaugeZ + 0.425)
      lab.scene.add(gtick)
    }

    var depthLabel = G.label('峡谷深 7.20 mm', { scale: [1.66, 0.46, 1], border: 'rgba(49,91,214,0.45)' })
    var gaugeLabel = G.label('雨量计 7.20 mm', { scale: [1.62, 0.44, 1], border: 'rgba(49,91,214,0.45)' })
    depthLabel.position.set(0, TOP_Y + 0.62, 0.9)
    gaugeLabel.position.set(gaugeX, 2.9, gaugeZ)
    lab.scene.add(depthLabel, gaugeLabel)

    refs = {
      T: T, rockGroup: rockGroup, layerMats: layerMats, edgeMat: edgeMat, stream: stream,
      clouds: clouds, drops: drops, rainGeo: rainGeo, rainMat: rainMat, rainLines: rainLines,
      gaugeWater: gaugeWater, gaugeWaterMat: gaugeWaterMat, gaugeX: gaugeX, gaugeZ: gaugeZ,
      depthLabel: depthLabel, gaugeLabel: gaugeLabel, lastDepth: -1
    }
  }

  function model() {
    var depth = Math.min(MAX_DEPTH, 0.8 * state.rain * state.years)
    var sediment = depth * 1.6
    return { depth: depth, sediment: sediment, rate: 0.8 * state.rain }
  }

  function output() {
    var v = model()
    el.rainOut.textContent = state.rain + ' 级'
    el.yearsOut.textContent = state.years + ' 年'
    el.readRain.textContent = state.rain + ' 级'
    el.readYears.textContent = state.years + ' 年'
    el.readRate.textContent = v.rate.toFixed(2) + ' mm/年'
    el.readSediment.textContent = v.sediment.toFixed(2) + ' g'
    el.metric.textContent = v.depth.toFixed(2)
    el.metricUnit.textContent = 'mm'
    el.metricState.textContent = state.rain + ' 级雨量 × ' + state.years + ' 年 · 带走泥沙 ' + v.sediment.toFixed(2) + ' g'
    el.eq.textContent = '侵蚀深度 ≈ 0.8 mm/年 × 雨量 ' + state.rain + ' 级 × ' + state.years + ' 年 = ' + v.depth.toFixed(2) + ' mm；带走泥沙 ≈ ' + v.depth.toFixed(2) + ' × 1.6 = ' + v.sediment.toFixed(2) + ' g'
    el.corner.textContent = v.depth >= MAX_DEPTH ? '峡谷接近测量上限' : '雨水冲刷中'
    el.hud.textContent = '峡谷深 ' + v.depth.toFixed(2) + ' mm · 泥沙 ' + v.sediment.toFixed(2) + ' g'
    el.hudWeather.textContent = '雨量 ' + state.rain + ' 级 · ' + state.years + ' 年'
    el.presetBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.rain) === state.rain && Number(btn.dataset.years) === state.years)
    })
    if (refs.gaugeWater) {
      var h = Math.max(0.1, Math.min(1.55, v.depth / MAX_DEPTH * 1.55))
      refs.gaugeWater.scale.set(1, h, 1)
      refs.gaugeWater.position.set(refs.gaugeX, 0.5 + h / 2, refs.gaugeZ)
      refs.gaugeLabel.setText('雨量计 ' + v.depth.toFixed(2) + ' mm')
      refs.depthLabel.position.y = TOP_Y + 0.62
      refs.depthLabel.setText('峡谷深 ' + v.depth.toFixed(2) + ' mm')
      if (Math.abs(v.depth - refs.lastDepth) > 0.001) rebuildRock(v.depth)
    }
  }

  function setValues(rain, years) {
    state.rain = A.clamp(Number(rain), 1, 5)
    state.years = A.clamp(Number(years), 1, 5)
    el.rainRange.value = String(state.rain)
    el.yearsRange.value = String(state.years)
    if (refs.drops) {
      refs.drops.forEach(function (drop) { drop.y = A.mix(TOP_Y + 0.25, 5.0, Math.random()) })
    }
    output()
  }

  if (lab) {
    build()
    A.bindRange(el.rainRange, function (v) { state.rain = v; output() })
    A.bindRange(el.yearsRange, function (v) { state.years = v; output() })
    lab.addTick(function (dt, t) {
      if (!refs.rainGeo) return
      var active = Math.min(refs.drops.length, 48 + state.rain * 26)
      refs.rainGeo.setDrawRange(0, active * 2)
      refs.rainMat.opacity = 0.38 + state.rain * 0.055
      var speedFactor = 0.82 + state.rain * 0.18
      var pos = refs.rainGeo.attributes.position.array
      for (var i = 0; i < active; i++) {
        var d = refs.drops[i]
        d.y -= dt * d.speed * 4.0 * speedFactor
        if (d.y < TOP_Y - 0.02) {
          d.y = 5.0 + Math.random() * 0.2
          d.x = A.mix(-3.3, 3.3, Math.random())
          d.z = A.mix(-1.95, 1.95, Math.random())
        }
        var o = i * 6
        pos[o] = d.x
        pos[o + 1] = d.y
        pos[o + 2] = d.z
        pos[o + 3] = d.x - 0.035
        pos[o + 4] = d.y - d.len
        pos[o + 5] = d.z + 0.02
      }
      refs.rainGeo.attributes.position.needsUpdate = true
      refs.clouds.forEach(function (cloud) {
        cloud.position.x = cloud.userData.baseX + Math.sin(t * 0.18 + cloud.userData.phase) * 0.22
        cloud.position.y = cloud.userData.baseY + Math.sin(t * 0.5 + cloud.userData.phase) * 0.04
      })
      if (refs.gaugeWaterMat) refs.gaugeWaterMat.opacity = 0.6 + Math.sin(t * 2.2) * 0.05
    })
  } else {
    A.bindRange(el.rainRange, function (v) { state.rain = v; output() })
    A.bindRange(el.yearsRange, function (v) { state.years = v; output() })
  }

  el.presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { setValues(btn.dataset.rain, btn.dataset.years) })
  })
  el.rainBtn.addEventListener('click', function () { setValues(state.rain, state.years) })

  output()
})()
