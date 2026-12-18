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

  /** 现在站的地方能做的事：[{ id, label, run }]，最多四件。 */
  function setActions(list) {
    actions = list.slice(0, KEYS.length)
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
  function update(dt) { if (toastLeft > 0 && (toastLeft -= dt) <= 0) toastBox.classList.remove('open') }

  // 左下角的摇杆（触屏和鼠标都能用）：推到边上就是跑
  const stick = { x: 0, y: 0 }, pad = el('stick'), knob = pad.firstElementChild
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

/** 一小把会飞的小颗粒：雪渣、酸出来的眼泪、水花、尘土。 */
export function makeBits(scene) {
  const N = 220, mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ emissive: 0x333333 }), N)
  mesh.frustumCulled = false
  mesh.setColorAt(0, new T.Color())
  scene.add(mesh)
  const bits = Array.from({ length: N }, () => ({ life: 0 })), m = new T.Matrix4(), c = new T.Color()
  let next = 0
  function burst(x, y, z, o = {}) {
    for (let i = 0; i < (o.n ?? 14); i++) {
      const a = Math.random() * 6.28, s = (o.speed ?? 1.2) * (0.4 + Math.random() * 0.6)
      Object.assign(bits[next], { x, y, z, vx: Math.cos(a) * s, vy: (o.up ?? 1.2) * (0.5 + Math.random()), vz: Math.sin(a) * s, life: 0.5 + Math.random() * 0.5, size: (o.size ?? 0.025) * (0.6 + Math.random() * 0.8), floor: o.floor ?? y - 1 })
      mesh.setColorAt(next, c.set(o.color ?? 0xffffff))
      next = (next + 1) % N
    }
    mesh.instanceColor.needsUpdate = true
  }
  function update(dt) {
    bits.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt; b.vy -= 5 * dt
        b.x += b.vx * dt; b.y = Math.max(b.floor, b.y + b.vy * dt); b.z += b.vz * dt
      }
      const s = b.life > 0 ? b.size * Math.min(1, b.life * 4) : 0
      m.makeScale(s, s, s); if (s) m.setPosition(b.x, b.y, b.z)
      mesh.setMatrixAt(i, m)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  update(0)
  return { burst, update }
}
