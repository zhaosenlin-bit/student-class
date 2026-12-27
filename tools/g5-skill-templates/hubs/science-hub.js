(function () {
  'use strict'
  var A = window.G5A
  var $ = A.$
  var G = window.G5Three
  var PREFIXES = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪']

  var STATIONS = [
    {
      key: 'light', name: '光与影', file: 'lq-g5-sci-light.html',
      short: '手电筒 · 木块 · 白屏', unit: 'cm · 影子高度', formula: 'h = h₀ × (d₁+d₂) ÷ d₁',
      caption: '手电筒照向木块，白屏上留下影子。改变光源、木块和白屏的距离，用相似三角形算出影子高度。',
      icon: '<svg viewBox="0 0 140 80"><path d="M18 31h32l10-8v34l-10-8H18z" fill="#f6c95b" stroke="#b96812" stroke-width="2.4"/><rect x="8" y="33" width="12" height="14" rx="3" fill="#39433f"/><path d="M64 32l26-12M64 45l33 0M64 58l26 12" stroke="#d8a733" stroke-width="2" fill="none"/><rect x="72" y="24" width="15" height="42" rx="2" fill="#caa070" stroke="#8a643c" stroke-width="2"/><rect x="117" y="12" width="8" height="58" rx="3" fill="#fffdf8" stroke="#7b8781" stroke-width="2"/><rect x="114" y="26" width="5" height="30" rx="2" fill="#39433f" opacity=".66"/></svg>'
    },
    {
      key: 'time', name: '计量时间（摆）', file: 'lq-g5-sci-time.html',
      short: '木架 · 摆球 · 秒表', unit: 's / 次·分⁻¹', formula: 'T = 2π√(L / g)',
      caption: '木架单摆带着黄铜摆球来回摆动。摆长越长，周期越长，一分钟内摆动的次数就越少。',
      icon: '<svg viewBox="0 0 140 80"><rect x="34" y="68" width="72" height="7" rx="3" fill="#b88a55"/><rect x="42" y="14" width="8" height="56" rx="2" fill="#8c643d"/><rect x="90" y="14" width="8" height="56" rx="2" fill="#8c643d"/><rect x="38" y="10" width="64" height="8" rx="3" fill="#6b4d32"/><line x1="70" y1="18" x2="82" y2="55" stroke="#7d6b4e" stroke-width="2.4"/><circle cx="83" cy="58" r="10" fill="#e0b551" stroke="#8c6520" stroke-width="2.4"/><circle cx="70" cy="43" r="17" fill="#fffdf8" stroke="#7b8781" stroke-width="2.2"/><path d="M70 43l0-10M70 43l7 5" stroke="#18211c" stroke-width="2" stroke-linecap="round"/></svg>'
    },
    {
      key: 'earth', name: '地球表面的变化', file: 'lq-g5-sci-earth.html',
      short: '岩层 · 降雨 · 峡谷', unit: 'mm · 侵蚀深度', formula: '深度 ≈ 0.8 × 雨量 × 年数',
      caption: '四层岩层被雨水冲刷，慢慢切出 V 形峡谷。雨量越大、时间越长，侵蚀越深，带走的泥沙也越多。',
      icon: '<svg viewBox="0 0 140 80"><path d="M24 52h36l18 18H24zM80 52h36v18H80z" fill="#d3b07b" stroke="#8d6b43" stroke-width="2"/><path d="M29 38h28l14 14H29zM83 38h28v14H83z" fill="#b88a62" stroke="#7a583d" stroke-width="2"/><path d="M34 24h18l10 14H34zM88 24h18v14H88z" fill="#8d7c6b" stroke="#5e544b" stroke-width="2"/><path d="M56 28l6 10M76 28l-4 10M62 43l4 10M78 43l-4 10" stroke="#5c9fbe" stroke-width="2.6" stroke-linecap="round"/><path d="M46 12l-5 9M62 9l-5 9M78 11l-5 9M94 9l-5 9" stroke="#4c91a4" stroke-width="2" stroke-linecap="round"/><ellipse cx="70" cy="8" rx="26" ry="6" fill="#dfe9e8"/></svg>'
    },
    {
      key: 'eco', name: '生物与环境（生态瓶）', file: 'lq-g5-sci-eco.html',
      short: '玻璃瓶 · 水草 · 游鱼', unit: 'mg/L · 溶氧余量', formula: '溶氧 = 2×水草 − (小鱼+1.5×大鱼)',
      caption: '玻璃生态瓶里，水草制造氧气和食物，鱼消耗它们。数量搭配得当，溶氧和食物才能保持平衡。',
      icon: '<svg viewBox="0 0 140 80"><path d="M48 12h44v9H48zM44 21h52l8 14v31a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8V35z" fill="#dff0f2" fill-opacity=".5" stroke="#4c91a4" stroke-width="2.4"/><path d="M40 52h60v14a6 6 0 0 1-6 6H46a6 6 0 0 1-6-6z" fill="#8bc4d4" fill-opacity=".7"/><path d="M52 64c4-13 13-17 24-20M58 66c1-12 7-18 15-22M74 66c1-10 6-15 12-18" stroke="#3f8a5d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M68 46c5-6 14-6 18 0-4 6-13 6-18 0z" fill="#dc8a43"/><path d="M86 46l7-5v10z" fill="#dc8a43"/><circle cx="73" cy="45" r="1.4" fill="#18211c"/><circle cx="63" cy="34" r="2.2" fill="#fff" opacity=".8"/><circle cx="82" cy="30" r="1.7" fill="#fff" opacity=".8"/></svg>'
    },
    {
      key: 'heat', name: '热与温度', file: 'lq-g5-sci-heat.html',
      short: '酒精灯 · 烧杯 · 温度计', unit: '°C · 水温', formula: '水温 = 20 + 火力 × 时间 × 2.4',
      caption: '酒精灯给烧杯里的水加热，温度计液柱随着水温升高而上升。火力越大、时间越长，水温升得越高。',
      icon: '<svg viewBox="0 0 140 80"><path d="M48 24h44v38a8 8 0 0 1-8 8H56a8 8 0 0 1-8-8z" fill="#eef8f7" fill-opacity=".65" stroke="#4c91a4" stroke-width="2.4"/><path d="M52 46h36v16a5 5 0 0 1-5 5H57a5 5 0 0 1-5-5z" fill="#8bc4d4" fill-opacity=".75"/><rect x="96" y="20" width="7" height="46" rx="3.5" fill="#fffdf8" stroke="#7b8781" stroke-width="2"/><rect x="98" y="38" width="3" height="26" rx="1.5" fill="#c54a34"/><circle cx="99.5" cy="66" r="5" fill="#c54a34"/><path d="M70 61c-13 0-18 6-18 10h36c0-4-5-10-18-10z" fill="#b9c3bd" stroke="#64706a" stroke-width="2"/><path d="M70 54c-8 0-9 6-4 9 2 1 3 2 4 4 1-2 2-3 4-4 5-3 4-9-4-9z" fill="#f2a53a"/><path d="M70 58c-3 0-3 3-1 5 1 1 1 1 1 2 0-1 0-1 1-2 2-2 2-5-1-5z" fill="#ffe38a"/></svg>'
    },
    {
      key: 'elec', name: '简单电路', file: 'lq-g5-sci-elec.html',
      short: '电池 · 开关 · 灯泡', unit: 'A · 电流', formula: 'I = U ÷ R',
      caption: '电池、导线、开关、灯泡和电流表连成一圈。闭合开关形成通路，灯泡发光，电流表读出电流。',
      icon: '<svg viewBox="0 0 140 80"><rect x="14" y="30" width="31" height="21" rx="3" fill="#3f765e" stroke="#205a4b" stroke-width="2.4"/><rect x="23" y="26" width="5" height="5" rx="1" fill="#d8b04e"/><rect x="32" y="26" width="5" height="5" rx="1" fill="#8b9a94"/><path d="M67 22v13" stroke="#8b9a94" stroke-width="3" stroke-linecap="round"/><circle cx="67" cy="48" r="13" fill="#fff2a6" stroke="#b96812" stroke-width="2.4"/><path d="M61 48h12M67 42v12" stroke="#b96812" stroke-width="1.7"/><rect x="63" y="59" width="8" height="8" rx="2" fill="#64706a"/><rect x="101" y="31" width="20" height="17" rx="4" fill="#fffdf8" stroke="#315bd6" stroke-width="2.2"/><path d="M105 41h12" stroke="#18211c" stroke-width="1.7"/><path d="M110 41l5-5" stroke="#c54a34" stroke-width="2"/><path d="M45 24h20v10h10M80 58h24v-10" stroke="#7b8781" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
    },
    {
      key: 'float', name: '沉浮与浮力', file: 'lq-g5-sci-float.html',
      short: '水槽 · 弹簧秤 · 浮力', unit: 'N · 浮力', formula: 'F浮 = ρ液 × g × V排',
      caption: '把不同密度的物体放进水槽，比较物体密度与液体密度，读弹簧秤和浮力，判断上浮、悬浮还是下沉。',
      icon: '<svg viewBox="0 0 140 80"><path d="M34 25h72v42a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6z" fill="#e4f2f4" fill-opacity=".65" stroke="#4c91a4" stroke-width="2.4"/><path d="M36 44h68v23a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4z" fill="#8bc4d4" fill-opacity=".7"/><rect x="59" y="33" width="23" height="23" rx="2" fill="#caa070" stroke="#8a643c" stroke-width="2.4"/><path d="M70 16v18" stroke="#7b8781" stroke-width="3"/><circle cx="70" cy="12" r="5" fill="none" stroke="#7b8781" stroke-width="2.4"/><path d="M51 60V42M47 47l4-6 4 6M89 42v18M85 55l4 6 4-6" stroke="#2f7d68" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    {
      key: 'sound', name: '声音与振动', file: 'lq-g5-sci-sound.html',
      short: '音叉 · 声波 · 响度表', unit: 'Hz / dB · 频率与响度', formula: 'f = 振动次数 ÷ 时间',
      caption: '敲击音叉使它振动，调频率和振幅，观察叉股振动、声波光点与响度表，理解音调和响度的变化。',
      icon: '<svg viewBox="0 0 140 80"><path d="M51 14v26c0 11 8 17 19 17s19-6 19-17V14" fill="none" stroke="#7b8781" stroke-width="5" stroke-linecap="round"/><path d="M70 57v14" stroke="#7b8781" stroke-width="5" stroke-linecap="round"/><path d="M42 31c-7 5-7 13 0 18M33 25c-11 8-11 22 0 30M98 31c7 5 7 13 0 18M107 25c11 8 11 22 0 30" fill="none" stroke="#315bd6" stroke-width="2.4" stroke-linecap="round"/><rect x="18" y="63" width="104" height="7" rx="3" fill="#b88a55"/></svg>'
    },
    {
      key: 'friction', name: '摩擦力', file: 'lq-g5-sci-friction.html',
      short: '物块 · 接触面 · 弹簧秤', unit: 'N · 滑动摩擦力', formula: 'f = μ × N',
      caption: '把物块放在不同粗糙程度的接触面上，改变压力并用弹簧秤匀速拉动，比较滑动摩擦力的大小。',
      icon: '<svg viewBox="0 0 140 80"><rect x="20" y="52" width="100" height="9" rx="3" fill="#d2aa71" stroke="#8a643c" stroke-width="2"/><path d="M26 56l4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4" fill="none" stroke="#8a643c" stroke-width="1.5"/><rect x="48" y="26" width="36" height="26" rx="3" fill="#d2a15f" stroke="#8a643c" stroke-width="2.4"/><path d="M84 39h31M107 33l8 6-8 6" fill="none" stroke="#315bd6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M47 42H22M30 36l-8 6 8 6" fill="none" stroke="#c54a34" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    {
      key: 'lever', name: '杠杆平衡', file: 'lq-g5-sci-lever.html',
      short: '杠杆尺 · 支点 · 钩码', unit: 'cm · 右侧力臂', formula: 'F₁ × L₁ = F₂ × L₂',
      caption: '在杠杆尺两侧挂上钩码，调钩码重和力臂，观察右侧钩码如何移动到使杠杆平衡的位置。',
      icon: '<svg viewBox="0 0 140 80"><path d="M61 65l9-17 9 17z" fill="#66736d" stroke="#46534d" stroke-width="2.2"/><rect x="16" y="31" width="108" height="8" rx="3" fill="#d6a867" stroke="#8a643c" stroke-width="2"/><path d="M39 39v14M101 39v14" stroke="#7b8781" stroke-width="2.4"/><rect x="31" y="53" width="16" height="13" rx="3" fill="#2f7d68"/><rect x="93" y="53" width="16" height="13" rx="3" fill="#e0a35e"/><circle cx="70" cy="35" r="4" fill="#c54a34"/><path d="M39 22v-6M101 22v-6" stroke="#d8a733" stroke-width="2.4" stroke-linecap="round"/><path d="M30 16h18M92 16h18" stroke="#315bd6" stroke-width="2" stroke-linecap="round"/></svg>'
    },
    {
      key: 'magnet', name: '磁铁与电磁铁', file: 'lq-g5-sci-magnet.html',
      short: '线圈 · 铁芯 · 回形针', unit: 'N · 磁力', formula: 'F ∝ 匝数 × 电流 × 铁芯',
      caption: '给线圈通电，观察铁芯和回形针被吸引；改变匝数、电流与铁芯，比较电磁铁磁性的强弱。',
      icon: '<svg viewBox="0 0 140 80"><rect x="14" y="38" width="30" height="24" rx="4" fill="#39433f" stroke="#18211c" stroke-width="2.2"/><rect x="19" y="42" width="20" height="16" rx="2" fill="#d8b04e" opacity=".75"/><path d="M44 48h17" stroke="#c57b36" stroke-width="3"/><rect x="61" y="37" width="44" height="22" rx="5" fill="#f7e4c7" stroke="#c67a35" stroke-width="3"/><path d="M68 37v22M76 37v22M84 37v22M92 37v22M100 37v22" stroke="#c67a35" stroke-width="2.2"/><path d="M106 48h15" stroke="#9aa5a0" stroke-width="5" stroke-linecap="round"/><circle cx="127" cy="43" r="2.2" fill="none" stroke="#7d8984" stroke-width="1.8"/><circle cx="129" cy="49" r="2.2" fill="none" stroke="#7d8984" stroke-width="1.8"/><circle cx="126" cy="55" r="2.2" fill="none" stroke="#7d8984" stroke-width="1.8"/><path d="M24 31v7M17 31h14" stroke="#315bd6" stroke-width="2.2" stroke-linecap="round"/></svg>'
    }
  ]

  var state = { index: 0, spin: false }
  var lab = G ? G.create($('#scienceHubHost'), {
    camera: [6.2, 4.5, 7.2],
    target: [0, 1.52, 0],
    fov: 36,
    minDistance: 4.8,
    maxDistance: 13.6,
    groundRadius: 5.5,
    groundColor: 0xe8e4d8,
    label: '科学实验中心三维展示台，可拖动旋转查看十一个实验装置'
  }) : null
  var groups = []
  var refs = {}

  var el = {
    stations: $('#sciHubStations'), cards: $('#sciHubCards'),
    corner: $('#sciHubCorner'), hud: $('#sciHubHud'), unitHud: $('#sciHubUnitHud'),
    open: $('#sciHubOpen'), prev: $('#sciHubPrev'), next: $('#sciHubNext'),
    spin: $('#sciHubSpin'), reset: $('#sciHubReset'),
    readName: $('#sciHubReadName'), readUnit: $('#sciHubReadUnit'), readFormula: $('#sciHubReadFormula'),
    caption: $('#sciHubCaption'), metric: $('#a-metric-value'), metricState: $('#a-metric-state')
  }

  function buildShowcase() {
    if (!lab) return
    var T = lab.THREE
    var m = lab.material

    var table = new T.Mesh(new T.CylinderGeometry(2.7, 2.82, 0.22, 56), m(0xd8c5a3, { roughness: 0.82 }))
    table.position.y = 0.11
    table.castShadow = true
    table.receiveShadow = true
    lab.scene.add(table)

    var deck = new T.Mesh(new T.CylinderGeometry(2.34, 2.34, 0.08, 56), m(0xf3eee2, { roughness: 0.9 }))
    deck.position.y = 0.26
    deck.receiveShadow = true
    lab.scene.add(deck)

    var rim = new T.Mesh(new T.TorusGeometry(2.34, 0.035, 10, 72), m(0x8b9a8f, { roughness: 0.42, metalness: 0.35 }))
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.31
    lab.scene.add(rim)

    var colors = [0xd8a733, 0xc58b45, 0x7b8f88, 0x4c91a4, 0xd97a3a, 0x4f7ec9, 0x2f7d68, 0x7a5fc0, 0xb8604f, 0x3f8a85, 0xc08b3e]
    for (var i = 0; i < 11; i++) {
      var a = (i / 11) * Math.PI * 2 - Math.PI / 2
      var bead = new T.Mesh(new T.SphereGeometry(0.11, 16, 12), m(colors[i], { roughness: 0.45 }))
      bead.position.set(Math.cos(a) * 2.12, 0.36, Math.sin(a) * 2.12)
      bead.castShadow = true
      lab.scene.add(bead)
    }

    groups = [
      buildLight(), buildPendulum(), buildEarth(), buildEco(),
      buildHeat(), buildElec(), buildFloat(), buildSound(),
      buildFriction(), buildLever(), buildMagnet()
    ]
    var label = G.label(PREFIXES[0] + ' 光与影', { scale: [2.0, 0.52, 1], border: 'rgba(49,91,214,0.42)' })
    label.position.set(0, 3.9, 0)
    lab.scene.add(label)
    refs.label = label

    groups.forEach(function (g, idx) {
      g.position.y = 0.3
      g.visible = idx === 0
      lab.scene.add(g)
    })

    lab.addTick(function (dt, t) {
      if (refs.flame) {
        var pulse = 0.5 + Math.sin(t * 9.2) * 0.5
        refs.flame.scale.set(1 + pulse * 0.08, 1 + pulse * 0.16, 1 + pulse * 0.08)
        refs.flame2.scale.set(1 + pulse * 0.12, 1 + pulse * 0.22, 1 + pulse * 0.12)
        if (refs.flameLight) refs.flameLight.intensity = 0.75 + pulse * 0.35
      }
      if (refs.pendulum) refs.pendulum.rotation.z = Math.sin(t * 2.25) * 0.2
      if (refs.rainDrops) {
        for (var r = 0; r < refs.rainDrops.length; r++) {
          var drop = refs.rainDrops[r]
          var phase = (t * 0.85 + drop.userData.offset) % 1
          drop.position.y = 2.55 - phase * 1.35
          drop.position.x = drop.userData.x + Math.sin(t * 1.7 + r) * 0.04
          drop.visible = phase < 0.85
        }
      }
      if (refs.fish) {
        for (var f = 0; f < refs.fish.length; f++) {
          var item = refs.fish[f]
          var ang = t * item.userData.speed + item.userData.phase
          item.position.x = Math.cos(ang) * item.userData.radius
          item.position.z = Math.sin(ang) * item.userData.radius * 0.62
          item.position.y = item.userData.y + Math.sin(t * 1.8 + item.userData.phase) * 0.08
          item.rotation.y = -ang - Math.PI / 2
        }
      }
      if (refs.bubbles) {
        for (var b = 0; b < refs.bubbles.length; b++) {
          var bubble = refs.bubbles[b]
          var bp = (t * 0.38 + bubble.userData.offset) % 1
          bubble.position.y = 0.72 + bp * 1.52
          bubble.position.x = bubble.userData.x + Math.sin(t * 2.4 + b) * 0.08
          bubble.material.opacity = 0.55 * (1 - bp * 0.55)
        }
      }
      if (refs.bulbMat) {
        var glow = 0.78 + Math.sin(t * 3.2) * 0.18
        refs.bulbMat.emissiveIntensity = 1.2 + glow * 0.5
        if (refs.bulbLight) refs.bulbLight.intensity = 0.75 + glow * 0.35
      }
      if (refs.floatBlock) {
        refs.floatBlock.position.y = 1.78 + Math.sin(t * 1.9) * 0.035
        refs.floatHook.position.y = 2.36 + Math.sin(t * 1.9) * 0.035
      }
    })
  }

  function mesh(geo, color, x, y, z, opts) {
    var T = lab.THREE
    var node = new T.Mesh(geo, lab.material(color, opts || {}))
    node.position.set(x || 0, y || 0, z || 0)
    node.castShadow = !(opts && opts.transparent)
    node.receiveShadow = true
    return node
  }
  function box(w, h, d, color, x, y, z, opts) {
    return mesh(new lab.THREE.BoxGeometry(w, h, d), color, x, y, z, opts)
  }
  function cyl(rt, rb, h, seg, color, x, y, z, opts) {
    return mesh(new lab.THREE.CylinderGeometry(rt, rb, h, seg || 20), color, x, y, z, opts)
  }
  function sph(r, color, x, y, z, opts) {
    return mesh(new lab.THREE.SphereGeometry(r, 20, 14), color, x, y, z, opts)
  }
  function cone(r, h, seg, color, x, y, z, opts) {
    return mesh(new lab.THREE.ConeGeometry(r, h, seg || 18), color, x, y, z, opts)
  }
  function addEdges(node, color, opacity) {
    var T = lab.THREE
    node.add(new T.LineSegments(
      new T.EdgesGeometry(node.geometry),
      new T.LineBasicMaterial({ color: color || 0x18211c, transparent: true, opacity: opacity === undefined ? 0.24 : opacity })
    ))
    return node
  }
  function rayLine(points, color) {
    var T = lab.THREE
    var geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(points.length * 3), 3))
    var line = new T.Line(geo, new T.LineBasicMaterial({ color: color || 0xe0b343, transparent: true, opacity: 0.74 }))
    G.setLine(line, points)
    return line
  }

  function buildLight() {
    var g = new lab.THREE.Group()
    var body = cyl(0.16, 0.19, 0.68, 20, 0x39433f, -1.5, 0.8, 0, { roughness: 0.38, metalness: 0.5 })
    body.rotation.z = Math.PI / 2
    g.add(body)
    var head = cyl(0.27, 0.18, 0.3, 24, 0x39433f, -1.06, 0.8, 0, { roughness: 0.38, metalness: 0.5 })
    head.rotation.z = -Math.PI / 2
    g.add(head)
    var lens = cyl(0.23, 0.23, 0.045, 26, 0xffe38a, -0.89, 0.8, 0, { roughness: 0.18, emissive: 0xffb83e, emissiveIntensity: 1.4 })
    lens.rotation.z = Math.PI / 2
    g.add(lens)
    var glow = sph(0.28, 0xffe8a0, -0.82, 0.8, 0, { transparent: true, opacity: 0.22, depthWrite: false })
    g.add(glow)
    refs.glow = glow

    var block = box(0.44, 0.8, 0.56, 0xcaa070, -0.5, 1.1, 0, { roughness: 0.64 })
    addEdges(block, 0x7c5a35, 0.42)
    g.add(block)

    var screen = box(0.08, 2.0, 2.0, 0xfaf8f2, 0.5, 1.4, 0, { roughness: 0.9 })
    addEdges(screen, 0x89928c, 0.5)
    g.add(screen)
    g.add(sph(0.06, 0xffe38a, -0.86, 0.8, 0, { emissive: 0xffc84a, emissiveIntensity: 1.8 }))

    var shadow = box(0.025, 1.6, 0.84, 0x364a43, 0.56, 1.4, 0, { transparent: true, opacity: 0.58, depthWrite: false })
    g.add(shadow)
    refs.shadow = shadow

    var corners = [[1.5, 0.28], [1.5, -0.28], [0.7, 0.28], [0.7, -0.28]]
    for (var i = 0; i < corners.length; i++) {
      var cy = corners[i][0], cz = corners[i][1]
      g.add(rayLine([[-0.88, 0.8, 0], [-0.5, cy, cz], [0.52, 0.8 + (cy - 0.8) * 2, cz * 2]]))
    }
    return g
  }

  function buildPendulum() {
    var T = lab.THREE
    var g = new T.Group()
    g.add(box(2.05, 0.12, 0.9, 0x8f6a3f, 0, 0.06, 0, { roughness: 0.72 }))
    g.add(box(0.14, 2.66, 0.14, 0x8f6a3f, -0.92, 1.39, 0, { roughness: 0.72 }))
    g.add(box(0.14, 2.66, 0.14, 0x8f6a3f, 0.92, 1.39, 0, { roughness: 0.72 }))
    g.add(box(2.14, 0.16, 0.58, 0xb88a55, 0, 2.72, 0, { roughness: 0.65 }))

    var dialRim = cyl(0.57, 0.57, 0.1, 36, 0x59645f, 0, 2.06, -0.3, { roughness: 0.42, metalness: 0.38 })
    dialRim.rotation.x = Math.PI / 2
    g.add(dialRim)
    var dial = cyl(0.49, 0.49, 0.025, 36, 0xfffdf8, 0, 2.06, -0.24, { roughness: 0.9 })
    dial.rotation.x = Math.PI / 2
    g.add(dial)
    var h1 = box(0.035, 0.31, 0.02, 0x18211c, 0, 2.17, -0.21)
    h1.rotation.z = 0.35
    g.add(h1)
    var h2 = box(0.025, 0.2, 0.02, 0x315bd6, 0.08, 2.02, -0.21)
    h2.rotation.z = -1.1
    g.add(h2)
    g.add(sph(0.045, 0x18211c, 0, 2.06, -0.2))

    var pendulum = new T.Group()
    pendulum.position.set(0, 2.62, 0.14)
    var rod = cyl(0.025, 0.025, 1.38, 12, 0x7d6b4e, 0, -0.69, 0, { roughness: 0.45, metalness: 0.3 })
    pendulum.add(rod)
    var bob = sph(0.27, 0xd7ad52, 0, -1.38, 0, { roughness: 0.28, metalness: 0.72 })
    pendulum.add(bob)
    var collar = cyl(0.08, 0.08, 0.1, 16, 0xb0883d, 0, -1.1, 0, { roughness: 0.3, metalness: 0.7 })
    pendulum.add(collar)
    g.add(pendulum)
    refs.pendulum = pendulum

    g.add(box(0.12, 1.3, 0.05, 0xf4ecd8, 1.22, 1.55, 0.3, { roughness: 0.85 }))
    for (var i = 0; i < 5; i++) g.add(box(0.16, 0.025, 0.06, 0x546059, 1.22, 1.05 + i * 0.25, 0.3))
    return g
  }

  function buildEarth() {
    var T = lab.THREE
    var g = new T.Group()
    var colors = [0x69736f, 0x8d7c6b, 0xc3a068, 0x7a583d]
    for (var i = 0; i < 4; i++) {
      var gap = 0.1 + i * 0.22
      var width = (3.45 - gap) / 2
      var y = 0.24 + i * 0.46
      var left = box(width, 0.45, 2.25, colors[i], -(gap / 2 + width / 2), y, 0, { roughness: 0.88 })
      var right = box(width, 0.45, 2.25, colors[i], (gap / 2 + width / 2), y, 0, { roughness: 0.88 })
      addEdges(left, 0x26312b, 0.18)
      addEdges(right, 0x26312b, 0.18)
      g.add(left, right)
    }
    var topY = 0.24 + 3 * 0.46 + 0.24
    g.add(box(1.42, 0.07, 2.27, 0x6d9c5e, -1.02, topY, 0, { roughness: 0.95 }))
    g.add(box(1.42, 0.07, 2.27, 0x6d9c5e, 1.02, topY, 0, { roughness: 0.95 }))

    var stream = box(0.16, 1.55, 0.08, 0x5c9fbe, 0, 1.07, 0.35, { transparent: true, opacity: 0.7 })
    g.add(stream)
    g.add(box(0.5, 0.05, 0.1, 0x9ed1df, 0, 0.48, 0.35, { transparent: true, opacity: 0.72 }))

    var cloud = new T.Group()
    cloud.position.y = 2.78
    cloud.add(sph(0.38, 0xf4f8f7, -0.44, 0, 0, { roughness: 0.95 }))
    cloud.add(sph(0.5, 0xf4f8f7, 0, 0.1, 0, { roughness: 0.95 }))
    cloud.add(sph(0.38, 0xf4f8f7, 0.46, 0, 0, { roughness: 0.95 }))
    g.add(cloud)

    var drops = []
    for (var d = 0; d < 12; d++) {
      var drop = cyl(0.022, 0.022, 0.27, 8, 0x4c91a4, -0.65 + (d % 6) * 0.26, 2.3, -0.3 + Math.floor(d / 6) * 0.6, { transparent: true, opacity: 0.78 })
      drop.userData.offset = d / 12
      drop.userData.x = drop.position.x
      g.add(drop)
      drops.push(drop)
    }
    refs.rainDrops = drops

    var gaugeGlass = cyl(0.19, 0.19, 1.25, 20, 0xd6eef1, 1.85, 1.05, 0.55, { transparent: true, opacity: 0.24, roughness: 0.08 })
    gaugeGlass.material.side = T.DoubleSide
    gaugeGlass.material.depthWrite = false
    g.add(gaugeGlass)
    g.add(cyl(0.16, 0.16, 0.6, 18, 0x5c9fbe, 1.85, 0.73, 0.55, { transparent: true, opacity: 0.7 }))
    g.add(cyl(0.32, 0.32, 0.08, 24, 0x64706a, 1.85, 0.4, 0.55, { roughness: 0.45, metalness: 0.35 }))
    return g
  }

  function buildEco() {
    var T = lab.THREE
    var g = new T.Group()
    var glassMat = lab.material(0xd6eef1, { roughness: 0.06, metalness: 0.02, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false })

    var glass = new T.Mesh(new T.CylinderGeometry(1.04, 1.04, 2.5, 48, 1, true), glassMat)
    glass.position.y = 1.55
    g.add(glass)
    var bottom = new T.Mesh(new T.CylinderGeometry(1.04, 1.04, 0.05, 48), glassMat)
    bottom.position.y = 0.31
    g.add(bottom)
    var neck = new T.Mesh(new T.CylinderGeometry(0.7, 0.95, 0.25, 40, 1, true), glassMat)
    neck.position.y = 2.92
    g.add(neck)
    var cap = cyl(0.75, 0.75, 0.13, 36, 0x56625e, 0, 3.1, 0, { roughness: 0.4, metalness: 0.4 })
    g.add(cap)
    var rim = mesh(new T.TorusGeometry(1.04, 0.035, 10, 56), 0xbcd8da, 0, 2.8, 0, { roughness: 0.15, transparent: true, opacity: 0.5 })
    rim.rotation.x = Math.PI / 2
    g.add(rim)

    g.add(cyl(0.97, 0.97, 0.28, 40, 0xc7a16d, 0, 0.49, 0, { roughness: 0.95 }))
    g.add(cyl(0.94, 0.94, 1.72, 40, 0x69b3cc, 0, 1.35, 0, { roughness: 0.18, transparent: true, opacity: 0.32, depthWrite: false }))
    g.add(cyl(0.92, 0.92, 0.025, 40, 0xbce9f2, 0, 2.22, 0, { transparent: true, opacity: 0.28, depthWrite: false }))

    var plantXs = [-0.46, -0.12, 0.24, 0.54]
    var plantZs = [0.28, -0.24, 0.2, -0.26]
    for (var p = 0; p < 4; p++) {
      var baseY = 0.63
      for (var k = 0; k < 3; k++) {
        var h = 0.82 + k * 0.18 + (p % 2) * 0.12
        var blade = cone(0.06, h, 8, k === 1 ? 0x3f8a5d : 0x58a06f, plantXs[p] + (k - 1) * 0.08, baseY + h / 2, plantZs[p] + (k % 2 ? 0.06 : -0.04), { roughness: 0.8 })
        blade.rotation.z = (k - 1) * 0.16
        g.add(blade)
      }
    }

    function makeFish(scale, color) {
      var fish = new T.Group()
      var body = sph(0.5, color, 0, 0, 0, { roughness: 0.55 })
      body.scale.set(scale * 0.92, scale * 0.46, scale * 0.28)
      fish.add(body)
      var tail = cone(0.23 * scale, 0.38 * scale, 10, color, -0.52 * scale, 0, 0, { roughness: 0.55 })
      tail.rotation.z = Math.PI / 2
      fish.add(tail)
      var eye = sph(0.045 * scale, 0x18211c, 0.34 * scale, 0.08 * scale, 0.11 * scale)
      fish.add(eye)
      return fish
    }

    var fish = []
    var smallSpecs = [
      [0.46, 0.5, 1.25, 0.65, 0.9], [0.54, 2.6, 1.62, -0.55, 0.72], [0.38, 4.3, 1.04, 0.5, 1.05]
    ]
    for (var f = 0; f < smallSpecs.length; f++) {
      var spec = smallSpecs[f]
      var item = makeFish(0.48, f === 1 ? 0xe1a047 : 0xdc8a43)
      item.userData.radius = spec[0]
      item.userData.phase = spec[1]
      item.userData.y = spec[2]
      item.userData.z = spec[3]
      item.userData.speed = spec[4]
      item.position.y = spec[2]
      g.add(item)
      fish.push(item)
    }
    var big = makeFish(0.82, 0xd98038)
    big.userData.radius = 0.3
    big.userData.phase = 1.4
    big.userData.y = 1.86
    big.userData.speed = 0.42
    big.position.y = 1.86
    g.add(big)
    fish.push(big)
    refs.fish = fish

    var bubbles = []
    for (var b = 0; b < 9; b++) {
      var bubble = sph(0.035 + (b % 3) * 0.012, 0xffffff, -0.5 + (b % 5) * 0.26, 0.8, -0.3 + Math.floor(b / 5) * 0.5, { transparent: true, opacity: 0.55, depthWrite: false })
      bubble.userData.offset = b / 9
      bubble.userData.x = bubble.position.x
      g.add(bubble)
      bubbles.push(bubble)
    }
    refs.bubbles = bubbles

    var meter = box(0.42, 0.72, 0.28, 0x455a62, 1.78, 1.0, 0.45, { roughness: 0.42, metalness: 0.34 })
    addEdges(meter, 0x27353a, 0.4)
    g.add(meter)
    g.add(box(0.3, 0.22, 0.025, 0x9fdde7, 1.78, 1.14, 0.6, { emissive: 0x4c91a4, emissiveIntensity: 0.45 }))
    g.add(box(0.24, 0.035, 0.025, 0x18211c, 1.78, 0.94, 0.6))
    g.add(box(0.18, 0.035, 0.025, 0x18211c, 1.74, 0.86, 0.6))
    g.add(rayLine([[1.54, 0.85, 0.5], [1.0, 0.9, 0.25]], 0x455a62))
    return g
  }

  function buildHeat() {
    var T = lab.THREE
    var g = new T.Group()
    var standColor = 0x64706a

    for (var i = 0; i < 3; i++) {
      var a = (i / 3) * Math.PI * 2 + 0.35
      g.add(cyl(0.035, 0.045, 1.26, 10, standColor, Math.cos(a) * 0.62, 0.77, Math.sin(a) * 0.62, { roughness: 0.36, metalness: 0.5 }))
    }
    var ring = mesh(new T.TorusGeometry(0.68, 0.04, 10, 44), standColor, 0, 1.42, 0, { roughness: 0.36, metalness: 0.5 })
    ring.rotation.x = Math.PI / 2
    g.add(ring)

    g.add(cyl(0.32, 0.39, 0.62, 28, 0xb68a45, 0, 0.37, 0, { roughness: 0.3, metalness: 0.62 }))
    g.add(cyl(0.25, 0.25, 0.12, 24, 0x39433f, 0, 0.69, 0, { roughness: 0.46, metalness: 0.35 }))
    g.add(cyl(0.085, 0.085, 0.14, 16, 0xcfc4ad, 0, 0.8, 0, { roughness: 0.8 }))

    var flame = cone(0.16, 0.46, 18, 0xf2a53a, 0, 1.08, 0, { transparent: true, opacity: 0.9, emissive: 0xf28c2e, emissiveIntensity: 0.8 })
    var flame2 = cone(0.085, 0.28, 16, 0xffe38a, 0, 1.05, 0, { transparent: true, opacity: 0.92, emissive: 0xffd45c, emissiveIntensity: 1.1 })
    g.add(flame, flame2)
    refs.flame = flame
    refs.flame2 = flame2
    var flameLight = new T.PointLight(0xffa64b, 0.9, 4.5, 2)
    flameLight.position.set(0, 1.12, 0)
    g.add(flameLight)
    refs.flameLight = flameLight

    var glassMat = lab.material(0xeef8f7, { roughness: 0.06, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false })
    var beaker = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 1.3, 36, 1, true), glassMat)
    beaker.position.y = 2.08
    g.add(beaker)
    var beakerBottom = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 0.05, 36), glassMat)
    beakerBottom.position.y = 1.43
    g.add(beakerBottom)
    var lip = mesh(new T.TorusGeometry(0.68, 0.03, 10, 48), 0x9bc7cf, 0, 2.74, 0, { roughness: 0.16, transparent: true, opacity: 0.55 })
    lip.rotation.x = Math.PI / 2
    g.add(lip)
    g.add(cyl(0.62, 0.62, 0.86, 32, 0x69b3cc, 0, 1.9, 0, { roughness: 0.18, transparent: true, opacity: 0.42, depthWrite: false }))

    g.add(cyl(0.075, 0.075, 1.72, 16, 0xfffdf8, 0.92, 1.98, 0.28, { roughness: 0.3, transparent: true, opacity: 0.92 }))
    g.add(cyl(0.032, 0.032, 0.96, 12, 0xc54a34, 0.92, 1.62, 0.28, { roughness: 0.4 }))
    g.add(sph(0.085, 0xc54a34, 0.92, 1.13, 0.28))
    for (var t = 0; t < 6; t++) g.add(box(0.12, 0.025, 0.025, 0x64706a, 0.79, 1.26 + t * 0.26, 0.28))
    return g
  }

  function buildElec() {
    var T = lab.THREE
    var g = new T.Group()
    var board = box(3.15, 0.12, 1.9, 0xd9c7a5, 0, 0.34, 0, { roughness: 0.82 })
    addEdges(board, 0x7f6544, 0.28)
    g.add(board)

    var wireColor = 0x7b8781
    g.add(box(2.55, 0.045, 0.045, wireColor, 0.02, 0.43, 0.76, { roughness: 0.5, metalness: 0.34 }))
    g.add(box(2.55, 0.045, 0.045, wireColor, 0.02, 0.43, -0.76, { roughness: 0.5, metalness: 0.34 }))
    g.add(box(0.045, 0.045, 0.72, wireColor, -1.26, 0.43, 0.64, { roughness: 0.5, metalness: 0.34 }))
    g.add(box(0.045, 0.045, 1.2, wireColor, 1.28, 0.43, -0.37, { roughness: 0.5, metalness: 0.34 }))
    g.add(box(0.045, 0.045, 0.62, wireColor, 0.14, 0.43, -0.76, { roughness: 0.5, metalness: 0.34 }))
    g.add(box(0.045, 0.045, 0.46, wireColor, -1.26, 0.43, 0.52, { roughness: 0.5, metalness: 0.34 }))

    g.add(box(0.72, 0.38, 0.36, 0x3f765e, -0.92, 0.61, 0.38, { roughness: 0.54 }))
    g.add(cyl(0.06, 0.06, 0.08, 14, 0xd8b04e, -0.68, 0.84, 0.38, { roughness: 0.3, metalness: 0.7 }))
    g.add(cyl(0.06, 0.06, 0.08, 14, 0x8b9a94, -1.16, 0.84, 0.38, { roughness: 0.3, metalness: 0.7 }))

    g.add(box(0.56, 0.13, 0.34, 0x59645f, 0.06, 0.47, 0.66, { roughness: 0.46, metalness: 0.3 }))
    var lever = box(0.46, 0.075, 0.1, 0xd8b04e, 0.06, 0.64, 0.66, { roughness: 0.32, metalness: 0.62 })
    lever.rotation.z = -0.28
    g.add(lever)
    g.add(cyl(0.05, 0.05, 0.11, 12, 0x2f7d68, 0.26, 0.58, 0.66, { roughness: 0.3, metalness: 0.5 }))

    g.add(cyl(0.17, 0.17, 0.2, 22, 0x64706a, 1.04, 0.52, 0.16, { roughness: 0.38, metalness: 0.48 }))
    var bulbMat = lab.material(0xfff2a6, { roughness: 0.14, transparent: true, opacity: 0.9, emissive: 0xffb938, emissiveIntensity: 1.45 })
    var bulb = new T.Mesh(new T.SphereGeometry(0.32, 26, 18), bulbMat)
    bulb.position.set(1.04, 0.91, 0.16)
    g.add(bulb)
    refs.bulbMat = bulbMat
    var bulbLight = new T.PointLight(0xffc24d, 0.95, 4.2, 2)
    bulbLight.position.set(1.04, 0.95, 0.16)
    g.add(bulbLight)
    refs.bulbLight = bulbLight
    g.add(rayLine([[0.7, 0.96, 0.6], [0.84, 0.96, 0.5], [0.84, 0.72, 0.3], [1.04, 0.55, 0.2]], 0xffd66b))

    g.add(box(0.76, 0.5, 0.24, 0x455a62, 0.05, 0.67, -0.52, { roughness: 0.42, metalness: 0.34 }))
    var dial = cyl(0.2, 0.2, 0.025, 28, 0xfffdf8, 0.05, 0.68, -0.39, { roughness: 0.9 })
    dial.rotation.x = Math.PI / 2
    g.add(dial)
    var needle = box(0.025, 0.17, 0.02, 0xc54a34, 0.12, 0.74, -0.37)
    needle.rotation.z = -0.6
    g.add(needle)
    return g
  }

  function buildFloat() {
    var T = lab.THREE
    var g = new T.Group()
    g.add(box(3.18, 0.12, 1.96, 0x64706a, 0, 0.28, 0, { roughness: 0.45, metalness: 0.35 }))
    var glassMat = lab.material(0xe4f2f4, { roughness: 0.06, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false })
    var tank = new T.Mesh(new T.BoxGeometry(3.0, 1.45, 1.8), glassMat)
    tank.position.y = 1.06
    g.add(tank)
    g.add(box(2.86, 1.08, 1.66, 0x69b3cc, 0, 0.97, 0, { roughness: 0.18, transparent: true, opacity: 0.32, depthWrite: false }))
    g.add(box(2.86, 0.025, 1.66, 0xbce9f2, 0, 1.52, 0, { transparent: true, opacity: 0.3, depthWrite: false }))
    var edge = addEdges(tank, 0x4c91a4, 0.34)
    g.add(edge)

    for (var m = 0; m < 4; m++) g.add(box(0.2, 0.025, 0.025, 0x46555a, -1.2 + m * 0.3, 1.26, 0.86))
    var block = box(0.72, 0.72, 0.72, 0xcaa070, -0.45, 1.62, 0.05, { roughness: 0.64 })
    addEdges(block, 0x7c5a35, 0.42)
    g.add(block)
    refs.floatBlock = block

    g.add(cyl(0.06, 0.075, 2.0, 14, 0x7a8580, 1.06, 1.3, -0.35, { roughness: 0.36, metalness: 0.52 }))
    g.add(box(1.55, 0.08, 0.08, 0x66716c, 0.3, 2.31, -0.35, { roughness: 0.38, metalness: 0.48 }))
    g.add(box(0.42, 0.06, 0.42, 0x66716c, 1.06, 0.3, -0.35, { roughness: 0.4, metalness: 0.4 }))
    g.add(cyl(0.095, 0.095, 0.4, 16, 0xd8b04e, -0.45, 2.12, 0.05, { roughness: 0.32, metalness: 0.62 }))
    for (var s = 0; s < 4; s++) g.add(box(0.2, 0.022, 0.022, 0x59645f, -0.45, 2.26 - s * 0.1, 0.1))
    var hook = new T.Group()
    hook.position.set(-0.45, 1.92, 0.05)
    hook.add(cyl(0.018, 0.018, 0.3, 8, 0x59645f, 0, 0.04, 0))
    g.add(hook)
    refs.floatHook = hook

    var up = G.arrow(0x2f7d68, { radius: 0.04 })
    up.position.set(0.18, 1.32, 0.55)
    up.setLength(0.76)
    g.add(up)
    var down = G.arrow(0xc54a34, { radius: 0.04 })
    down.position.set(-0.78, 2.08, 0.55)
    down.rotation.z = Math.PI
    down.setLength(0.76)
    g.add(down)
    return g
  }

  function buildSound() {
    var T = lab.THREE
    var g = new T.Group()
    g.add(box(2.45, 0.16, 0.84, 0xb88a55, 0, 0.08, 0, { roughness: 0.72 }))
    g.add(box(0.58, 0.1, 0.3, 0xc8d0cb, 0, 0.3, 0, { roughness: 0.3, metalness: 0.68 }))
    g.add(cyl(0.05, 0.06, 0.5, 14, 0xc8d0cb, 0, 0.58, 0, { roughness: 0.3, metalness: 0.68 }))
    g.add(box(0.48, 0.13, 0.2, 0xc8d0cb, 0, 0.86, 0, { roughness: 0.3, metalness: 0.68 }))
    g.add(cyl(0.055, 0.065, 0.9, 14, 0xc8d0cb, -0.18, 1.38, 0, { roughness: 0.3, metalness: 0.68 }))
    g.add(cyl(0.055, 0.065, 0.9, 14, 0xc8d0cb, 0.18, 1.38, 0, { roughness: 0.3, metalness: 0.68 }))
    for (var r = 0; r < 3; r++) {
      var ring = new T.Mesh(new T.TorusGeometry(0.62 + r * 0.22, 0.014, 6, 44), new T.MeshBasicMaterial({ color: 0x315bd6, transparent: true, opacity: 0.2 - r * 0.04, depthWrite: false }))
      ring.position.set(0, 1.38, 0.06)
      g.add(ring)
    }
    g.add(box(1.12, 0.92, 0.26, 0x39433f, 1.25, 0.55, -0.42, { roughness: 0.42, metalness: 0.3 }))
    g.add(box(0.88, 0.68, 0.04, 0xf8f3e6, 1.25, 0.59, -0.28, { roughness: 0.9 }))
    g.add(box(0.68, 0.055, 0.02, 0x315bd6, 1.25, 0.67, -0.255))
    g.add(box(0.5, 0.045, 0.02, 0x18714c, 1.25, 0.49, -0.255))
    var mallet = cyl(0.04, 0.045, 0.9, 12, 0x8f6a3f, -1.42, 0.58, 0.48, { roughness: 0.66 })
    mallet.rotation.z = -0.46
    g.add(mallet)
    g.add(sph(0.12, 0x3d4542, -1.62, 0.97, 0.48, { roughness: 0.82 }))
    return g
  }

  function buildFriction() {
    var T = lab.THREE
    var g = new T.Group()
    g.add(box(2.85, 0.13, 1.06, 0xd2aa71, 0, 0.075, 0, { roughness: 0.74 }))
    for (var i = 0; i < 9; i++) g.add(box(0.08, 0.08, 0.08, 0x8d6b43, -1.16 + i * 0.27, 0.17, 0.43, { roughness: 0.9 }))
    var block = box(0.68, 0.56, 0.6, 0xd2a15f, -0.62, 0.46, 0, { roughness: 0.7 })
    addEdges(block, 0x6e4f2a, 0.42)
    g.add(block)
    g.add(box(1.04, 0.34, 0.34, 0x3d4744, 0.93, 0.38, 0, { roughness: 0.4, metalness: 0.34 }))
    g.add(box(0.82, 0.24, 0.035, 0xf8f3e6, 0.93, 0.38, 0.18, { roughness: 0.9 }))
    g.add(cyl(0.025, 0.025, 0.48, 8, 0x4e5652, 0.12, 0.42, 0, { roughness: 0.8 }))
    var pull = G.arrow(0x315bd6, { radius: 0.04 })
    pull.position.set(-0.2, 0.46, 0.37)
    pull.rotation.z = -Math.PI / 2
    pull.setLength(0.6)
    g.add(pull)
    var fric = G.arrow(0xc54a34, { radius: 0.04 })
    fric.position.set(-0.98, 0.46, 0.37)
    fric.rotation.z = Math.PI / 2
    fric.setLength(0.6)
    g.add(fric)
    return g
  }

  function buildLever() {
    var T = lab.THREE
    var g = new T.Group()
    g.add(box(0.95, 0.07, 0.66, 0x59645f, 0, 0.04, 0, { roughness: 0.42, metalness: 0.34 }))
    g.add(cone(0.43, 0.8, 4, 0x66736d, 0, 0.47, 0, { roughness: 0.4, metalness: 0.42 }))
    g.add(box(3.1, 0.14, 0.36, 0xd6a867, 0, 0.94, 0, { roughness: 0.68 }))
    g.add(cyl(0.08, 0.08, 0.46, 16, 0xd8b04e, 0, 0.94, 0, { roughness: 0.3, metalness: 0.64 }))
    ;[-1.08, 1.08].forEach(function (x, idx) {
      g.add(cyl(0.022, 0.022, 0.48, 8, 0x7b8781, x, 0.74, 0, { roughness: 0.5, metalness: 0.3 }))
      g.add(cyl(0.2, 0.22, 0.42, 20, idx ? 0xe0a35e : 0x2f7d68, x, 0.38, 0, { roughness: 0.38, metalness: 0.45 }))
      var arrow = G.arrow(idx ? 0xb96812 : 0x18714c, { radius: 0.035 })
      arrow.position.set(x + (idx ? 0.34 : -0.34), 0.88, 0.34)
      arrow.rotation.z = Math.PI
      arrow.setLength(0.54)
      g.add(arrow)
    })
    return g
  }

  function buildMagnet() {
    var T = lab.THREE
    var g = new T.Group()
    g.add(box(0.86, 0.44, 0.64, 0x39433f, -1.16, 0.25, -0.22, { roughness: 0.44, metalness: 0.26 }))
    g.add(box(0.9, 0.09, 0.68, 0xd8b04e, -1.16, 0.35, -0.22, { roughness: 0.34, metalness: 0.54 }))
    for (var i = 0; i < 6; i++) {
      var ring = mesh(new T.TorusGeometry(0.21, 0.036, 8, 24), 0xc67a35, -0.36 + i * 0.14, 0.8, 0, { roughness: 0.3, metalness: 0.62 })
      ring.rotation.y = Math.PI / 2
      g.add(ring)
    }
    var rod = cyl(0.07, 0.07, 2.05, 18, 0x9aa5a0, 0.25, 0.8, 0, { roughness: 0.32, metalness: 0.72 })
    rod.rotation.z = Math.PI / 2
    g.add(rod)
    var tip = cone(0.07, 0.25, 16, 0x9aa5a0, 1.4, 0.8, 0, { roughness: 0.32, metalness: 0.72 })
    tip.rotation.z = -Math.PI / 2
    g.add(tip)
    g.add(box(0.9, 0.15, 0.56, 0x2e3739, 1.08, 0.12, 0.5, { roughness: 0.5, metalness: 0.2 }))
    g.add(box(0.72, 0.07, 0.1, 0xd39b47, 1.1, 0.27, 0.5, { roughness: 0.26, metalness: 0.64 }))
    for (var f = 0; f < 2; f++) {
      var field = new T.Mesh(new T.TorusGeometry(0.38 + f * 0.18, 0.014, 6, 40), new T.MeshBasicMaterial({ color: 0x315bd6, transparent: true, opacity: 0.24 - f * 0.06, depthWrite: false }))
      field.rotation.y = Math.PI / 2
      field.position.set(1.12 + f * 0.14, 0.8, 0)
      g.add(field)
    }
    for (var c = 0; c < 8; c++) {
      var clip = mesh(new T.TorusGeometry(0.052, 0.012, 6, 14, Math.PI * 1.65), 0xaeb8b3, 1.35 + (c % 2) * 0.11, 0.62 - Math.floor(c / 2) * 0.11, -0.2 + (c % 4) * 0.12, { roughness: 0.26, metalness: 0.72 })
      clip.scale.set(0.7, 1.3, 1)
      g.add(clip)
    }
    g.add(rayLine([[-0.72, 0.42, -0.22], [-0.42, 0.64, 0], [-0.36, 0.8, 0]], 0xc67a35))
    g.add(rayLine([[0.64, 0.8, 0], [0.95, 0.56, 0.45], [1.08, 0.3, 0.5]], 0xc67a35))
    return g
  }

  function buildMenus() {
    el.stations.innerHTML = STATIONS.map(function (s, i) {
      return '<button type="button" class="hub-station" data-idx="' + i + '" role="tab" aria-selected="false">' +
        '<i>' + String(i + 1).padStart(2, '0') + '</i>' +
        '<span><b>' + PREFIXES[i] + ' ' + s.name + '</b><small>' + s.short + '</small></span>' +
        '<em>→</em></button>'
    }).join('')
    el.cards.innerHTML = STATIONS.map(function (s, i) {
      return '<article class="hub-card" data-idx="' + i + '">' +
        '<div class="hub-mini" aria-hidden="true">' + s.icon + '</div>' +
        '<div class="hub-card-body">' +
        '<span class="num">' + String(i + 1).padStart(2, '0') + ' / ' + s.key.toUpperCase() + '</span>' +
        '<h3>' + PREFIXES[i] + ' ' + s.name + '</h3>' +
        '<p>' + s.caption + '</p>' +
        '<div class="chips"><span class="chip">' + s.unit + '</span><span class="chip">' + s.formula + '</span></div>' +
        '<a class="a-btn blue" href="' + s.file + '">进入 3D 实验 →</a>' +
        '</div></article>'
    }).join('')
  }

  function render() {
    var s = STATIONS[state.index]
    if (groups.length) {
      groups.forEach(function (g, i) { g.visible = i === state.index })
    }
    if (refs.label) refs.label.setText(PREFIXES[state.index] + ' ' + s.name)
    el.corner.textContent = PREFIXES[state.index] + ' ' + s.name
    el.hud.textContent = '拖动旋转 · 第 ' + (state.index + 1) + ' / ' + STATIONS.length + ' 工位'
    el.unitHud.textContent = s.unit
    el.open.href = s.file
    el.open.textContent = '打开 ' + s.name + ' →'
    el.readName.textContent = PREFIXES[state.index] + ' ' + s.name
    el.readUnit.textContent = s.unit
    el.readFormula.textContent = s.formula
    el.caption.textContent = s.caption
    if (el.metric) el.metric.textContent = String(STATIONS.length)
    if (el.metricState) el.metricState.textContent = STATIONS.length + ' 个独立 3D 实验 · 任选工位'
    A.$$('.hub-station', el.stations).forEach(function (btn, i) {
      var on = i === state.index
      btn.classList.toggle('is-active', on)
      btn.setAttribute('aria-selected', on ? 'true' : 'false')
    })
    A.$$('.hub-card', el.cards).forEach(function (card, i) {
      var on = i === state.index
      card.classList.toggle('is-active', on)
      card.setAttribute('aria-current', on ? 'true' : 'false')
    })
  }

  function select(idx) {
    state.index = (idx + STATIONS.length) % STATIONS.length
    if (lab) lab.reset()
    render()
  }

  function setSpin(on) {
    state.spin = !!on
    if (lab && lab.controls) {
      lab.controls.autoRotate = state.spin
      lab.controls.autoRotateSpeed = 1.15
    }
    el.spin.classList.toggle('active', state.spin)
    el.spin.setAttribute('aria-pressed', state.spin ? 'true' : 'false')
    el.spin.textContent = state.spin ? '⏸ 停止旋转' : '⟳ 自动旋转'
  }

  buildMenus()
  if (lab) buildShowcase()

  el.stations.addEventListener('click', function (ev) {
    var btn = ev.target.closest('.hub-station')
    if (btn) select(Number(btn.dataset.idx))
  })
  el.cards.addEventListener('click', function (ev) {
    if (ev.target.closest('a')) return
    var card = ev.target.closest('.hub-card')
    if (!card) return
    select(Number(card.dataset.idx))
    var board = document.querySelector('.a-board')
    if (board && board.scrollIntoView) board.scrollIntoView({ behavior: A.reduced ? 'auto' : 'smooth', block: 'center' })
  })
  el.prev.addEventListener('click', function () { select(state.index - 1) })
  el.next.addEventListener('click', function () { select(state.index + 1) })
  el.spin.addEventListener('click', function () { setSpin(!state.spin) })
  el.reset.addEventListener('click', function () {
    if (!lab) return
    lab.reset()
    if (lab.controls) lab.controls.autoRotate = state.spin
  })
  window.addEventListener('keydown', function (ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return
    var tag = ev.target && ev.target.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); select(state.index - 1) }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); select(state.index + 1) }
  })

  render()
})()
