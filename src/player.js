// 自己带着 Punch 走（第七轮，2026-12-18）：第三人称的镜头、走位、爬山、过桥、游水、跳，还有他的脾气。
//
// 走：W A S D 或方向键（触屏用左下角的摇杆），按住 Shift 跑，空格跳；点一下地面，他自己走过去；拖动转镜头，滚轮拉远拉近。
// 山都能爬：坡陡了他会手脚并用往上爬，奥兰自动趴到背上；下水就游；桥、吊桥、缆车站都站得上去。
// 奥兰：白天是玩偶，抱着、背着、拽着走，或者放在地上；夜里活过来，自己跟在旁边走（和原来的设定一样）。
//
// 高度的主权意识：Punch 不是棋子。
//   他可以说不（N）、发脾气（B）、找伙伴打闹（F），随时都行；正做着什么，推一下摇杆就能走，谁也不拦。
//   你叫他做事，他也会自己拿主意：同一件事叫多了，他可能说不；再好好问一次，他也许就答应了。
//   你不动他的时候，他自己找事做。
// 做每件事用的是一步一步的「剧本」（生成器函数），写在 acts.js。
// 这个文件是自己新写的。
import * as T from 'three'
import { turnGap } from './cast.js'
import { placeDist, MOUNTAINS, HUAGUO, PLACES } from './layout.js'
import { mountainH } from './island.js'

const WALK = 1.15, RUN = 3.3, SWIM = 0.95, G = 8.5, FOV = 46
export const REF = 10      // 透视镜头下，光点的大小按离镜头 10 的地方算

// 奥兰在 Punch 身边的位置（Punch 自己的坐标，面朝 +z）
const ORAN = {
  hug: { pos: [0, 0.02, 0.2], turn: Math.PI, scale: 0.72 },
  back: { pos: [0, 0.3, -0.17], turn: 0, scale: 0.66 },
  drag: { pos: [0.3, 0, -0.52], turn: 0.15, scale: 0.8 },
  walk: { pos: [0.46, 0, -0.05], turn: 0, scale: 0.85 },
  side: { pos: [0.42, 0, 0.04], turn: -0.5, scale: 0.85 },
}

const NO = ['不要。', '我不想。', '现在不行，我在想事情。', '哼，我自己决定。', '先等等，云很好看。', '不。这是我的岛。']
const OKAY = ['……好吧。', '那就一小会儿。', '行，是我自己想去的。', '好吧，看在奥兰的份上。']
const IDLE = [
  { clip: 'look_up', sec: 6, lines: ['那朵云像香蕉。', '风好软。', '今天也是我的。'] },
  { clip: 'hold', sec: 6, lines: ['奥兰，你冷不冷？', '奥兰，抱紧。'] },
  { clip: 'groom', sec: 6, lines: ['奥兰的毛又打结了。', '给奥兰梳梳头。'] },
  { clip: 'sit', sec: 7, lines: ['我想坐一会儿。', '不急。'] },
  { clip: 'wave', sec: 3, lines: ['喂！', '有人吗？'] },
]
const pick = a => a[Math.floor(Math.random() * a.length)]

export function makePlayer({ scene, dom, friends, world, ui, bubbles, bits, grain }) {
  const S = friends.state
  const camera = new T.PerspectiveCamera(FOV, 1, 0.08, 900)
  const cam = { yaw: 0, pitch: 0.32, dist: 3.1, eye: new T.Vector3(), look: new T.Vector3(), real: 3.1, touched: 0 }

  const me = {
    on: false, x: 0, y: 0, z: 0, turn: 0, pitch: 0, vy: 0, air: false, swim: false, speed: 0,
    clip: 'stand', rate: 1, ride: false, oran: 'hug', oranSpot: null, shot: null, steer: false, snow: false, night: 0, slope: 0,
    act: null, actName: '', tall: () => 0.58, kid: true, drunk: 0, dizzy: 0, pace: 1,
  }
  const asked = {}        // 每件事叫过他几次、刚才有没有说不

  // ---------- 输入 ----------
  const keys = new Set()
  let go = null, push = 0, idle = 0, idling = null, runFor = 0
  const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range'
  addEventListener('keydown', e => {
    if (!me.on || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return
    const k = e.key.toLowerCase()
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault()
    if (!e.repeat) {
      if (k === ' ') jump()
      else if (k === 'n') sayNo()
      else if (k === 'b') temper()
      else if (k === 'h') switchOran()
      else if (k === 'c') sitDown()
      else if (k === 'f') { if (me.onPlayFight) me.onPlayFight() }
      else if (k === 'escape') { if (me.act) stopAct(); else me.leave() }
      else ui.key(k)
    }
    keys.add(k)
  })
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
  addEventListener('blur', () => keys.clear())
  const down = (...k) => k.some(q => keys.has(q))
  function wish() {
    let x = (down('d', 'arrowright') ? 1 : 0) - (down('a', 'arrowleft') ? 1 : 0), y = (down('w', 'arrowup') ? 1 : 0) - (down('s', 'arrowdown') ? 1 : 0)
    if (ui.stick.x || ui.stick.y) { x = ui.stick.x; y = ui.stick.y }
    const d = Math.hypot(x, y)
    if (d < 0.12) return null
    return { x: x / Math.max(1, d), y: y / Math.max(1, d), run: down('shift') || Math.hypot(ui.stick.x, ui.stick.y) > 0.93 }
  }

  // 拖动转镜头、滚轮拉远近、两指捏合、点地面走过去
  const fingers = new Map()
  let pinch = 0, moved = 0
  dom.addEventListener('pointerdown', e => { if (!me.on) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; dom.setPointerCapture(e.pointerId) })
  dom.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId)
    if (!me.on || !f) return
    const dx = e.clientX - f[0], dy = e.clientY - f[1]
    f[0] = e.clientX; f[1] = e.clientY
    moved += Math.abs(dx) + Math.abs(dy)
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch) zoom(pinch / d)
      pinch = d
      return
    }
    cam.yaw -= dx * 0.0055; cam.pitch = Math.min(1.35, Math.max(-0.25, cam.pitch + dy * 0.004)); cam.touched = 3
  })
  dom.addEventListener('pointerup', e => {
    if (!me.on || !fingers.delete(e.pointerId)) return
    if (moved < 6 && !me.act) go = groundAt(e.clientX, e.clientY)
  })
  dom.addEventListener('pointercancel', e => fingers.delete(e.pointerId))
  dom.addEventListener('wheel', e => { if (me.on) { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)) } }, { passive: false })
  const zoom = k => { cam.dist = Math.min(14, Math.max(1.1, cam.dist * k)); if (me.shot) me.shot.dist = cam.dist }

  const ray = new T.Raycaster()
  function groundAt(cx, cy) {
    ray.setFromCamera(new T.Vector2(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2), camera)
    const o = ray.ray.origin, d = ray.ray.direction
    const under = t => o.y + d.y * t < world.ground(o.x + d.x * t, o.z + d.z * t, me.y + 0.3)
    for (let t = 0.5; t < 40; t += 0.25) if (under(t)) {
      let a = t - 0.25, b = t
      for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m }
      return { x: o.x + d.x * b, z: o.z + d.z * b, run: b > 9, left: 12 }
    }
    return null
  }

  // ---------- 脚印和水纹 ----------
  const FEET = 320
  const foot = new T.CircleGeometry(1, 10); foot.rotateX(-Math.PI / 2)
  const feet = new T.InstancedMesh(foot, new T.MeshBasicMaterial({ color: 0x7f9cd0, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), FEET)
  const rings = new T.InstancedMesh(new T.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false, side: T.DoubleSide }), 10)
  for (const m of [feet, rings]) { m.frustumCulled = false; m.renderOrder = 4; scene.add(m) }
  const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P3 = new T.Vector3(), S3 = new T.Vector3()
  for (let i = 0; i < FEET; i++) feet.setMatrixAt(i, M.makeScale(0, 0, 0))
  const waves = Array.from({ length: 10 }, () => ({ t: 9 }))
  let stepNext = 0, stepped = 0, side = 1, waveNext = 0
  function marks(dt, dist) {
    stepped += dist
    if (stepped > 0.2 && !me.air) {
      stepped = 0; side = -side
      if (me.swim) { Object.assign(waves[waveNext], { t: 0, x: me.x, y: me.y + 0.2, z: me.z }); waveNext = (waveNext + 1) % waves.length }
      else if (me.snow) {
        const x = me.x + Math.cos(me.turn) * 0.055 * side, z = me.z - Math.sin(me.turn) * 0.055 * side
        // 顺着坡摆平
        const e = 0.1, y = world.ground(x, z, me.y + 0.2), n = new T.Vector3(y - world.ground(x + e, z, me.y + 0.2), e, y - world.ground(x, z + e, me.y + 0.2)).normalize()
        Q.setFromUnitVectors(UP, n).multiply(new T.Quaternion().setFromAxisAngle(UP, me.turn))
        feet.setMatrixAt(stepNext, M.compose(P3.set(x, y + 0.012, z), Q, S3.set(0.035, 1, 0.055)))
        feet.instanceMatrix.needsUpdate = true
        stepNext = (stepNext + 1) % FEET
      }
    }
    waves.forEach((w, i) => {
      w.t += dt
      const s = w.t < 1.4 ? 0.15 + w.t * 0.55 : 0
      rings.setMatrixAt(i, s ? M.compose(P3.set(w.x, w.y, w.z), Q.identity(), S3.set(s, 1, s)) : M.makeScale(0, 0, 0))
    })
    rings.instanceMatrix.needsUpdate = true
  }

  // ---------- 他自己的主意 ----------
  me.say = (text, sec) => bubbles.say(me, text, sec)
  me.play = (clip, rate = 1) => { me.clip = clip; me.rate = rate }
  /** 叫他做一件事：第一次总是愿意；叫多了可能说不，说完不以后再问就答应。 */
  me.willing = function* (id) {
    const a = asked[id] ||= { n: 0, no: false }
    a.n++
    if (a.no) { a.no = false; me.say(pick(OKAY)); yield* me.wait(0.7); return true }
    if (a.n > 1 && Math.random() < Math.min(0.3, 0.08 * a.n)) {
      a.no = true
      me.say(pick(NO)); me.play('refuse')
      yield* me.wait(1.9)
      return false
    }
    return true
  }
  me.wait = function* (sec) { let t = 0; while (t < sec) t += yield }
  /** 自己走到 (x, z)；被挡住走不动就算到了（最多 sec 秒）。 */
  me.walkTo = function* (x, z, o = {}) {
    let t = 0
    const stop = o.stop ?? 0.07
    while (Math.hypot(x - me.x, z - me.z) > stop && t < (o.sec ?? 6)) {
      const dt = yield
      t += dt
      const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz), s = Math.min(d, (o.run ? RUN : WALK) * dt)
      me.x += dx / d * s; me.z += dz / d * s
      me.turn += turnGap(Math.atan2(dx, dz) - me.turn) * Math.min(1, dt * 10)
      me.play(o.run ? 'run' : me.oran === 'hug' && me.night < 0.5 ? 'carry' : 'walk', o.run ? 2.1 : 1.8)
    }
    me.x = x; me.z = z
  }
  me.face = (x, z, dt = 1, rate = 8) => { me.turn += turnGap(Math.atan2(x - me.x, z - me.z) - me.turn) * Math.min(1, dt * rate) }

  /** 开始一段剧本。free：剧本里他还能自己走（捉迷藏找人的时候）。 */
  me.start = (name, gen, o = {}) => {
    if (me.act) stopAct()
    go = null; idling = null
    me.act = gen; me.actName = name; me.lock = !!o.lock; push = 0
    ui.setActions([])
  }
  function tidy() {
    me.act = null; me.actName = ''; me.ride = false; me.shot = null; me.steer = false; me.pitch = 0; me.roll = 0; me.oranSpot = null; me.pace = 1; me.lock = false
    me.give(null); ui.closeAsk(); idle = 0
  }
  function stopAct() { const a = me.act; me.act = null; if (a) a.return(); tidy() }
  me.stop = stopAct

  let held = null
  me.give = mesh => {
    if (held) held.removeFromParent()
    held = mesh
    if (mesh && S.punch) { S.punch.root.getObjectByName('handR').add(mesh); mesh.position.set(0, 0.06, 0.02); mesh.scale.setScalar(1 / 0.52) }
  }
  function jump() {
    if (me.act || me.air) return
    idle = 0; idling = null
    me.vy = me.swim ? 2.2 : 2.7; me.air = true
  }
  function sayNo() {
    if (me.lock) return
    if (me.act) { me.say('不要了，我走啦！'); stopAct() }
    me.start('说不', (function* () {
      me.say(pick(['不！', '不要！', '我说不。', '不行就是不行。', '我自己的事我自己定。'])); me.play('refuse')
      yield* me.wait(2)
      if (me.onNo) me.onNo()
    })())
  }
  function temper() {
    if (me.lock) return
    me.start('发脾气', me.onTemper ? me.onTemper() : (function* () { me.play('stomp', 1.5); yield* me.wait(2) })())
  }
  function switchOran() {
    if (me.act) return
    idle = 0; idling = null
    if (me.night > 0.5) { me.say(pick(['奥兰，跟紧我。', '奥兰，你自己走啊？'])); return }
    if (me.oran === 'down') { if (Math.hypot(me.oranAt.x - me.x, me.oranAt.z - me.z) > 1.2) { me.say('奥兰在那边等我。'); return } me.oran = 'hug'; me.say('走，奥兰。'); return }
    const next = { hug: 'drag', drag: 'down' }[me.oran] || 'hug'
    me.oran = next
    if (next === 'drag') me.say('奥兰，拉着手。')
    if (next === 'down') { me.oranAt = { x: me.x + Math.sin(me.turn + 1.2) * 0.3, z: me.z + Math.cos(me.turn + 1.2) * 0.3, turn: me.turn }; me.say('奥兰，你坐这儿等我。') }
  }
  function sitDown() {
    if (me.act) { stopAct(); return }
    const high = mountainH(me.x, me.z) > 3
    me.start('坐下', (function* () {
      me.play(high ? 'look_up' : me.night > 0.5 ? 'look_up' : me.oran === 'hug' ? 'hug' : 'sit')
      me.say(high ? pick(['这里看得见整座岛。', '那么远的地方，也是我家。']) : me.night > 0.5 ? '星星好多。' : pick(['坐一会儿。', '地上暖暖的。']))
      me.shot = { pitch: high ? 0.12 : 0.3, dist: high ? 4.5 : 2.6 }
      yield* me.wait(600)
    })())
  }
  Object.assign(me, { jump, sayNo, temper, switchOran, sitDown })

  // ---------- 每一帧 ----------
  let summit = null
  const been = new Set()
  function sights() {
    // 爬到山顶，说一声是哪座山
    let top = null
    if (Math.hypot(me.x - HUAGUO.x, me.z - HUAGUO.z) < 2.6 && me.y > HUAGUO.peakY - 3) top = '花果山'
    for (const m of MOUNTAINS) if (m.name && Math.hypot(me.x - m.x, me.z - m.z) < 1.6) top = m.name
    if (top && top !== summit) { ui.toast(me.byRope > 0 ? `${top}山顶，风真大` : been.has(top) ? `又到了${top}山顶` : `爬上了${top}！Punch 自己爬上来的`); if (!me.act) me.say(pick(['好高！', '整座岛都看得见！', '喂——！'])); been.add(top) }
    summit = top
  }

  function freeMove(dt) {
    let w = wish(), dx = 0, dz = 0, want = 0, run = false
    if (w) {
      go = null
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw)
      dx = fx * w.y - fz * w.x; dz = fz * w.y + fx * w.x
      want = Math.hypot(dx, dz); run = w.run
    } else if (go) {
      dx = go.x - me.x; dz = go.z - me.z
      const d = Math.hypot(dx, dz)
      go.left -= dt
      if (d < 0.1 || go.left < 0) go = null; else { dx /= d; dz /= d; want = 1; run = go.run }
    }
    if (me.dizzy > 0 && want) { const a = 0.9 * Math.sin(performance.now() / 420); const c = Math.cos(a), s = Math.sin(a);[dx, dz] = [dx * c + dz * s, dz * c - dx * s]; run = false }
    const moving = want > 0.05
    if (moving) { idle = 0; idling = null } else idle += dt

    // 前面是上坡还是下坡
    const here = world.ground(me.x, me.z, me.y + 0.3)
    let slope = 0
    if (moving) { const e = 0.24; slope = (world.ground(me.x + dx / want * e, me.z + dz / want * e, me.y + 0.3) - here) / e }
    me.slope += (slope - me.slope) * Math.min(1, dt * 8)
    const lagging = here - me.y > 0.16           // 正贴着一堵矮墙或大石头往上爬
    const climbing = moving && !me.swim && (me.slope > 0.62 || lagging)

    // 跑久了他会累
    if (run && moving) runFor += dt; else runFor = Math.max(0, runFor - dt * 2)
    if (runFor > 45) { me.say('呼……我要走一会儿。'); runFor = -8 }
    if (runFor < 0) run = false

    let sp = !moving ? 0 : me.swim ? SWIM * (run ? 1.5 : 1) : run ? RUN : WALK * Math.min(1, 0.45 + want * 0.6)
    if (me.slope > 0.1) sp *= Math.max(climbing ? 0.4 : 0.5, 1 - me.slope * 0.42)
    if (lagging) sp *= 0.35
    sp *= me.pace
    me.speed += (sp - me.speed) * Math.min(1, dt * 9)

    const step = me.speed * dt
    if (moving && step > 1e-5) {
      let nx = me.x + dx / want * step, nz = me.z + dz / want * step
      const bad = (x, z) => !world.inside(x, z) || (world.blocked(x, z) && !world.blocked(me.x, me.z))
      if (bad(nx, nz)) {
        // 撞到了：贴着墙滑过去
        const side = [0.5, -0.5, 0.95, -0.95, 1.35, -1.35].map(a => [me.x + (dx * Math.cos(a) + dz * Math.sin(a)) / want * step * Math.cos(a), me.z + (dz * Math.cos(a) - dx * Math.sin(a)) / want * step * Math.cos(a)]).find(([x, z]) => !bad(x, z))
        if (side) [nx, nz] = side; else { nx = me.x; nz = me.z; if (go) go = null }
      }
      me.x = nx; me.z = nz
      me.turn += turnGap(Math.atan2(dx, dz) - me.turn) * Math.min(1, dt * 11)
    }

    // 上下：跟着地面走，矮墙和陡坡一点点爬上去；踩空就掉下去
    const now = world.ground(me.x, me.z, me.y + 0.3), wet = world.water(me.x, me.z)
    const was = me.swim
    me.swim = wet !== null && now < wet - 0.2 && me.y < wet + 0.15
    if (me.swim && !was) { bits.burst(me.x, wet, me.z, { n: 18, color: 0xd8f0ff, up: 1.8, floor: wet - 0.1 }); if (Math.random() < 0.6) me.say(pick(['哗啦！', '水好凉！'])) }
    const floor = me.swim ? wet - 0.24 : now
    if (me.air) {
      me.vy -= G * dt; me.y += me.vy * dt
      if (me.vy < 0 && me.y <= floor) { me.y = floor; me.air = false; me.vy = 0; if (me.snow) bits.burst(me.x, me.y, me.z, { n: 8, speed: 0.6, up: 0.5, floor: me.y }) }
    } else if (floor < me.y - 0.28 && !me.swim) { me.air = true; me.vy = 0 }
    else me.y += Math.max(-7 * dt, Math.min((climbing ? 1.5 : 2.6) * dt, floor - me.y))

    // 动作
    const dark = me.night > 0.5
    let rate = 1
    if (me.air) me.play('cheer', 0.8)
    else if (me.swim) { me.play('walk4', moving ? 1.9 : 0.9) }
    else if (climbing) me.play('climb', 1.6)
    else if (moving && me.speed > 1.9) me.play('run', 0.75 * me.speed)
    else if (moving) {
      rate = Math.max(0.8, me.speed * 1.55)
      me.play(me.dizzy > 0 ? 'walk' : dark || me.oran === 'down' ? 'walk' : me.oran === 'drag' ? 'drag' : 'carry', rate)
    } else if (!idling) me.play(dark || me.oran !== 'hug' ? 'stand' : 'stand_hug')
    me.climbing = climbing
    const lean = climbing && !lagging ? Math.max(0, 0.95 - Math.atan(Math.max(me.slope, 0.6))) : me.swim ? 0.12 : 0
    me.pitch += (lean - me.pitch) * Math.min(1, dt * 7)
    me.roll = me.dizzy > 0 ? 0.14 * Math.sin(performance.now() / 260) : 0

    // 你不动他，他自己找事做
    if (!moving && !me.air && !me.swim && me.dizzy <= 0) {
      if (!idling && idle > 11) { idling = { ...pick(IDLE), t: 0 }; if (Math.random() < 0.7) me.say(pick(idling.lines)) }
      if (idling) { me.play(idling.clip); idling.t += dt; if (idling.t > idling.sec) { idling = null; idle = 4 } }
    }
    sights()
    return moving
  }

  /** friends.js 每帧来问：Punch 在哪、做什么动作、奥兰在哪。 */
  function control(dt, night) {
    const x0 = me.x, z0 = me.z
    me.night = night
    if (me.dizzy > 0) me.dizzy -= dt
    if (me.act) {
      // 推着摇杆不放：他不干了，起身就走（谁也拦不住）。只有坐在半空里的时候要等落地
      const w = wish()
      push = w && !me.steer && !ui.asking ? push + dt : 0
      if (push > 0.3 && !me.lock) stopAct()
      else {
        if (me.steer) freeMove(dt)
        const act = me.act
        const r = act.next(dt)
        if (r.done && me.act === act) tidy()
        if (!me.ride && !me.steer && me.act) me.y += Math.max(-6 * dt, Math.min(3 * dt, world.ground(me.x, me.z, me.y + 0.3) - me.y))
      }
    } else freeMove(dt)
    marks(dt, Math.hypot(me.x - x0, me.z - z0))

    const g = friends.group
    g.position.set(me.x, me.y, me.z)
    g.rotation.set(me.pitch, me.turn, me.roll || 0, 'YXZ')
    S.punch.play(me.clip, 0.22, me.rate)
    const dark = night >= 0.5
    if (dark && me.oran === 'down') me.oran = 'hug'
    // 奥兰
    const still = me.speed < 0.1 && !me.act
    if (me.oranSpot || (me.oran === 'down' && me.oranAt)) {
      const o = me.oranSpot || me.oranAt
      S.oran.play(o.clip || (dark ? 'alive_sit' : 'limp'), 0.4)
      const c = Math.cos(me.turn), s = Math.sin(me.turn), ox = o.x - me.x, oz = o.z - me.z
      const y = o.y ?? world.ground(o.x, o.z, me.y + 0.5)
      return { pos: [(c * ox - s * oz) / 0.52, (y - me.y) / 0.52, (s * ox + c * oz) / 0.52], turn: o.turn - me.turn, scale: 0.82, snap: true }
    }
    const busyHands = me.climbing || me.swim || me.air || me.clip === 'run' || ['eat', 'drink', 'throw', 'cheer', 'refuse', 'stomp', 'feed', 'wave', 'sour', 'count', 'wrestle', 'groom', 'stand', 'look_up', 'stir'].includes(me.clip)
    if (dark && !me.climbing && !me.swim && !me.ride && !me.air) {
      const walking = !still && !me.act || (me.act && ['walk', 'run'].includes(me.clip))
      S.oran.play(walking ? 'walk' : 'alive_sit', 0.3, walking ? (me.clip === 'run' ? 3 : 1.8) : 1)
      return walking ? ORAN.walk : ORAN.side
    }
    if (me.clip === 'stand' && me.oran === 'drag') { S.oran.play('limp', 0.3); return { pos: [0.34, 0, 0.05], turn: 0.2, scale: 0.8 } }
    if (me.clip === 'drag') { S.oran.play('dragged', 0.3, me.rate); return ORAN.drag }
    if (['tantrum', 'sprawl'].includes(me.clip)) { S.oran.play('limp'); return ORAN.side }
    S.oran.play(busyHands ? 'hug' : 'limp', 0.3)
    return busyHands ? ORAN.back : ORAN.hug
  }

  // ---------- 镜头 ----------
  const want = new T.Vector3(), dir = new T.Vector3()
  function follow(dt, snap = false) {
    const flying = S.where === 'flying'
    const g = friends.group.position
    const tx = g.x, ty = g.y + (['tantrum', 'sprawl'].includes(me.clip) ? 0.2 : 0.4), tz = g.z
    cam.touched -= dt
    let { pitch, dist } = cam, lift = 0
    if (flying) { me.x = g.x; me.y = g.y; me.z = g.z; dist = Math.max(dist, 5.5); pitch = Math.max(pitch, 0.3); cam.yaw += turnGap(friends.group.rotation.y + Math.PI - cam.yaw) * Math.min(1, dt * 1.2) }
    else if (me.shot) {
      // 剧本里的机位：慢慢转过去；手动拖了就听手的
      if (cam.touched <= 0) {
        if (me.shot.yaw !== undefined) cam.yaw += turnGap(me.shot.yaw - cam.yaw) * Math.min(1, dt * 1.8)
        if (me.shot.pitch !== undefined) pitch = cam.pitch = cam.pitch + (me.shot.pitch - cam.pitch) * Math.min(1, dt * 1.8)
      }
      dist = me.shot.dist ?? dist; lift = me.shot.lift ?? 0
    } else if (me.speed > 0.2 && cam.touched <= 0) {
      // 走着走着镜头慢慢绕到身后
      cam.yaw += turnGap(me.turn + Math.PI - cam.yaw) * Math.min(1, dt * (Math.abs(turnGap(me.turn + Math.PI - cam.yaw)) > 2.4 ? 0.25 : 0.9))
    }
    want.set(tx, ty + lift, tz)
    if (snap) cam.look.copy(want); else cam.look.lerp(want, Math.min(1, dt * (me.ride || flying ? 14 : 9)))
    dir.set(Math.sin(cam.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(cam.yaw) * Math.cos(pitch))
    // 地面挡住了就往前拉
    let free = dist
    for (let d = 0.5; d <= dist + 0.01; d += 0.3) {
      const x = cam.look.x + dir.x * d, y = cam.look.y + dir.y * d, z = cam.look.z + dir.z * d
      if (y < Math.max(world.ground(x, z, y), world.water(x, z) ?? -99) + 0.16) { free = Math.max(0.7, d - 0.3); break }
    }
    cam.real += (free - cam.real) * Math.min(1, snap ? 1 : dt * (free < cam.real ? 14 : 2.5))
    camera.position.copy(cam.look).addScaledVector(dir, cam.real)
    const low = Math.max(world.ground(camera.position.x, camera.position.z, camera.position.y), world.water(camera.position.x, camera.position.z) ?? -99) + 0.14
    if (camera.position.y < low) camera.position.y = low
    camera.lookAt(cam.look)
    camera.userData.focus = cam.real
    camera.updateMatrixWorld()
    grain.seeA.set(camera.position.x, camera.position.y, camera.position.z, 1)
    grain.seeB.set(cam.look.x, cam.look.y, cam.look.z, 1)
  }

  // ---------- 进和出 ----------
  me.enter = () => {
    if (me.on || !S.ready) return false
    const g = friends.group
    me.on = true
    if (S.where === 'leaf' || S.fade < 1) {
      // 从摇篮叶上下来：直接到树门口
      S.fade = 1; S.fading = 0
      me.x = friends.door.x; me.z = friends.door.z
    } else { me.x = g.position.x; me.z = g.position.z }
    me.y = world.ground(me.x, me.z); me.turn = g.rotation.y; me.vy = 0; me.air = false; me.speed = 0; me.oran = 'hug'
    if (S.where !== 'flying') S.where = 'free'
    S.control = control
    S.heightOf = (x, z) => world.ground(x, z)
    S.landed = end => { me.x = end.x; me.z = end.z; me.y = world.ground(end.x, end.z); me.turn = end.turn ?? me.turn; S.where = 'free'; cam.yaw = me.turn + Math.PI }
    cam.yaw = me.turn + Math.PI; cam.pitch = 0.3; cam.dist = cam.real = 3.1
    tidy(); follow(0, true)
    return true
  }
  me.leave = () => {
    if (!me.on) return
    if (me.act) stopAct()
    me.on = false; keys.clear(); bubbles.clear(); fingers.clear()
    grain.seeA.w = 0
    S.control = null; S.landed = null
    friends.group.rotation.set(0, me.turn, 0)
    if (S.where !== 'flying') { S.where = 'free'; S.rest = { x: me.x, z: me.z, turn: me.turn }; S.wait = 8 }
    if (me.onLeave) me.onLeave()
  }
  /** 叫一朵云来，飞到一个地方。 */
  me.cloudTo = (end, name) => {
    if (S.where === 'flying') return
    if (me.act) stopAct()
    if (Math.hypot(end.x - me.x, end.z - me.z) < 3) { me.say('就在这儿呀。'); return }
    me.say(pick(['云，来接我！', '走，去' + name + '！']))
    me.pitch = 0; friends.group.rotation.set(0, me.turn, 0)
    S.rest = { x: me.x, z: me.z, turn: me.turn }
    friends.fly('free', end, 3.5 + Math.hypot(end.x - me.x, end.z - me.z) / 22)
  }
  function resize(w, h) { camera.aspect = w / h; camera.fov = w < h ? 60 : FOV; camera.updateProjectionMatrix() }

  return { me, camera, cam, follow, resize, ppu: () => innerHeight / 2 / (Math.tan(camera.fov * Math.PI / 360) * REF), nearestPlace: () => placeDist(me.x, me.z), places: PLACES }
}
