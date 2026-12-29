// 更多的猴子（第八轮，2026-12-18）。
//   小伙伴：阿福、团团、米粒，跟着 Punch 到处跑，他停下来它们就在旁边追着玩；
//   路上的人家：一大一小手拉手在各条路上散步、赶集，见到 Punch 会打招呼；
//   满岛的小群：九个品种三五成群。第九轮重写：平时坐着、四脚着地慢慢走，追着玩才跑，高兴了直起身跳两下，
//   两只凑到一起会搂着打闹；Punch 走近了会看他、跟过来，他可以去抱它们、和它们玩。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../kit/tools.js'
import { ROAD_LINES, LAYOUT, FIELDS, pathDist, placeDist, riverDist, lakeDist, coastR } from '../config/layout.js'
import { mountainH } from '../world/terrain/island.js'
import { SPECIES, monkeyGeo, walkGeo, gaitMaterial } from './monkeys.js'
import { fruit } from './troop.js'
import { meadowAt } from '../world/vegetation/meadows.js'
import { Kit } from '../world/architecture/houses.js'

const TAU = Math.PI * 2, pick = a => a[Math.floor(Math.random() * a.length)]

export function makeHerd({ scene, grain, cast, world, bits }) {
  const draw = rng('herd-8')
  // ---------- 跟着 Punch 的小伙伴 ----------
  const pals = ['阿福', '团团', '米粒'].map((name, i) => { const A = cast.hire('macaque-kid', { x: 2 + i, z: 4, scale: 0.8 + i * 0.07, name }); Object.assign(A, { off: [[-1.2, 0.1], [1.25, 0.25], [0.75, -1.15]][i], mode: 0, left: 1 + i, gx: 0, gz: 0 }); return A })
  pals[1].give(fruit(0xf2c84a, 0.05))
  const group = new T.Group(); scene.add(group)
  const out = { pals, with: true, group }
  // 第十轮：小伙伴下水也套上游泳圈，浮得高高的，不再只露半截身子
  const floats = new Map()
  const floatOf = A => { if (!floats.has(A) && A.ready) { const K = new Kit(), c = [[0xff7a8a, 0xffffff], [0x5ac0f0, 0xfff6d8], [0x8ad86a, 0xffffff]][floats.size % 3]; for (let i = 0; i < 12; i++) K.put(new T.TorusGeometry(0.25, 0.085, 10, 4, TAU / 12), c[i % 2], 0, 0.34, 0, 1, 1, 1, i / 12 * TAU, Math.PI / 2); const m = K.mesh(new T.MeshLambertMaterial({ vertexColors: true })); A.root.add(m); floats.set(A, m) } return floats.get(A) }
  const stand = A => { const wet = world.water(A.x, A.z), g = world.ground(A.x, A.z, A.y + 0.4); A.wet = wet !== null && g < wet - 0.2; A.y = A.wet ? wet - 0.15 + 0.015 * Math.sin(t * 2 + A.x) : g; A.deep = A.wet; A.pitch = A.wet ? -0.12 : 0; const r = floatOf(A); if (r) r.visible = A.wet }
  const dry = (x, z) => { const w = world.water(x, z); return (w === null || world.ground(x, z, 1e9) > w - 0.1) && !world.blocked(x, z) }
  /** 跟着走的位置：Punch 在岸上，它们就不下水；那边没地方站，就换到他身后能站的地方。 */
  const beside = (lead, off) => { const s = Math.sin(lead.turn), c = Math.cos(lead.turn), p = (a, b) => [lead.x + c * a + s * b, lead.z - s * a + c * b]; if (lead.swim) return p(...off); for (const [a, b] of [off, [off[0] * 0.5, off[1] - 0.6], [-off[0], off[1]], [off[0] * 0.35, -1.1 - Math.abs(off[0]) * 0.5], [off[0] * 0.3, 1 + Math.abs(off[0]) * 0.5]]) { const q = p(a, b); if (dry(...q)) return q } return null }
  function palStep(dt, lead, night, quiet) {
    for (const [i, A] of pals.entries()) {
      A.shown = out.with && night < 0.85
      if (!A.shown || A.busy) continue
      const d = Math.hypot(A.x - lead.x, A.z - lead.z)
      if (d > 16) {
        // 落下太远：从你看不见的那一边赶上来，不在眼前凭空冒出来
        for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, r = 3 + Math.random() * 4, x = lead.x + Math.sin(a) * r, z = lead.z + Math.cos(a) * r; if (!lead.swim && !dry(x, z)) continue; const was = [A.x, A.y, A.z]; A.x = x; A.z = z; A.y = world.ground(x, z, lead.y === undefined ? 1e9 : lead.y + 0.6); if (cast.env.seen(A) && d < 60) { [A.x, A.y, A.z] = was; continue } stand(A); if (i === 0) A.say('等等我们！'); break }
        continue
      }
      const spot = beside(lead, [A.off[0], -A.off[1]]); if (!spot) { A.play('sit'); stand(A); continue }
      const [hx, hz] = spot
      let gx = hx, gz = hz, sp = 0
      if (quiet && d < 4) { A.face(lead.x, lead.z, dt, 3); if (d < 1.1) { gx = A.x + (A.x - lead.x) / (d || 1); gz = A.z + (A.z - lead.z) / (d || 1); sp = 0.9 } else { if (A.clip === 'run' || A.clip === 'walk') A.play(pick(['sit', 'look_up', 'groom'])); stand(A); continue } }
      // 追上去和自己玩之间留一段：离开 2.1 米才追，追到 1.5 米以内才停，不在 1.9 米那条线上来回切
      else if ((A.chasing = d > (A.chasing ? 1.5 : 2.1) || lead.speed > 0.4)) sp = Math.hypot(hx - A.x, hz - A.z) > 0.35 ? Math.min(4.2, Math.max(lead.speed || 0, 0.9) + Math.max(0, d - 1.6) * 1.1) : 0
      else {
        // 停下来了：各玩各的，追两圈、坐一会儿、蹦一蹦
        A.left -= dt
        if (A.left <= 0) { A.mode = Math.floor(Math.random() * 4); A.left = 2 + Math.random() * 4; const a = Math.random() * TAU; A.gx = lead.x + Math.sin(a) * (0.9 + Math.random()); A.gz = lead.z + Math.cos(a) * (0.9 + Math.random()); if (!lead.swim && !dry(A.gx, A.gz)) A.mode = 1; if (Math.random() < 0.22) A.say(pick(['Punch，我们去哪儿？', '看我看我！', '嘿嘿。', '你的奥兰真乖。', '我也想抱抱。', 'Punch 最好了！'])) }
        if (A.mode === 0) { gx = A.gx; gz = A.gz; sp = 1.5 } else { A.play(['', 'sit', 'cheer', 'groom'][A.mode]); A.face(lead.x, lead.z, dt, 3) }
      }
      // 两边都绕不过去：站一会儿，看着 Punch，等他走开了再追，不在墙边来回蹭
      if ((A.stuck = Math.max(0, (A.stuck || 0) - dt)) > 0) { sp = 0; A.face(lead.x, lead.z, dt, 3) }
      if (sp) {
        const dx = gx - A.x, dz = gz - A.z, D = Math.hypot(dx, dz)
        // 第十二轮：贴着墙绕的时候认准一边绕，不左一下右一下地抖；朝向跟着真正走的方向转，跑和走之间留一段不来回切
        if (D > 0.12) { const q = Math.min(D, sp * dt), nx = A.x + dx / D * q, nz = A.z + dz / D * q; const okay = (x, z) => (A.wet || lead.swim ? !world.wetBlocked(x, z) : true) && (!world.blocked(x, z) || A.wet) && (lead.swim || A.wet || dry(x, z)); A.px = A.x; A.pz = A.z; A.slide = Math.max(0, (A.slide || 0) - dt); if (okay(nx, nz) || !okay(A.x, A.z)) { A.x = nx; A.z = nz } else { const sd = A.slide > 0 ? A.side : (okay(A.x + dz / D * q, A.z - dx / D * q) ? 1 : -1); if (okay(A.x + sd * dz / D * q, A.z - sd * dx / D * q)) { A.x += sd * dz / D * q; A.z -= sd * dx / D * q; A.side = sd; A.slide = 0.8 } else { A.slide = 0; A.stuck = 1.2 } } const mvx = A.x - (A.px ?? A.x), mvz = A.z - (A.pz ?? A.z); A.px = A.x; A.pz = A.z; if (Math.hypot(mvx, mvz) > 0.2 * q) A.turn += (((Math.atan2(mvx, mvz) - A.turn) % TAU + TAU + Math.PI) % TAU - Math.PI) * Math.min(1, dt * 6); A.running = A.running ? sp > 1.1 : sp > 1.5; A.play(A.wet ? 'walk' : A.running ? 'run' : 'walk', A.wet ? 1.8 : sp > 1.3 ? 0.7 * Math.max(sp, 2) : 1.6) } else if (A.clip === 'run' || A.clip === 'walk') A.play('stand')
      } else if (A.clip === 'run' || A.clip === 'walk') A.play('stand')
      stand(A)
    }
  }
  // ---------- 路上散步的一家子 ----------
  const walkers = []
  ROAD_LINES.forEach((R, k) => {
    const pts = R.line.filter(p => placeDist(p.x, p.z).d > 1.4 && Math.hypot(p.x, p.z) > 17); if (pts.length < 20) return
    const big = cast.hire(k % 2 ? 'macaque-mum' : 'macaque-dad', { scale: 0.96 }), kid = cast.hire('macaque-kid', { scale: 0.78 }); if (k % 3 === 0) big.give(fruit([0xf2a83a, 0xe8404a, 0xf2d84a][k % 9 / 3], 0.07)); if (k % 3 === 1) kid.give(fruit(0xe8404a, 0.05))
    walkers.push({ pts, big, kid, at: draw() * pts.length, dir: k % 2 ? 1 : -1, rest: 0, hi: 0, side: k % 2 ? 0.28 : -0.28 })
  })
  function walk(w, dt, guest) {
    const b = w.big; if (b.busy || w.kid.busy) return; w.hi -= dt
    if (guest && w.hi <= 0 && Math.hypot(guest.x - b.x, guest.z - b.z) < 2.4) { w.hi = 30; w.rest = 3; b.play('wave'); w.kid.play('cheer'); b.say(pick(['Punch，吃了没？', '今天天气真好。', '慢慢走，不着急。', '上我们家坐坐。'])); if (Math.random() < 0.6) setTimeout(() => w.kid.say(pick(['Punch 哥哥！', '哇，是 Punch！'])), 700) }
    if (w.rest > 0) { w.rest -= dt; if (guest && w.hi > 25) { b.face(guest.x, guest.z, dt); w.kid.face(guest.x, guest.z, dt) } stand(b); stand(w.kid); if (w.rest <= 0) b.play('walk') ; return }
    w.at += w.dir * dt * 1.35; if (w.at < 1 || w.at > w.pts.length - 2) { w.dir *= -1; w.at = Math.max(1, Math.min(w.pts.length - 2, w.at)); w.rest = 3 + Math.random() * 4; b.play('sit'); w.kid.play(pick(['cheer', 'sit', 'look_up'])); return }
    const i = Math.floor(w.at), p = w.pts[i], q = w.pts[i + 1], f = w.at - i, x = p.x + (q.x - p.x) * f, z = p.z + (q.z - p.z) * f, tx = p.dx * w.dir, tz = p.dz * w.dir
    if (Math.hypot(q.x - p.x, q.z - p.z) > 1.5) { w.at += w.dir; return }
    b.x = x + tz * w.side; b.z = z - tx * w.side; b.turn += (((Math.atan2(tx, tz) - b.turn) % TAU + TAU + Math.PI) % TAU - Math.PI) * Math.min(1, dt * 5); w.kid.x = x - tz * w.side * 0.6 - tx * 0.12; w.kid.z = z + tx * w.side * 0.6 - tz * 0.12; w.kid.turn = b.turn
    b.play('walk', 1.1); w.kid.play('walk', 1.7); stand(b); stand(w.kid)
  }
  // ---------- 满岛蹦跶的小家伙 ----------
  const packs = [], names = Object.keys(SPECIES)
  const fine = (x, z) => !meadowAt(x, z) && pathDist(x, z) > 0.8 && placeDist(x, z).d > 1 && riverDist(x, z) > 4.5 && lakeDist(x, z).d > 1.2 && Math.hypot(x, z) > LAYOUT.garden + 2.5 && Math.hypot(x, z) < Math.min(LAYOUT.island - 8, coastR(x, z) - 13) && mountainH(x, z) < 5 && !FIELDS.some(F => Math.hypot(F.x - x, F.z - z) < 11) && !world.blocked(x, z)
  for (let k = 0; k < 1500 && packs.length < 42; k++) { const a = draw() * TAU, r = 19 + draw() * 78, x = Math.sin(a) * r, z = Math.cos(a) * r; if (!fine(x, z) || pathDist(x, z) > 11 || packs.some(p => Math.hypot(p.x - x, p.z - z) < 7)) continue; packs.push({ x, z, sp: names[packs.length % names.length], n: 3 + Math.floor(draw() * 3) }) }
  const by = {}, all = []
  packs.forEach(p => { p.next = 4 + draw() * 10; p.list = []; for (let i = 0; i < p.n; i++) { const b = { sp: p.sp, name: SPECIES[p.sp].name, p, i, x: p.x + i * 0.5, z: p.z, y: 0, gx: p.x, gz: p.z, t: draw() * 5, a: draw() * TAU, ph: draw() * 6, s: i === 0 ? 1.05 : 0.68 + 0.2 * draw(), mode: 'sit', v: 0, want: 0, up: 0, rear: 0, hi: 0 }; p.list.push(b); all.push(b); (by[p.sp] ||= []).push(b) } })
  // 每个品种两套：坐着的和走路的。坐下时走路那套缩成零，走起来反过来
  const mat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'live'), stride = gaitMaterial(grain)
  const flocks = Object.entries(by).map(([sp, list]) => {
    const sit = new T.InstancedMesh(monkeyGeo(sp), mat, list.length), go = new T.InstancedMesh(walkGeo(sp), stride, list.length)
    const gait = new T.InstancedBufferAttribute(new Float32Array(list.length * 2), 2); go.geometry.setAttribute('gait', gait)
    for (const m of [sit, go]) { m.castShadow = true; m.frustumCulled = false; group.add(m) }
    for (const q of list) q.y = world.ground(q.x, q.z)
    return { sit, go, gait, list }
  })
  const mt = new T.Matrix4(), none = new T.Matrix4().makeScale(0, 0, 0), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3()
  const gap = d => ((d % TAU) + TAU + Math.PI) % TAU - Math.PI
  // 第十一轮：小猴子不走进比它还高的花海里，免得只露出半截身子
  const open = (x, z) => world.water(x, z) === null && !world.blocked(x, z) && !(meadowAt(x, z)?.k > 0.25)
  let t = 0, first = true
  function think(b, guest, near, night) {
    if (b.mate) { b.mate.mate = null; b.mate = null }
    const r = Math.random()
    if (night > 0.7) { b.mode = 'sit'; b.t = 6; return }
    if (near < 5 && r < 0.4) { const a = Math.random() * TAU, d = 0.8 + Math.random() * 0.9; b.mode = 'go'; b.want = near > 3 ? 1.3 : 0.5; b.gx = guest.x + Math.sin(a) * d; b.gz = guest.z + Math.cos(a) * d; b.t = 6 }
    else if (r < 0.42) { b.mode = 'sit'; b.t = 3 + Math.random() * 6 }
    else if (r < 0.86) { const a = Math.random() * TAU, d = 0.6 + Math.random() * 3; b.mode = 'go'; b.want = Math.random() < 0.3 ? 1.35 : 0.42; b.gx = b.p.x + Math.sin(a) * d; b.gz = b.p.z + Math.cos(a) * d; b.t = 7 }
    else { b.mode = 'glad'; b.t = 1.6 }
  }
  function pair(p, dt) {
    // 一群里隔一阵子有两只凑到一起：跑过去，搂着推推搡搡，完了都高兴地跳两下
    p.next -= dt; if (p.next > 0) return
    p.next = 9 + Math.random() * 14
    const free = p.list.filter(b => !b.held && !b.mate && b.mode !== 'tussle'); if (free.length < 2) return
    const [a, b] = free.sort(() => Math.random() - 0.5); a.mate = b; b.mate = a
    for (const k of [a, b]) { k.mode = 'meet'; k.t = 7; k.want = 1.2 }
  }
  function roam(dt, focus, reach, guest, night) {
    if (night < 0.7) for (const p of packs) if (Math.abs(p.x - focus.x) + Math.abs(p.z - focus.z) < reach) pair(p, dt)
    for (const { sit, go, gait, list } of flocks) {
      list.forEach((b, i) => {
        // 第十一轮：走出看护范围的先坐下歇着（只换一次坐姿），不再停在迈步的半空里像石像
        if (!first && !b.held && Math.abs(b.x - focus.x) + Math.abs(b.z - focus.z) > reach) {
          if (b.parked) return
          b.parked = true; b.mode = 'sit'; if (b.mate) { b.mate.mate = null; if (b.mate.mode === 'meet' || b.mate.mode === 'tussle') b.mate.mode = 'sit' } b.mate = null; b.v = 0; b.walks = false; b.rear = 0; b.t = 2 + Math.random() * 4
          mt.compose(v.set(b.x, b.y, b.z), q.setFromEuler(e.set(0, b.a, 0, 'YXZ')), s3.setScalar(b.s)); sit.setMatrixAt(i, mt); go.setMatrixAt(i, none); sit.instanceMatrix.needsUpdate = go.instanceMatrix.needsUpdate = true
          return
        }
        b.parked = false
        const near = guest ? Math.hypot(guest.x - b.x, guest.z - b.z) : 99
        let rear = 0, hop = 0, roll = 0, speed = 0, sway = 0
        if (b.held) { b.v = 0 }
        else {
          b.t -= dt
          if (b.t <= 0) think(b, guest, near, night)
          if (b.mode === 'meet' && b.mate) {
            b.gx = b.mate.x; b.gz = b.mate.z
            if (Math.hypot(b.x - b.mate.x, b.z - b.mate.z) < 0.36) { const m = b.mate, T0 = 3 + Math.random() * 2.5; for (const k of [b, m]) { k.mode = 'tussle'; k.t = T0; k.want = 0 } }
          }
          if (b.mode === 'go' || b.mode === 'meet') {
            const dx = b.gx - b.x, dz = b.gz - b.z, D = Math.hypot(dx, dz), turn = gap(Math.atan2(dx, dz) - b.a)
            if (D < 0.14) { if (b.mode === 'go') { b.mode = Math.random() < 0.2 ? 'glad' : 'sit'; b.t = b.mode === 'glad' ? 1.5 : 2 + Math.random() * 5 } }
            else {
              // 先转身再迈步，朝着脸的方向走，不横着滑
              b.a += turn * Math.min(1, dt * 5); speed = b.want * Math.max(0.15, Math.cos(Math.min(1.5, Math.abs(turn)))) * Math.min(1, 0.35 + D)
              const st = b.v * dt, nx = b.x + Math.sin(b.a) * st, nz = b.z + Math.cos(b.a) * st, toMe = guest && Math.hypot(nx - guest.x, nz - guest.z) < 0.36
              if (open(nx, nz) && !toMe) { b.x = nx; b.z = nz } else { b.mode = 'sit'; b.t = 1 + Math.random() * 3 }
            }
          } else if (b.mode === 'tussle' && b.mate) {
            const m = b.mate, a = Math.atan2(m.x - b.x, m.z - b.z); b.a += gap(a - b.a) * Math.min(1, dt * 8); rear = 0.95; sway = 0.16 * Math.sin(t * 7 + b.i); roll = 0.22 * Math.sin(t * 5.5 + b.i * 1.5); speed = 0
            const D = Math.hypot(m.x - b.x, m.z - b.z) || 1, pull = (D - 0.25) * Math.min(1, dt * 4) / 2; b.x += (m.x - b.x) / D * pull; b.z += (m.z - b.z) / D * pull
            if (b.t <= dt) { b.mode = 'glad'; b.t = 1.4; b.mate = null }
          } else if (b.mode === 'glad') { rear = 0.85; hop = 0.09 * Math.abs(Math.sin(t * 6.2 + b.ph)); sway = 0.3 * Math.sin(t * 6.2) }
          else if (near < 3.2) b.a += gap(Math.atan2(guest.x - b.x, guest.z - b.z) - b.a) * Math.min(1, dt * 2.5)
          b.v += (speed - b.v) * Math.min(1, dt * 5)
          b.ph += b.v * dt * (b.v > 0.8 ? 11 : 15)
          const r = 0.11 * b.s, g0 = world.ground(b.x, b.z), g = Math.max(g0, ...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([p, q]) => { const h = world.ground(b.x + p, b.z + q); return h - g0 < 0.2 ? g0 + (h - g0) * 0.75 : g0 })); b.y += (g - b.y) * Math.min(1, dt * 12)
        }
        // 坐着的和走路的是两个模型：站起来、坐下去都先直起身子再换，不会一眨眼变个样
        const H = b.held, walking = !H && (b.v > 0.05 || b.mode !== 'sit')
        if (walking && !b.walks) { b.walks = true; b.rear = 0.95 } else if (!walking && b.walks) { rear = 1.05; if (b.rear > 0.9) { b.walks = false; b.settle = 0.35 } }
        b.settle = Math.max(0, (b.settle || 0) - dt)
        b.rear += (rear - b.rear) * Math.min(1, dt * 7)
        const moving = !H && b.walks, run = Math.min(1, Math.max(0, b.v - 0.6) * 1.6)
        if (H) { mt.compose(v.set(H.x, H.y, H.z), q.setFromEuler(e.set(H.tip || 0, H.turn, H.roll || 0, 'YXZ')), s3.setScalar(b.s)); sit.setMatrixAt(i, mt); go.setMatrixAt(i, none) }
        else if (moving) {
          const bob = 0.008 * Math.abs(Math.sin(b.ph)) + run * 0.028 * Math.max(0, Math.sin(b.ph))
          mt.compose(v.set(b.x, b.y + bob + hop + b.rear * 0.06 * b.s, b.z), q.setFromEuler(e.set(-b.rear + run * 0.09 * Math.sin(b.ph + 1), b.a, roll, 'YXZ')), s3.setScalar(b.s)); go.setMatrixAt(i, mt); sit.setMatrixAt(i, none)
          gait.setXY(i, b.rear > 0.08 ? t * 7 + b.ph * 0 : b.ph, b.rear > 0.08 ? 0.45 + Math.abs(sway) : 0.2 + 0.36 * Math.min(1, b.v) + 0.14 * run)
        } else { mt.compose(v.set(b.x, b.y + 0.006 * Math.max(0, Math.sin(t * 2 + b.i)), b.z), q.setFromEuler(e.set(0.05 * Math.sin(t * 0.9 + b.i * 2), b.a + 0.35 * Math.sin(t * 0.5 + b.i * 2.4), 0, 'YXZ')), s3.setScalar(b.s)); sit.setMatrixAt(i, mt); go.setMatrixAt(i, none) }
      })
      sit.instanceMatrix.needsUpdate = go.instanceMatrix.needsUpdate = gait.needsUpdate = true
    }
    first = false
  }
  out.small = all; out.walkers = walkers
  out.count = pals.length + walkers.length * 2 + all.length
  // 第十一轮：走路的一家人远处的也每帧走，不再十分之一的速度原地踏步
  out.update = (dt, night, lead, guest, quiet, focus, reach) => { t += dt; palStep(dt, lead, night, quiet); for (const w of walkers) { w.big.shown = w.kid.shown = night < 0.9; w.big.roams = w.kid.roams = false; walk(w, dt, guest) } roam(dt, focus, reach, guest, night) }
  return out
}
