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
import { turnGap } from '../characters/cast.js'
import { placeDist, MOUNTAINS, HUAGUO, PLACES } from '../config/layout.js'
import { mountainH } from '../world/terrain/island.js'

const WALK = 1.15, RUN = 3.3, SWIM = 0.95, FOV = 46
// 第十一轮的手感：往上跳的重力 9.5，往下落 19（两倍，落得干脆不发飘）；松开跳键砍掉一半上升速度，轻点小跳、按住大跳
const G_UP = 9.5, G_DOWN = 19, JUMP_V = 2.9, CUT = 0.5, COYOTE = 0.1, BUFFER = 0.12, SPEED_UP = 16, SPEED_DOWN = 22
export const REF = 10      // 透视镜头下，光点的大小按离镜头 10 的地方算

// 奥兰在 Punch 身边的位置（Punch 自己的坐标，面朝 +z）
const ORAN = {
  hug: { pos: [0, 0.02, 0.2], turn: Math.PI, scale: 0.72 },
  carry: { pos: [0, 0.31, 0.2], turn: Math.PI, scale: 0.6 },     // 第十轮：站着、走着的时候抱在胸口，脚离地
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
      else if (k === 'q') me.setPace(!me.running)
      else if (k === 'h') switchOran()
      else if (k === 'c') sitDown()
      else if (k === 'f') { if (me.onPlayFight) me.onPlayFight() }
      else if (k === 'p') me.spot()
      else if (k === 'escape') { if (me.act) stopAct(); else me.leave() }
      else ui.key(k)
    }
    keys.add(k)
  })
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); if (k === ' ') jumpUp() })
  addEventListener('blur', () => keys.clear())
  const down = (...k) => k.some(q => keys.has(q))
  me.wish = wish; me.cam = cam; me.flying = () => S.where === 'flying'
  function wish() {
    let x = (down('d', 'arrowright') ? 1 : 0) - (down('a', 'arrowleft') ? 1 : 0), y = (down('w', 'arrowup') ? 1 : 0) - (down('s', 'arrowdown') ? 1 : 0)
    if (ui.stick.x || ui.stick.y) { x = ui.stick.x; y = ui.stick.y }
    const d = Math.hypot(x, y)
    if (d < 0.12) return null
    // 散步还是跑步由右下角的按钮（Q 键）定，按住 Shift 临时换成跑；摇杆推多远走多快，不会自己跑起来
    return { x: x / Math.max(1, d), y: y / Math.max(1, d), run: me.running !== down('shift') }
  }

  // 拖动转镜头、滚轮拉远近、两指捏合、点地面走过去
  const fingers = new Map()
  let pinch = 0, moved = 0, freed = false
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
    cam.yaw -= dx * 0.0055; cam.pitch = Math.min(1.5, Math.max(-1.5, cam.pitch + dy * 0.0052)); cam.touched = 4; freed = cam.pitch < 0
  })
  dom.addEventListener('pointerup', e => {
    if (!me.on || !fingers.delete(e.pointerId)) return
    if (moved < 6 && !me.act) { go = groundAt(e.clientX, e.clientY); if (go && !me.swim) go.ways = world.route(me.x, me.z, go.x, go.z) }
  })
  dom.addEventListener('pointercancel', e => fingers.delete(e.pointerId))
  // 第十五轮：苹果触控板两指滑动是转镜头（左右转头、上下抬头低头），捏合是拉远拉近；鼠标滚轮还是拉远拉近
  const pad2 = e => e.deltaMode === 0 && (e.deltaX !== 0 || (e.wheelDeltaY !== undefined && e.wheelDeltaY !== 0 && e.wheelDeltaY === -3 * e.deltaY))
  dom.addEventListener('wheel', e => {
    if (!me.on) return
    e.preventDefault()
    if (e.ctrlKey) return zoom(Math.exp(e.deltaY * 0.01))
    if (pad2(e)) { cam.yaw -= e.deltaX * 0.004; cam.pitch = Math.min(1.5, Math.max(-1.5, cam.pitch + e.deltaY * 0.0035)); cam.touched = 4; freed = cam.pitch < 0; return }
    zoom(Math.exp(e.deltaY * 0.0012))
  }, { passive: false })
  let g0 = 1
  addEventListener('gesturestart', e => { if (me.on) { e.preventDefault(); g0 = 1 } })
  addEventListener('gesturechange', e => { if (!me.on) return; e.preventDefault(); zoom(g0 / e.scale); g0 = e.scale })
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
  const rings = new T.InstancedMesh(new T.RingGeometry(0.93, 1, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, side: T.DoubleSide }), 10)
  for (const m of [feet, rings]) { m.frustumCulled = false; m.renderOrder = 4; scene.add(m) }
  const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P3 = new T.Vector3(), S3 = new T.Vector3()
  for (let i = 0; i < FEET; i++) feet.setMatrixAt(i, M.makeScale(0, 0, 0))
  const waves = Array.from({ length: 10 }, () => ({ t: 9 }))
  let stepNext = 0, stepped = 0, side = 1, waveNext = 0
  function marks(dt, dist) {
    stepped += dist
    if (stepped > 0.2 && !me.air) {
      stepped = 0; side = -side
      if (me.diving) { /* 水下没有水圈 */ }
      else if (me.swim) { Object.assign(waves[waveNext], { t: 0, x: me.x, y: me.y + 0.2, z: me.z }); waveNext = (waveNext + 1) % waves.length }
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
      const s = w.t < 1.4 ? 0.14 + w.t * 0.3 : 0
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
    // 第十轮：先在地图上找一条绕得开墙和桌子的路，再一段一段走过去；实在走不到，最后轻轻跳一下过去，不从东西里面穿
    let t = 0, stuck = 0
    const stop = o.stop ?? 0.07, D0 = Math.hypot(x - me.x, z - me.z), ways = D0 > 0.5 && D0 < 18 && !me.swim ? world.route(me.x, me.z, x, z) || [] : []
    while (t < (o.sec ?? 6) + D0 * 0.4 && stuck < 1.4) {
      while (ways.length && Math.hypot(ways[0][0] - me.x, ways[0][1] - me.z) < 0.16) ways.shift()
      const gx = ways.length ? ways[0][0] : x, gz = ways.length ? ways[0][1] : z
      if (!ways.length && Math.hypot(x - me.x, z - me.z) <= stop) break
      const dt = yield
      t += dt
      const dx = gx - me.x, dz = gz - me.z, d = Math.hypot(dx, dz) || 1e-6, s = Math.min(d, (o.run ? RUN : WALK) * dt)
      const nx = me.x + dx / d * s, nz = me.z + dz / d * s
      if (solid(nx, nz, dx / d, dz / d)) { stuck += dt; if (!ways.length && d < 0.45) break; const g = around(dx / d, dz / d, s); if (g) { me.x = g[0]; me.z = g[1] } } else { me.x = nx; me.z = nz }
      me.turn += turnGap(Math.atan2(dx, dz) - me.turn) * Math.min(1, dt * 10)
      me.play(o.run ? 'run' : me.oran === 'hug' && me.night < 0.5 ? 'carry' : 'walk', o.run ? 2.1 : 1.8)
    }
    if (Math.hypot(x - me.x, z - me.z) > 0.12) yield* me.hop(x, z)
    me.x = x; me.z = z
  }
  /** 跳一个弧线过去（上船、下船、坐上凳子）。y 不给就是那里的地面。 */
  me.hop = function* (x, z, y = world.ground(x, z, me.y + 0.5), high = 0.35) {
    const x0 = me.x, z0 = me.z, y0 = me.y, was = me.ride, D = Math.hypot(x - x0, z - z0), dur = 0.42 + D * 0.16, a = D > 0.05 ? Math.atan2(x - x0, z - z0) : me.turn
    let t = 0; me.ride = true; me.play('cheer', 0.9)
    try { while (t < dur) { const dt = yield; t += dt; const k = Math.min(1, t / dur); me.x = x0 + (x - x0) * k; me.z = z0 + (z - z0) * k; me.y = y0 + (y - y0) * k + (high + D * 0.1) * Math.sin(k * Math.PI); me.turn += turnGap(a - me.turn) * Math.min(1, dt * 12) } } finally { me.ride = was }
  }
  me.face = (x, z, dt = 1, rate = 8) => { me.turn += turnGap(Math.atan2(x - me.x, z - me.z) - me.turn) * Math.min(1, dt * rate) }

  /** 开始一段剧本。free：剧本里他还能自己走（捉迷藏找人的时候）。 */
  me.start = (name, gen, o = {}) => {
    if (me.act) stopAct()
    go = null; idling = null
    me.act = gen; me.actName = name; me.lock = !!o.lock; push = 0
    if (Math.abs(me.pitch) > 0.3) me.pitch = 0      // 上一段剩下的大幅歪斜（趴着、躺着）不带进新的一段；小的让它自己慢慢回正
    ui.setActions([])
  }
  function tidy() {
    me.diving = false; me.act = null; me.actName = ''; me.ride = false; me.shot = null; me.steer = false; me.oranSpot = null; me.pace = 1; me.lock = false; me.helm = false
    me.give(null); ui.closeAsk(); idle = 0
  }
  function stopAct() { const a = me.act; me.act = null; if (a) a.return(); tidy() }
  me.stop = stopAct

  let held = null
  me.handR = () => S.punch && S.punch.root.getObjectByName('handR')
  me.give = mesh => {
    if (held) held.removeFromParent()
    held = mesh
    if (mesh && S.punch) { S.punch.root.getObjectByName('handR').add(mesh); mesh.position.set(0, 0.06, 0.02); mesh.scale.setScalar(1 / 0.52) }
  }
  // ---------- 跳（第十一轮）：离地 0.1 秒内还能跳；落地前 0.12 秒按的也记着，一落地就跳 ----------
  let coyote = 0, buffered = 0, jumped = false, holding = false
  function jump() {
    if (me.diving) { me.surface = true; return }
    holding = true; buffered = BUFFER; idle = 0; idling = null
    // 坐云、降落伞、骑老鹰的时候按跳：先快一点落下来；快着地了按的，一着地就跳
    if (S.where === 'flying') { const left = S.hurry ? S.hurry() : 9; buffered = left < 0.7 ? left + BUFFER : 0; return }
    tryJump()
  }
  function jumpUp() { holding = false; if (me.air && me.vy > 0 && jumped) me.vy *= CUT }
  function tryJump() {
    if (me.lock) return false
    if (me.act && !me.steer) { if (me.ride || me.helm) return false; stopAct() }
    if (me.air && (jumped || coyote > COYOTE)) return false
    me.vy = me.swim ? 2.3 : JUMP_V; me.air = true; jumped = true; buffered = 0
    if (!holding) me.vy *= CUT
    return true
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
  Object.assign(me, { jump, jumpUp, sayNo, temper, switchOran, sitDown })

  // ---------- 走不过去的东西（第九轮）：墙、树干、柱子、比膝盖高的石头、别的猴子 ----------
  me.bodies = []          // 身边的猴子、船 [{ x, z, r }]，main.js 每帧给
  function solid(x, z, ux, uz) {
    if (!world.inside(x, z)) return true
    const hit = me.swim ? world.wetBlocked : world.blocked
    if (hit(x, z) && !hit(me.x, me.z)) return true
    if (mountainH(x, z) < 2.5 && !me.swim) { const px = x + ux * 0.14, pz = z + uz * 0.14, s = world.stone(px, pz); if (s !== null && s - me.y > 0.26 && s - world.ground(me.x, me.z, me.y + 0.3) > 0.26) return true }
    for (const b of me.bodies) { const d = Math.hypot(x - b.x, z - b.z); if (d < b.r && d < Math.hypot(me.x - b.x, me.z - b.z)) return true }
    return false
  }
  /** 贴着滑过去：往两边找一个走得通的方向。 */
  function around(ux, uz, step) {
    for (const a of [0.5, -0.5, 0.95, -0.95, 1.35, -1.35]) {
      const c = Math.cos(a), s = Math.sin(a), vx = ux * c + uz * s, vz = uz * c - ux * s, x = me.x + vx * step * Math.max(0.3, c), z = me.z + vz * step * Math.max(0.3, c)
      if (!solid(x, z, vx, vz)) return [x, z]
    }
    return null
  }
  me.running = false
  me.setPace = run => { me.running = run; if (me.onPace) me.onPace(run); ui.toast(run ? '跑步。再按一下 Q 换回散步' : '散步。按 Q 换成跑步，按住 Shift 临时跑一段', 2.2) }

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

  // ---------- 脚踩实（第八轮） ----------
  let wallAhead = 0, tripWait = 4, lastBump = null, blockedFor = 0, stumble = 0
  /** 脚下多高：看脚掌四周，斜坡上取高的那一侧，前脚掌就不会插进坡里。 */
  function footing(x, z, now) {
    const y = world.ground(x, z, now), e = 0.085
    let up = y
    for (const [a, b] of [[e, 0], [-e, 0], [0, e], [0, -e]]) { const q = world.ground(x + a, z + b, now); if (q - y < 0.15) up = Math.max(up, q) }
    return y + (up - y) * 0.7
  }
  /** 往地面靠：往上几乎是立刻（最多差 2 厘米），往下软一点。 */
  function settle(y, floor, dt) {
    if (me.diving) return y + (floor - y) * Math.min(1, dt * 1.8)
    if (floor >= y) return Math.max(floor - 0.02, y + (floor - y) * Math.min(1, dt * 22))
    return Math.max(floor, y - Math.max(1.2 * dt, (y - floor) * Math.min(1, dt * 16)))
  }
  /** 踩到土坑、土包、树根：跑得急就绊一跤，慢慢走大多没事。 */
  function trip(run) {
    const hit = world.bumpAt(me.x, me.z)
    if (!hit) { lastBump = null; return }
    if (hit.b === lastBump || me.act || me.air || me.swim) return
    lastBump = hit.b
    if (tripWait > 0 || Math.random() > (run ? 0.6 : 0.12)) return
    tripWait = 14
    // 第十一轮：不再摔倒趴下、等三四秒才能动。踉跄一下，手还在你手里
    stumble = 0.55; me.say(pick({ pit: ['哎！小坑。', '差点儿！'], mole: ['土包！', '哎哟，鼹鼠的家。'], root: ['树根！', '嘿，站稳了。'] }[hit.b.kind] || ['哎！']), 1.6)
    bits.burst(me.x + Math.sin(me.turn) * 0.2, me.y, me.z + Math.cos(me.turn) * 0.2, { kind: 'dust', n: 5, color: me.snow ? 0xffffff : 0xb89a70, speed: 0.6, up: 0.6, floor: me.y - 0.1 })
  }
  me.tripOver = b => me.start('绊了一跤', (function* () {
    const fx = Math.sin(me.turn), fz = Math.cos(me.turn), go = Math.max(0.5, me.speed * 0.3)
    me.speed = 0; me.ride = true; me.shot = { pitch: 0.2, dist: 2.4 }
    me.say(pick(['哎——！', '哇啊！', '诶诶诶——'])); me.play('cheer', 1.6)
    let t = 0
    try {
      while (t < 0.5) { const dt = yield; t += dt; const k = Math.min(1, t / 0.5); if (!world.blocked(me.x + fx * 0.15, me.z + fz * 0.15)) { me.x += fx * go * dt * 2; me.z += fz * go * dt * 2 } me.pitch = 1.42 * k * k; me.y = world.ground(me.x, me.z, me.y + 0.3) + 0.22 * Math.sin(k * Math.PI) + 0.1 * k }
      bits.burst(me.x + fx * 0.3, me.y, me.z + fz * 0.3, { kind: 'dust', n: 9, color: me.snow ? 0xffffff : 0xb89a70, speed: 0.9, up: 0.9, floor: me.y - 0.1 })
      me.play('sleep'); me.say('噗。'); yield* me.wait(1.1)
      t = 0
      while (t < 0.6) { const dt = yield; t += dt; const k = Math.max(0, 1 - t / 0.6); me.pitch = 1.42 * k; me.y = world.ground(me.x, me.z, me.y + 0.3) + 0.1 * k }
    } finally { me.ride = false; me.pitch = 0 }
    me.play('sit'); me.say(pick({ pit: ['这个坑是谁挖的！', '坑，我记住你了。'], mole: ['鼹鼠！又是你！', '土包绊我。'], root: ['树根伸脚绊我！', '大树，你的脚收一收。'] }[b.kind]), 2.6); yield* me.wait(1.9)
    me.play('groom', 1.5); me.say(pick(['奥兰没摔着，就好。', '拍拍土，没事。', '不疼。……有一点点疼。']), 2.6); yield* me.wait(1.9)
  })())

  function freeMove(dt) {
    tripWait -= dt
    let w = wish(), dx = 0, dz = 0, want = 0, run = false
    if (w) {
      go = null
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw)
      dx = fx * w.y - fz * w.x; dz = fz * w.y + fx * w.x
      want = Math.hypot(dx, dz); run = w.run
    } else if (go) {
      while (go.ways && go.ways.length && Math.hypot(go.ways[0][0] - me.x, go.ways[0][1] - me.z) < 0.16) go.ways.shift()
      const next = go.ways && go.ways.length ? { x: go.ways[0][0], z: go.ways[0][1] } : go
      dx = next.x - me.x; dz = next.z - me.z
      const d = Math.hypot(dx, dz)
      go.left -= dt
      if ((next === go && d < 0.1) || go.left < 0) go = null; else { dx /= d; dz /= d; want = 1; run = go.run }
    }
    if (me.dizzy > 0 && want) { const a = 0.9 * Math.sin(performance.now() / 420); const c = Math.cos(a), s = Math.sin(a);[dx, dz] = [dx * c + dz * s, dz * c - dx * s]; run = false }
    const moving = want > 0.05
    if (moving) { idle = 0; idling = null } else idle += dt

    // 前面是上坡还是下坡
    const here = world.ground(me.x, me.z, me.y + 0.3)
    let slope = 0
    if (moving) { const e = 0.24; slope = (world.ground(me.x + dx / want * e, me.z + dz / want * e, me.y + 0.3) - here) / e }
    me.slope += (slope - me.slope) * Math.min(1, dt * 8)
    const lagging = moving && wallAhead > 0        // 正贴着一堵矮墙或大石头往上爬
    const climbing = moving && !me.swim && (me.slope > 0.62 || lagging)

    // 跑久了他会累
    if (run && moving) runFor += dt; else runFor = Math.max(0, runFor - dt * 2)
    if (runFor > 45) { me.say('呼……我要走一会儿。'); runFor = -8 }
    if (runFor < 0) run = false

    let sp = !moving ? 0 : me.swim ? SWIM * (run ? 1.5 : 1) : run ? (want < 0.6 ? 2 : world.snug && world.snug(me.x, me.z) ? 2.5 : RUN) : WALK * Math.min(1, 0.3 + want * 0.72)
    if (me.slope > 0.1) sp *= Math.max(climbing ? 0.4 : 0.5, 1 - me.slope * 0.42)
    sp *= me.pace
    if (stumble > 0) { stumble -= dt; sp *= 0.55 }
    me.speed += (sp - me.speed) * Math.min(1, dt * (sp > me.speed ? SPEED_UP : SPEED_DOWN))

    const step = me.speed * dt
    if (moving && step > 1e-5) {
      let nx = me.x + dx / want * step, nz = me.z + dz / want * step
      if (solid(nx, nz, dx / want, dz / want)) {
        // 撞到了：贴着滑过去
        const side = around(dx / want, dz / want, step)
        if (side) [nx, nz] = side; else { nx = me.x; nz = me.z; if (go) go = null; blockedFor += dt }
      }
      // 前面高出一截（石头、台阶、矮墙）：先在原地手脚并用爬到那么高，再迈过去，身子不会钻进石头里
      const px = nx + dx / want * 0.13, pz = nz + dz / want * 0.13, front = Math.max(world.ground(nx, nz, me.y + 0.3), world.ground(px, pz, me.y + 0.3))
      if (!me.air && !me.swim && front - me.y > 0.17) { wallAhead = 0.25; me.y += Math.min(1.5 * dt, front - me.y) }
      else { if (nx !== me.x || nz !== me.z) blockedFor = 0; me.x = nx; me.z = nz; wallAhead -= dt }
      me.turn += turnGap(Math.atan2(dx, dz) - me.turn) * Math.min(1, dt * 11)
      trip(run)
    }

    // 上下：跟着地面走，矮墙和陡坡一点点爬上去；踩空就掉下去
    const wet = world.water(me.x, me.z)
    let now = footing(me.x, me.z, me.y + 0.3)
    if (wallAhead > 0) { const f = world.ground(me.x + Math.sin(me.turn) * 0.14, me.z + Math.cos(me.turn) * 0.14, me.y + 0.3); if (f > now && f - me.y < 0.2) now = Math.min(f, me.y) }
    const was = me.swim
    me.swim = wet !== null && now < wet - (was ? 0.14 : 0.2) && me.y < wet + 0.15
    if (me.swim) wallAhead = 0
    if (me.swim && !was) { bits.burst(me.x, wet, me.z, { n: 18, color: 0xd8f0ff, up: 1.8, floor: wet - 0.1 }); if (Math.random() < 0.6) me.say(pick(['哗啦！', '水好凉！'])) }
    const floor = me.diving && wet !== null ? Math.min(wet - 0.5, Math.max(now + 0.2, me.diveY ?? now + 0.45)) + 0.03 * Math.sin(performance.now() / 700) : me.swim ? Math.max(now, wet - (me.gear === 'ring' ? 0.24 : 0.15)) + 0.02 * Math.sin(performance.now() / 600) : now
    if (me.air) {
      coyote += dt
      me.vy -= (me.vy > 0 ? G_UP : G_DOWN) * dt; me.y += me.vy * dt
      if (me.vy < 0 && me.y <= floor) { me.y = floor; me.air = false; me.vy = 0; jumped = false; coyote = 0; if (me.snow) bits.burst(me.x, me.y, me.z, { kind: 'dust', n: 6, speed: 0.6, up: 0.5, floor: me.y }) }
    } else if (floor < me.y - 0.28 && !me.swim) { me.air = true; me.vy = 0; coyote = 0; jumped = false }
    else me.y = settle(me.y, floor, dt)
    if (!me.air) { coyote = 0; jumped = false }
    if (buffered > 0) { buffered -= dt; if (!me.air) tryJump() }
    if (!moving) blockedFor = 0
    const pushing = moving && blockedFor > 0.12      // 正面顶着墙：站住，不原地跑
    if (pushing) me.speed = 0

    // 动作
    const dark = me.night > 0.5
    let rate = 1
    if (me.air) me.play('cheer', 0.8)
    else if (me.swim) { me.gear === 'ring' ? me.play(moving ? 'walk' : 'cheer', moving ? 1.7 : 0.5) : me.play('walk4', moving ? 1.9 : 0.9) }
    else if (pushing) me.play(dark || me.oran !== 'hug' ? 'stand' : 'stand_hug')
    else if (climbing) me.play('climb', 1.6)
    else if (moving && me.speed > 1.9) me.play('run', 0.75 * me.speed)
    else if (moving) {
      rate = Math.max(0.8, me.speed * 1.55)
      me.play(me.dizzy > 0 ? 'walk' : dark || me.oran === 'down' ? 'walk' : me.oran === 'drag' ? 'drag' : 'carry', rate)
    } else if (!idling) me.play(dark || me.oran !== 'hug' ? 'stand' : 'stand_hug')
    me.climbing = climbing
    const lean = climbing && !lagging ? Math.max(0, 0.95 - Math.atan(Math.max(me.slope, 0.6))) : me.diving ? 0.3 : me.swim ? (me.gear === 'ring' ? -0.15 : 0.12) : 0
    const lurch = stumble > 0 ? 0.55 * Math.sin(Math.min(1, (0.55 - stumble) / 0.55) * Math.PI) : 0
    me.pitch += (lean + lurch - me.pitch) * Math.min(1, dt * (stumble > 0 ? 18 : 7))
    me.roll += ((me.dizzy > 0 ? 0.14 * Math.sin(performance.now() / 260) : 0) - (me.roll || 0)) * Math.min(1, dt * 9)

    // 你不动他，他自己找事做
    if (!moving && !me.air && !me.swim && me.dizzy <= 0) {
      if (!idling && idle > 11) { idling = { ...pick(IDLE), t: 0 }; if (Math.random() < 0.7) me.say(pick(idling.lines)) }
      if (idling) { me.play(idling.clip); idling.t += dt; if (idling.t > idling.sec) { idling = null; idle = 4 } }
    }
    sights()
    return moving
  }

  /** friends.js 每帧来问：Punch 在哪、做什么动作、奥兰在哪。 */
  let stale = false
  function control(dt, night) {
    const x0 = me.x, z0 = me.z
    // 第十六轮：开场镜头在他前面；第一次推方向时镜头切到他身后，不然边走边绕，方向跟着转，他会绕圈
    if (me.opening && wish()) { me.opening = false; cam.yaw = me.turn + Math.PI; cam.pitch = 0.3; cam.dist = 3.1 }
    me.night = night
    if (me.dizzy > 0) me.dizzy -= dt
    if (me.act) {
      // 推着摇杆不放：他不干了，起身就走（谁也拦不住）。只有坐在半空里的时候要等落地
      const w = wish()
      if (me.steer || me.helm) stale = true; else if (!w) stale = false      // 刚才还在自己走的，先松开手再算「推开不干了」
      push = w && !stale && !me.helm && !ui.asking ? push + dt : 0
      if (push > 0.3 && !me.lock) stopAct()
      else {
        if (me.steer) freeMove(dt)
        const act = me.act
        const r = act.next(dt)
        if (r.done && me.act === act) tidy()
        if (!me.ride && !me.steer && me.act) me.y = settle(me.y, footing(me.x, me.z, me.y + 0.3), dt)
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
    const seated = ['hug', 'sit', 'hold', 'sleep'].includes(me.clip)
    S.oran.play(busyHands || !seated ? 'hug' : 'limp', 0.3)
    return busyHands ? ORAN.back : seated ? ORAN.hug : ORAN.carry
  }

  // ---------- 镜头 ----------
  const want = new T.Vector3(), dir = new T.Vector3(), tmp = new T.Vector3()
  /** 从 Punch 往镜头的方向看，能退多远不碰到东西。五条线里三条被挡才算，细杆子不算。 */
  function clearTo(s, reach) {
    const rx = Math.cos(cam.yaw) * 0.17, rz = -Math.sin(cam.yaw) * 0.17
    for (let d = 0.45; d <= reach + 0.01; d += 0.17) {
      const x = cam.look.x + s.x * d, y = cam.look.y + s.y * d, z = cam.look.z + s.z * d
      if (y < Math.max(world.ground(x, z, y), me.diving ? -99 : world.water(x, z) ?? -99) + 0.1) return Math.max(0.7, d - 0.2)
      // 第十一轮：镜头也不钻进身后的小伙伴身体里，碰到就抬高从它头顶上看
      for (const b of me.bodies) if (b.r < 0.4 && y < me.y + (b.r > 0.3 ? 0.95 : 0.62) && Math.hypot(x - b.x, z - b.z) < b.r + 0.12) return Math.max(0.7, d - 0.2)
      if ((world.solidAt(x, y, z) ? 1 : 0) + (world.solidAt(x + rx, y, z + rz) ? 1 : 0) + (world.solidAt(x - rx, y, z - rz) ? 1 : 0) + (world.solidAt(x, y + 0.17, z) ? 1 : 0) + (world.solidAt(x, y - 0.17, z) ? 1 : 0) >= 3) return Math.max(0.75, d - 0.25)
    }
    return reach
  }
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
    // 抬头看（第八轮）：视线可以从正下方一直转到正上方。往上看的时候镜头不钻进地里，
    // 而是贴着地面留在 Punch 身后，越仰越靠近，只把视线抬起来，天、树冠、星星都看得到
    const up = Math.max(0, -pitch), low01 = Math.min(1, up / 1.2)
    const seat = pitch >= 0 ? dir : tmp.set(Math.sin(cam.yaw), 0, Math.cos(cam.yaw))
    const reach = pitch >= 0 ? dist : dist * (1 - 0.45 * low01)
    // 第十轮：镜头碰到墙、船、屋檐就抬高一点从上面看，抬高也不行就靠近一点，不再把东西变透明
    let free = reach
    if (pitch >= 0) {
      let pickLift = 0, most = -1
      for (const L of flying ? [0] : [0, 0.22, 0.45, 0.7]) { const e = Math.min(1.45, pitch + L); seat.set(Math.sin(cam.yaw) * Math.cos(e), Math.sin(e), Math.cos(cam.yaw) * Math.cos(e)); const f = clearTo(seat, reach); if (f > most + 0.25) { most = f; pickLift = L } if (f >= Math.min(reach, 2.4) - 0.01) break }
      cam.lift = snap ? pickLift : (cam.lift || 0) + (pickLift - (cam.lift || 0)) * Math.min(1, dt * (pickLift > (cam.lift || 0) ? 6 : 1.2))
      const e = Math.min(1.45, pitch + cam.lift); seat.set(Math.sin(cam.yaw) * Math.cos(e), Math.sin(e), Math.cos(cam.yaw) * Math.cos(e))
      free = clearTo(seat, reach)
    } else free = clearTo(seat, reach)
    cam.real += (free - cam.real) * Math.min(1, snap ? 1 : dt * (free < cam.real ? 14 : 2.5))
    camera.position.copy(cam.look).addScaledVector(seat, cam.real)
    if (pitch < 0) camera.position.y -= 0.22 * Math.min(1, up * 3)
    const top = world.water(camera.position.x, camera.position.z) ?? -99, low = Math.max(world.ground(camera.position.x, camera.position.z, camera.position.y), me.diving ? -99 : top) + 0.14
    if (camera.position.y < low) camera.position.y = low
    if (me.diving && camera.position.y > top - 0.12) camera.position.y = top - 0.12
    if (pitch >= 0) camera.lookAt(cam.look)
    else {
      // 正上方也不打转：用转角直接摆镜头，不用 lookAt
      camera.rotation.set(up, cam.yaw, 0, 'YXZ')
    }
    camera.userData.focus = cam.real
    mark(dt)
    camera.updateMatrixWorld()
    grain.seeA.set(camera.position.x, camera.position.y, camera.position.z, 1)
    grain.seeB.set(cam.look.x, cam.look.y, cam.look.z, 1)
  }

  // ---------- 一眼找到他（第八轮） ----------
  //   脚边一圈金色的柔光，头顶一颗慢慢转的小星星；挡在前面的东西再多也看得见星星。按 P 镜头回到他身后，星星亮一下
  const halo = new T.Mesh(new T.RingGeometry(0.2, 0.36, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { k: { value: 0 } },
    vertexShader: 'varying float r; void main(){ r = length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float k; varying float r; void main(){ float a = smoothstep(0.2, 0.25, r) * smoothstep(0.36, 0.26, r); gl_FragColor = vec4(vec3(1.0, 0.76, 0.3) * a * k, 1.0); }' }))
  const starShape = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.45 : 1; i ? starShape.lineTo(Math.sin(a) * r, Math.cos(a) * r) : starShape.moveTo(0, 1) }
  const star = new T.Mesh(new T.ExtrudeGeometry(starShape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }).translate(0, 0, -0.15), new T.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.92, depthTest: false, fog: false }))
  halo.visible = star.visible = false; halo.renderOrder = 5; star.renderOrder = 9; scene.add(halo, star)
  let flash = 0, markT = 0, calm = 1
  me.spot = () => { if (!me.on) return; flash = 2.4; cam.pitch = 0.3; cam.dist = 3.1; cam.yaw = me.turn + Math.PI; cam.touched = 0; me.say('我在这儿！') }
  function mark(dt) {
    markT += dt; flash = Math.max(0, flash - dt)
    const g = friends.group.position, f = Math.min(1, flash)
    halo.visible = !me.swim && !me.air && !me.ride && S.where !== 'flying'; star.visible = true
    const e = 0.3, gx = world.ground(g.x + e, g.z, g.y + 0.3) - world.ground(g.x - e, g.z, g.y + 0.3), gz = world.ground(g.x, g.z + e, g.y + 0.3) - world.ground(g.x, g.z - e, g.y + 0.3)
    if (Math.abs(gx) < 0.9 && Math.abs(gz) < 0.9) halo.quaternion.slerp(Q.setFromUnitVectors(UP, P3.set(-gx, 2 * e, -gz).normalize()), Math.min(1, dt * 10))
    halo.position.set(g.x, g.y + 0.05, g.z); halo.scale.setScalar(1 + 0.06 * Math.sin(markT * 2.4) + 0.8 * f); calm += ((me.speed < 0.5 ? 1 : 0) - calm) * Math.min(1, dt * (me.speed < 0.5 ? 2 : 9)); halo.material.uniforms.k.value = (0.5 + 0.12 * Math.sin(markT * 2.4)) * calm + f
    // 离镜头远就大一点，保持看得清
    const far = camera.position.distanceTo(g), k = 0.026 * Math.max(1, far / 4) * (1 + 1.6 * f)
    star.position.set(g.x, g.y + 0.78 + 0.02 * Math.sin(markT * 2), g.z); star.scale.setScalar(k); star.rotation.y = markT * 1.2
  }

  // ---------- 进和出 ----------
  me.enter = () => {
    if (me.on || !S.ready) return false
    const g = friends.group
    me.on = true
    // 第十六轮：Punch 在摇篮叶上（或正在神树上爬）时，不再从树门口、高草和树干中间开始，
    //   改在神树下面螺旋坡的出口外面：开阔，背后就是神树。镜头先在他前面，看着他的脸
    const fromTree = S.where === 'leaf' || S.where === 'climbing' || S.fade < 1
    if (fromTree) {
      S.fade = 1; S.fading = 0
      const sp = friends.spawn || friends.door
      me.x = sp.x; me.z = sp.z
    } else { me.x = g.position.x; me.z = g.position.z }
    me.y = world.ground(me.x, me.z); me.turn = fromTree && friends.spawn ? friends.spawn.turn : g.rotation.y; me.vy = 0; me.air = false; me.speed = 0; me.oran = 'hug'
    if (S.where !== 'flying') S.where = 'free'
    S.control = control
    S.heightOf = (x, z) => world.ground(x, z)
    S.speak = text => me.say(text, 3)
    S.landed = end => { me.x = end.x; me.z = end.z; me.y = world.ground(end.x, end.z); me.turn = end.turn ?? me.turn; S.where = 'free'; cam.yaw = me.turn + Math.PI; if (end.walk) go = { ...end.walk, run: false, left: 12, ways: world.route(me.x, me.z, end.walk.x, end.walk.z) } }
    // 开场：镜头在 Punch 前面偏一点，看得见他的脸；一走起来镜头会慢慢绕到他身后
    cam.yaw = me.turn + 0.5; cam.pitch = 0.18; cam.dist = cam.real = 2.6; me.opening = true
    tidy(); follow(0, true)
    return true
  }
  me.leave = () => {
    if (!me.on) return
    if (me.act) stopAct()
    me.on = false; keys.clear(); bubbles.clear(); fingers.clear()
    grain.seeA.w = 0; halo.visible = star.visible = false
    S.control = null; S.landed = null; S.speak = null; me.diving = false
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
