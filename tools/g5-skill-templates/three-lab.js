(function () {
  'use strict'

  var T = window.THREE
  if (!T) return

  var COLORS = {
    paper: 0xf3f0e8,
    card: 0xfffdf8,
    ink: 0x18211c,
    blue: 0x315bd6,
    blueLight: 0x7aa0ff,
    green: 0x18714c,
    greenLight: 0x6fb38a,
    amber: 0xd89036,
    amberLight: 0xffd38a,
    red: 0xc54a34,
    wood: 0xc49a67,
    woodDark: 0x8f6a3f,
    metal: 0xb9c3bd,
    metalDark: 0x64706a,
    glass: 0xd9efef,
    water: 0x5c9fbe,
    soil: [0x6c7571, 0x908172, 0xc7a16d, 0x7e5c3e],
    grass: 0x6d9c5e
  }

  function material(color, opts) {
    var o = opts || {}
    return new T.MeshStandardMaterial({
      color: color,
      roughness: o.roughness === undefined ? 0.62 : o.roughness,
      metalness: o.metalness === undefined ? 0.05 : o.metalness,
      transparent: !!o.transparent,
      opacity: o.opacity === undefined ? 1 : o.opacity,
      side: o.side === undefined ? T.FrontSide : o.side,
      depthWrite: o.depthWrite === undefined ? true : o.depthWrite,
      emissive: o.emissive === undefined ? 0x000000 : o.emissive,
      emissiveIntensity: o.emissiveIntensity === undefined ? 0 : o.emissiveIntensity,
      flatShading: !!o.flatShading
    })
  }

  function addGround(lab, y, radius, color) {
    var geo = new T.CylinderGeometry(radius, radius, 0.12, 72)
    var mesh = new T.Mesh(geo, material(color || 0xe8e4da, { roughness: 0.95 }))
    mesh.position.y = (y || 0) - 0.06
    mesh.receiveShadow = true
    lab.scene.add(mesh)
    return mesh
  }

  function create(container, options) {
    if (!container) return null
    var o = options || {}
    var scene = new T.Scene()
    var camera = new T.PerspectiveCamera(o.fov || 36, 1, 0.08, 160)
    var home = {
      pos: o.camera || [5.2, 3.9, 6.4],
      target: o.target || [0, 1.1, 0]
    }
    camera.position.set(home.pos[0], home.pos[1], home.pos[2])

    var renderer
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch (err) {
      var fail = document.createElement('div')
      fail.className = 'a-3d-fallback'
      fail.textContent = '当前环境无法启用 WebGL 3D，请换用支持 3D 的浏览器打开。'
      container.appendChild(fail)
      return null
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = o.exposure || 1.02
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.domElement.setAttribute('aria-label', o.label || '可拖动旋转的 3D 实验模型')
    renderer.domElement.tabIndex = 0
    container.appendChild(renderer.domElement)

    var controls = new T.OrbitControls(camera, renderer.domElement)
    controls.target.set(home.target[0], home.target[1], home.target[2])
    controls.enableDamping = true
    controls.dampingFactor = 0.075
    controls.enablePan = false
    controls.minDistance = o.minDistance || 4.2
    controls.maxDistance = o.maxDistance || 13
    controls.maxPolarAngle = o.maxPolarAngle || Math.PI * 0.485
    controls.update()

    scene.add(new T.HemisphereLight(0xffffff, 0x8d9485, 1.75))
    var key = new T.DirectionalLight(0xffffff, 2.55)
    key.position.set(4.8, 8.2, 5.8)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = -7
    key.shadow.camera.right = 7
    key.shadow.camera.top = 7
    key.shadow.camera.bottom = -7
    key.shadow.camera.near = 0.5
    key.shadow.camera.far = 28
    key.shadow.bias = -0.00035
    scene.add(key)
    var fill = new T.DirectionalLight(0xcfe2ff, 0.8)
    fill.position.set(-6, 4.5, -5)
    scene.add(fill)

    var lab = {
      THREE: T,
      scene: scene,
      camera: camera,
      renderer: renderer,
      controls: controls,
      material: material,
      home: home,
      addGround: function (y, radius, color) { return addGround(lab, y, radius, color) },
      reset: function () {
        camera.position.set(home.pos[0], home.pos[1], home.pos[2])
        controls.target.set(home.target[0], home.target[1], home.target[2])
        controls.update()
      }
    }

    if (o.ground !== false) lab.addGround(o.groundY || 0, o.groundRadius || 5.6, o.groundColor || 0xe9e5da)

    var ticks = []
    var running = true
    var raf = 0
    var last = 0
    lab.addTick = function (fn) { ticks.push(fn); return fn }

    function resize() {
      var w = container.clientWidth || 640
      var h = container.clientHeight || 420
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    lab.resize = resize

    var ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize)
      ro.observe(container)
    } else {
      window.addEventListener('resize', resize)
    }
    resize()

    function frame(now) {
      if (!running) return
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      for (var i = 0; i < ticks.length; i++) ticks[i](dt, now / 1000)
      controls.update()
      renderer.render(scene, camera)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    lab.dispose = function () {
      running = false
      cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      else window.removeEventListener('resize', resize)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
    }
    return lab
  }

  function label(text, opts) {
    var o = opts || {}
    var canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 144
    var ctx = canvas.getContext('2d')
    var tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.minFilter = T.LinearFilter
    var mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: o.depthTest === undefined ? true : o.depthTest })
    var sprite = new T.Sprite(mat)
    var scale = o.scale || [1.55, 0.44, 1]
    sprite.scale.set(scale[0], scale[1], 1)
    sprite.userData.isLabel = true
    function draw(value) {
      ctx.clearRect(0, 0, 512, 144)
      ctx.fillStyle = o.bg || 'rgba(255,253,248,0.94)'
      ctx.strokeStyle = o.border || 'rgba(24,33,28,0.22)'
      ctx.lineWidth = 4
      ctx.beginPath()
      if (ctx.roundRect) ctx.roundRect(8, 12, 496, 120, 30)
      else ctx.rect(8, 12, 496, 120)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = o.fg || '#18211c'
      ctx.font = (o.weight || '800') + ' 44px "Microsoft YaHei UI", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(value).slice(0, 24), 256, 74, 456)
      tex.needsUpdate = true
    }
    draw(text)
    sprite.setText = draw
    return sprite
  }

  function setLine(line, points) {
    var arr = new Float32Array(points.length * 3)
    for (var i = 0; i < points.length; i++) {
      arr[i * 3] = points[i][0]
      arr[i * 3 + 1] = points[i][1]
      arr[i * 3 + 2] = points[i][2]
    }
    line.geometry.setAttribute('position', new T.BufferAttribute(arr, 3))
    line.geometry.attributes.position.needsUpdate = true
    line.geometry.computeBoundingSphere()
  }

  function arrow(color, opts) {
    var o = opts || {}
    var g = new T.Group()
    var m = material(color || COLORS.blue, { roughness: 0.42, metalness: 0.1 })
    var radius = o.radius || 0.045
    var shaft = new T.Mesh(new T.CylinderGeometry(radius, radius, 1, 12), m)
    var head = new T.Mesh(new T.ConeGeometry(radius * 2.5, radius * 5.2, 14), m)
    g.add(shaft, head)
    g.setLength = function (length) {
      var L = Math.max(0.12, length)
      var headH = radius * 5.2
      var shaftH = Math.max(0.02, L - headH)
      shaft.scale.y = shaftH
      shaft.position.y = shaftH / 2
      head.position.y = shaftH + headH / 2
    }
    g.setLength(1)
    return g
  }

  window.G5Three = {
    create: create,
    material: material,
    label: label,
    setLine: setLine,
    arrow: arrow,
    COLORS: COLORS
  }
})()
