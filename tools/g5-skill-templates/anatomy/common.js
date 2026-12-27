(function () {
  'use strict'

  var NS = 'http://www.w3.org/2000/svg'
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function svg(tag, attrs, text) {
    var node = document.createElementNS(NS, tag)
    if (attrs) for (var key in attrs) {
      if (attrs[key] === null || attrs[key] === undefined) continue
      node.setAttribute(key, String(attrs[key]))
    }
    if (text !== undefined && text !== null) node.textContent = String(text)
    return node
  }

  function setAttrs(node, attrs) {
    if (!node || !attrs) return node
    for (var key in attrs) {
      if (attrs[key] === null || attrs[key] === undefined) continue
      node.setAttribute(key, String(attrs[key]))
    }
    return node
  }

  function fmt(value, digits) {
    var d = digits === undefined ? 1 : digits
    var n = Number(value)
    if (!isFinite(n)) return '—'
    var out = n.toFixed(d)
    if (d > 0) out = out.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')
    return out
  }

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)) }
  function mix(a, b, t) { return a + (b - a) * t }

  function bindRange(input, onChange) {
    if (!input) return null
    var fill = function () {
      var min = Number(input.min || 0), max = Number(input.max || 100)
      var p = max === min ? 0 : ((Number(input.value) - min) / (max - min)) * 100
      input.style.setProperty('--p', p.toFixed(1) + '%')
    }
    input.addEventListener('input', function () {
      fill()
      onChange(Number(input.value), input)
    })
    fill()
    return input
  }

  function animate(duration, step, done) {
    if (reduced || duration <= 0) {
      step(1)
      if (done) done()
      return function () {}
    }
    var start = 0
    var raf = 0
    var cancelled = false
    function frame(now) {
      if (cancelled) return
      if (!start) start = now
      var t = clamp((now - start) / duration, 0, 1)
      step(t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
      if (t < 1) raf = requestAnimationFrame(frame)
      else if (done) done()
    }
    raf = requestAnimationFrame(frame)
    return function () { cancelled = true; cancelAnimationFrame(raf) }
  }

  function setActive(buttons, active) {
    buttons.forEach(function (btn) {
      var on = btn === active || btn.dataset.step === String(active) || btn.dataset.value === String(active)
      btn.classList.toggle('active', on)
      if (btn.hasAttribute('aria-pressed')) btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    })
  }

  function handshake() {
    var cid = (location.pathname.split('/').filter(Boolean).pop() || '').replace(/\.html$/, '')
    function send(phase) {
      try { parent.postMessage({ version: 1, type: 'xiaobai:courseware-startup', courseId: cid, phase: phase }, '*') } catch (e) {}
    }
    send('document-loaded')
    window.addEventListener('load', function () { send('ready') })
    setTimeout(function () { send('ready') }, 1200)
  }

  window.G5A = {
    NS: NS,
    reduced: reduced,
    $: $,
    $$: $$,
    svg: svg,
    setAttrs: setAttrs,
    fmt: fmt,
    clamp: clamp,
    mix: mix,
    bindRange: bindRange,
    animate: animate,
    setActive: setActive,
    handshake: handshake,
  }

  handshake()
})()
