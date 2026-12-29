// 自己走的时候屏幕上的东西（第七轮）：头顶冒的话、现在能做的事、三选一的小纸条、左下角的摇杆、下面一排脾气按钮。
// 都是普通网页元素，盖在画面上，字一直清楚。样子在 index.html 的样式里。
// 这个文件是自己新写的。
import * as T from 'three'

const $ = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }

/** 头顶冒的话。who 要有 x、y、z 和 tall()。 */
export function makeBubbles(layer) {
  const list = [], v = new T.Vector3()
  function say(who, text, sec = 2.6) {
    const old = list.find(b => b.who === who)
    if (old) { old.el.remove(); list.splice(list.indexOf(old), 1) }
    const el = $('div', 'bubble', text)
    if (text.length <= 2) el.classList.add('tiny')
    layer.append(el)
    list.push({ who, el, left: sec, wide: null })
  }
  function update(dt, camera, w, h, far) {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i]
      b.left -= dt
      if (b.left <= 0) { b.el.remove(); list.splice(i, 1); continue }
      v.set(b.who.x, b.who.y + b.who.tall() + 0.12, b.who.z)
      const d = v.distanceTo(camera.position)
      v.project(camera)
      const off = v.z > 1 || d > far || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.15
      b.el.style.opacity = off ? 0 : Math.min(1, b.left * 3)
      b.wide ??= b.el.offsetWidth / 2
      const x = Math.max(b.wide + 8, Math.min(w - b.wide - 8, (v.x + 1) / 2 * w))
      b.el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px)`
    }
  }
  function clear() { for (const b of list) b.el.remove(); list.length = 0 }
  return { say, update, clear, list }
}

export function makeUI(root) {
  const el = id => root.querySelector('#' + id)
  const actsBox = el('acts'), askBox = el('ask'), toastBox = el('toast')
  const KEYS = ['E', 'R', 'T', 'G']
  let actions = [], shownKey = '', toastLeft = 0, question = null
  // 第十一轮：按 E R T G 时按钮还没出来（刚走到、上一件事刚做完），记住 0.1 秒（6 帧），按钮一出来就照办
  let pending = null

  /** 现在站的地方能做的事：[{ id, label, run }]，最多四件。 */
  function setActions(list) {
    actions = list.slice(0, KEYS.length)
    if (pending && actions[pending.i] && !question) { const a = actions[pending.i]; pending = null; setTimeout(() => a.run(), 0) }
    const key = actions.map(a => a.id + a.label).join('|')
    if (key === shownKey) return
    shownKey = key
    actsBox.replaceChildren(...actions.map((a, i) => {
      const b = $('button', 'act')
      b.append($('kbd', '', KEYS[i]), $('span', '', a.label))
      b.addEventListener('click', () => { const now = actions[i]; if (now) now.run() })
      return b
    }))
  }
  function key(k) {
    if (question) { const i = Number(k) - 1; if (question.options[i] !== undefined) { pick(i); return true } }
    const i = KEYS.indexOf(k.toUpperCase())
    if (i >= 0 && actions[i] && !question) { actions[i].run(); return true }
    if (i >= 0 && !question) pending = { i, left: 0.1 }
    return false
  }
  function pick(i) { const q = question; closeAsk(); if (q) q.value = i }
  function closeAsk() { question = null; askBox.classList.remove('open') }
  /** 问一句，让玩家选。返回一个盒子，选好以后 value 变成第几个。 */
  function ask(text, options) {
    question = { value: null, options }
    askBox.replaceChildren($('p', '', text), ...options.map((o, i) => {
      const b = $('button', ''); b.append($('kbd', '', String(i + 1)), $('span', '', o))
      b.addEventListener('click', () => pick(i))
      return b
    }))
    askBox.classList.add('open')
    return question
  }
  function toast(text, sec = 3.2) { toastBox.textContent = text; toastBox.classList.add('open'); toastLeft = sec }
  function update(dt) { if (pending && (pending.left -= dt) <= 0) pending = null; if (toastLeft > 0 && (toastLeft -= dt) <= 0) toastBox.classList.remove('open') }

  // 左下角的摇杆（触屏和鼠标都能用）：推到边上就是跑
  const stick = { x: 0, y: 0 }, pad = document.getElementById('stick'), knob = pad.firstElementChild
  let finger = null
  const moveKnob = e => {
    const r = pad.getBoundingClientRect(), R = r.width / 2
    let dx = (e.clientX - r.left - R) / (R * 0.75), dy = (e.clientY - r.top - R) / (R * 0.75)
    const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d }
    stick.x = dx; stick.y = -dy
    knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`
  }
  pad.addEventListener('pointerdown', e => { finger = e.pointerId; pad.setPointerCapture(finger); moveKnob(e); e.preventDefault() })
  pad.addEventListener('pointermove', e => { if (e.pointerId === finger) moveKnob(e) })
  const drop = e => { if (e.pointerId !== finger) return; finger = null; stick.x = stick.y = 0; knob.style.transform = '' }
  pad.addEventListener('pointerup', drop); pad.addEventListener('pointercancel', drop)

  return { setActions, key, ask, closeAsk, toast, update, stick, el, get asking() { return !!question }, get actions() { return actions } }
}

/** 一小把会飞的小东西。第九轮：不再一律是小圆球。
 *  kind：'dust' 一小团贴着地散开的软尘土；'flake' 翻着飞的小叶片；默认是顺着飞的方向拉长的小水珠、雪渣。 */
export function makeBits(scene) {
  const N = 240, group = new T.Group(); scene.add(group)
  const leaf = new T.BufferGeometry(); leaf.setAttribute('position', new T.Float32BufferAttribute([0, 0, 1.5, 0.75, 0.15, 0.2, 0, 0, -1.2, -0.75, 0.15, 0.2], 3)); leaf.setIndex([0, 1, 2, 0, 2, 3]); leaf.computeVertexNormals()
  const c = document.createElement('canvas'); c.width = c.height = 64
  { const g = c.getContext('2d'), h = [[32, 34, 26], [20, 38, 16], [44, 40, 16], [30, 22, 15]]; for (const [x, y, r] of h) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,0.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) } }
  const sets = {
    drop: new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ emissive: 0x333333 }), N),
    flake: new T.InstancedMesh(leaf, new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0x2a1a10 }), N),
    dust: new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0.6, depthWrite: false }), N),
  }
  for (const m of Object.values(sets)) { m.frustumCulled = false; m.setColorAt(0, new T.Color()); m.bits = Array.from({ length: N }, () => ({ life: 0 })); m.next = 0; m.live = 0; group.add(m) }
  sets.dust.renderOrder = 5
  const col = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s3 = new T.Vector3(), v = new T.Vector3(), Z = new T.Vector3(0, 0, 1), NONE = new T.Matrix4().makeScale(0, 0, 0)
  const out = { camera: null }
  out.burst = (x, y, z, o = {}) => {
    const M = sets[o.kind] || sets.drop, dust = o.kind === 'dust'
    for (let i = 0; i < (o.n ?? 14); i++) {
      const a = Math.random() * 6.28, s = (o.speed ?? 1.2) * (0.4 + Math.random() * 0.6), life = dust ? 0.6 + Math.random() * 0.5 : 0.5 + Math.random() * 0.5
      M.bits[M.next] = { x, y, z, vx: Math.cos(a) * s, vy: (o.up ?? 1.2) * (0.5 + Math.random()) * (dust ? 0.45 : 1), vz: Math.sin(a) * s, life, full: life, spin: Math.random() * 6, size: (o.size ?? (dust ? 0.17 : o.kind === 'flake' ? 0.032 : 0.016)) * (0.6 + Math.random() * 0.8), floor: o.floor ?? y - 1 }
      M.setColorAt(M.next, col.set(o.color ?? 0xffffff)); M.next = (M.next + 1) % N
    }
    M.instanceColor.needsUpdate = true; M.live = 1.6
  }
  out.update = dt => {
    for (const [k, M] of Object.entries(sets)) {
      M.visible = M.live > 0; if (!M.visible) continue
      M.live -= dt
      M.bits.forEach((b, i) => {
        if (b.life <= 0) { M.setMatrixAt(i, NONE); return }
        b.life -= dt
        if (k === 'dust') { b.vx *= 1 - 3 * dt; b.vz *= 1 - 3 * dt; b.vy *= 1 - 2 * dt } else b.vy -= (k === 'flake' ? 2.2 : 5) * dt
        b.x += b.vx * dt; b.y = Math.max(b.floor, b.y + b.vy * dt); b.z += b.vz * dt
        const u = Math.max(0, b.life / b.full); p.set(b.x, b.y, b.z)
        if (k === 'dust') { const s = b.size * (1.7 - 0.9 * u) * Math.min(1, u * 2.2); if (out.camera) q.copy(out.camera.quaternion); p.y += s * 0.3; s3.setScalar(s) }
        else if (k === 'flake') { q.setFromEuler(e.set(b.spin + b.life * 7, b.spin * 2, b.life * 5)); s3.setScalar(b.size * Math.min(1, u * 4)) }
        else { v.set(b.vx, b.vy, b.vz); const L = v.length(); q.setFromUnitVectors(Z, L > 0.01 ? v.divideScalar(L) : Z); const s = b.size * Math.min(1, u * 4); s3.set(s, s, s * (1 + Math.min(1.6, L * 0.7))) }
        M.setMatrixAt(i, m.compose(p, q, s3))
      })
      M.instanceMatrix.needsUpdate = true
    }
  }
  out.update(0)
  return out
}
