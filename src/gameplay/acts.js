// Punch 能做的事（第七轮，2026-12-18）。每件事是一段剧本：一个生成器函数，每一帧往前走一步，yield 交回这一帧过了多少秒。
//   坐大风车、坐缆车、滑长滑梯、荡秋千、泡温泉；
//   团雪球打雪仗、堆小雪人、在雪里打滚；
//   捉迷藏：Punch 数数找三个小伙伴，再换他躲；
//   美食天地看大厨做饭、尝一口；
//   野果园偷果子，酸得满地逃窜；
//   带奥兰上学，老师提问可以举手、可以说不、可以溜走；
//   水帘洞吃甜果、喝百果酿，醉倒了四仰八叉地睡；
//   冬天围炉听丰年；
//   和猴子们：让猴妈妈抱抱（尾巴卷住他）、把最红的果子塞进长辈嘴里、和小伙伴打闹；
//   发脾气：跺脚、打滚，发完了有猴子过来陪着；它们从来不怪他。
// 每件事 Punch 都可以半路走开。
// 这个文件是自己新写的。
import * as T from 'three'
import { PLACES, HUAGUO, MOUNTAINS } from '../config/layout.js'
import { mountainH } from '../world/terrain/island.js'
import { WINDMILL } from '../world/regions/windmill.js'
import { spotIn } from './world.js'
import { fruit } from '../characters/troop.js'
import { cup, mesh } from './stages.js'
import { turnGap } from '../characters/cast.js'
import { SPECIES } from '../characters/monkeys.js'
import { Kit, G } from '../world/architecture/houses.js'

const pick = a => a[Math.floor(Math.random() * a.length)]
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const SOUR = {
  hawthorn: { name: '野山楂', color: 0xc8282a, line: '酸——！！！' }, greenplum: { name: '青梅', color: 0x9ac04a, line: '牙！牙要掉了！！' },
  roxburgh: { name: '刺梨', color: 0xe0a030, line: '又酸又扎嘴！！' }, physalis: { name: '酸浆', color: 0xf07a2a, line: '酸酸酸酸酸！' },
}

export function makeActs({ scene, me, ui, bits, world, stages, troop, mountains, windmill, houses, treeSpots, bubbles, clock, setSeason, cast, herd, smalls, gear, reef, weather, more }) {
  const { wait } = me
  const orchard = PLACES.find(p => p.id === 'orchard'), snow = PLACES.find(p => p.id === 'snow')
  const wild = treeSpots.filter(t => SOUR[t.kind] && Math.hypot(t.x - orchard.x, t.z - orchard.z) < orchard.size)
  const peaches = treeSpots.filter(t => t.kind === 'peach' || t.kind === 'pomegranate' || t.kind === 'fig')
  const toYaw = (a, b) => Math.atan2(a.x - b.x, a.z - b.z)        // 镜头站在 a 那一侧看 b
  const S = { season: 'spring', night: 0, hour: 8 }

  /** 一件事的外壳：先问他愿不愿意，再开始。 */
  const act = (id, label, gen, o = {}) => ({ id, label, run: () => me.start(label, (function* () { if (!o.sure && !(yield* me.willing(id))) return; yield* gen() })(), o) })

  // ---------------- 大风车 ----------------
  const millAt = v => windmill.group.localToWorld(v.clone())
  const deck = millAt(windmill.deck)
  world.decks.push({ x: deck.x, z: deck.z, r: 1.75, top: deck.y })
  function* rideMill() {
    const n = { x: Math.sin(windmill.group.rotation.y), z: Math.cos(windmill.group.rotation.y) }
    // 挑一个快转到底的空舱，风车转快一点来接他
    const cab = windmill.free.map(c => ({ c, left: (windmill.low(c) + Math.PI * 2) % (Math.PI * 2) })).sort((a, b) => (a.left < 0.15 ? 9 : a.left) - (b.left < 0.15 ? 9 : b.left))[0].c
    yield* me.walkTo(deck.x + n.x * 0.75, deck.z + n.z * 0.75)
    me.say('风车，来接我！'); me.play('wave')
    me.shot = { yaw: windmill.group.rotation.y + 0.5, pitch: 0.12, dist: 6 }
    try {
      windmill.setRush(6)
      while ((windmill.low(cab) + Math.PI * 2) % (Math.PI * 2) > 0.1) { yield; me.face(WINDMILL.x, WINDMILL.z, 0.05) }
      windmill.setRush(1.25)
      me.ride = true; me.lock = true
      const p = new T.Vector3()
      let t = 0, said = 0, far = false
      while (true) {
        const dt = yield
        t += dt
        cab.holder.getWorldPosition(p)
        me.x = p.x; me.y = p.y - 0.94; me.z = p.z; me.turn = windmill.group.rotation.y + 0.25 * Math.sin(t * 0.3)
        me.play(me.night > 0.5 || t % 14 < 7 ? 'look_up' : 'hug')
        const up = (windmill.low(cab) + Math.PI * 2) % (Math.PI * 2)     // 从 2π 一路降到 0
        me.shot = { yaw: windmill.group.rotation.y + 0.7 - t * 0.02, pitch: 0.18, dist: 4.6, lift: 0.1 }
        if (said === 0 && t > 3) { said = 1; me.say('动了动了！') }
        if (said === 1 && up < 4.2) { said = 2; me.say('奥兰你看，那是我们的家。', 4) }
        if (said === 2 && up < 3.1) { said = 3; me.say(S.night > 0.5 ? '伸手就能摸到星星。' : '整座岛都在下面！', 4) }
        if (t > 3 && up < 3.2 && up > 1.5) far = true
        if (far && up < 0.12) break
      }
    } finally { windmill.setRush(1); me.ride = false; me.lock = false }
    me.x = deck.x + n.x * 0.4; me.z = deck.z + n.z * 0.4; me.y = deck.y
    me.play('cheer'); me.say(pick(['还要再来一圈！', '腿有点软。'])); yield* wait(1.6)
  }

  // ---------------- 缆车 ----------------
  const car = new T.Mesh(mountains.carGeo, new T.MeshLambertMaterial({ vertexColors: true, color: 0xf2c84a })); car.visible = false; car.castShadow = true; scene.add(car)
  car.scale.setScalar(1.15)
  function* rideRope(R, from) {
    const A = R.ends[from], B = R.ends[1 - from]
    yield* me.walkTo(A.x, A.z, { sec: 3 })
    me.say(`去${B.name}！`); me.play('cheer'); yield* wait(0.9)
    const long = Math.max(13, R.L / 1.9)
    me.ride = true; me.lock = true; car.visible = true
    try {
      let t = 0, said = false
      while (t < long) {
        const dt = yield
        t += dt
        const k = t / long, e = k * k * (3 - 2 * k) * 0.35 + k * 0.65, p = R.pt(from ? 1 - e : e, from ? 1 : -1)
        car.position.copy(p); car.rotation.set(0, R.ang + Math.PI / 2, 0.04 * Math.sin(t * 1.7))
        const back = R.ang + (from ? Math.PI : 0)
        // 坐在吊厢顶上：看得见人，人也看得见山
        me.x = p.x; me.y = p.y - 0.3; me.z = p.z; me.turn = back
        me.play(t % 9 < 5 ? 'hug' : 'look_up')
        me.shot = { yaw: back + Math.PI + 0.55, pitch: 0.26, dist: 3.4 }
        if (!said && k > 0.4) { said = true; me.say(pick(['下面的树像小蘑菇。', '奥兰别往下看。', '风把我的毛吹歪了。']), 3.5) }
      }
    } finally { me.ride = false; me.lock = false; car.visible = false }
    me.byRope = 12; me.x = B.x; me.z = B.z; me.y = B.y
    ui.toast(`到了${B.name}`); me.play('cheer'); yield* wait(1)
  }

  // ---------------- 长滑梯 ----------------
  function* slideDown(sl) {
    const a = sl.curve.getPointAt(0)
    yield* me.walkTo(a.x, a.z, { sec: 3 })
    me.say('三、二、一——'); me.play('cheer'); yield* wait(0.9)
    me.ride = true; me.lock = true
    try {
      let k = 0, v = 0.02
      const p = new T.Vector3(), d = new T.Vector3(), L = sl.curve.getLength()
      while (k < 1) {
        const dt = yield
        v = Math.min(6.5, v + dt * 2.6); k = Math.min(1, k + v * dt / L)
        sl.curve.getPointAt(k, p); sl.curve.getTangentAt(Math.min(0.999, k), d)
        me.x = p.x; me.y = p.y + 0.24; me.z = p.z; me.turn = Math.atan2(d.x, d.z); me.pitch = -Math.asin(d.y) * 0.8
        me.play('sit'); me.shot = { yaw: me.turn + Math.PI + 0.3, pitch: 0.3, dist: 3.6 }
        if (k > 0.3 && k - v * dt / L <= 0.3) me.say('呜——呼——！')
      }
    } finally { me.ride = false; me.lock = false; me.pitch = 0 }
    bits.burst(me.x, me.y, me.z, { n: 24, color: 0xd8f0ff, up: 2 })
    me.play('tantrum', 0.7); me.say('哈哈哈哈！'); yield* wait(1.6)
  }

  // ---------------- 秋千、温泉 ----------------
  function* swing(pivot) {
    me.ride = true
    const p = new T.Vector3(), b = new T.Vector3()
    let t = 0
    me.say('推我！高一点！')
    const a = Math.random() * 6.28
    while (true) {
      t += yield
      p.set(0, -1.28, 0).applyMatrix4(pivot.matrixWorld); b.set(0, 0, 0).applyMatrix4(pivot.matrixWorld)
      me.x = p.x; me.y = p.y - 0.02; me.z = p.z
      const f = new T.Vector3(0, 0, 1).transformDirection(pivot.matrixWorld)
      me.turn = Math.atan2(f.x, f.z); me.pitch = -Math.asin(f.y)
      me.play('sit')
      me.shot = { yaw: me.turn + 0.9, pitch: 0.15, dist: 3.4 }
      if (Math.floor(t / 9) !== Math.floor((t - 0.02) / 9)) me.say(pick(['脚碰到天了！', '奥兰抱紧。', '再高！', '风在耳朵里唱歌。']))
    }
    void a
  }
  const spring = spotIn('snow', -4.9, -0.87)
  function* soak() {
    const x = spring.x + Math.sin(3.6) * 0.55, z = spring.z + Math.cos(3.6) * 0.55
    yield* me.walkTo(x, z, { sec: 4 })
    const o = { x: spring.x + 1.75, z: spring.z + 0.4, turn: -1.4 }
    me.oranSpot = o
    me.ride = true
    let t = 0
    me.say('呼——暖到骨头里。')
    const fam = troop.members.filter(m => m.fam.bath)
    me.shot = { yaw: toYaw({ x, z }, spring) + Math.PI + 0.4, pitch: 0.3, dist: 2.7 }
    while (true) {
      t += yield
      me.x = x; me.z = z; me.y = world.ground(x, z) - 0.06; me.face(spring.x, spring.z, 0.05)
      me.play(t % 16 < 10 ? 'sit' : 'look_up', 0.6)
      if (Math.floor(t / 7) !== Math.floor((t - 0.02) / 7)) Math.random() < 0.5 ? pick(fam).say(pick(['水温刚好。', 'Punch 头上有雪花。', '靠过来，这边热。'])) : me.say(pick(['脚趾头都软了。', '再泡一会儿。', '奥兰怕水，它帮我看衣服。']))
    }
  }

  // ---------------- 玩雪 ----------------
  const balls = []
  const ballGeo = new T.IcosahedronGeometry(1, 2), ballMat = new T.MeshLambertMaterial({ color: 0xf6f9ff, emissive: 0x8899bb, emissiveIntensity: 0.15 })
  function toss(from, to, size = 0.06) {
    const m = new T.Mesh(ballGeo, ballMat); m.scale.setScalar(size); m.castShadow = true; scene.add(m)
    balls.push({ m, from: from.clone(), to: to.clone(), t: 0, dur: 0.35 + from.distanceTo(to) / 9 })
    return balls[balls.length - 1]
  }
  function* snowball() {
    me.play('stand'); bits.burst(me.x, me.y + 0.1, me.z, { kind: 'dust', n: 5, speed: 0.4, up: 0.6, floor: me.y })
    const foe = troop.nearest(me.x, me.z, 7, ['kid', 'dad', 'mum'])
    if (foe) me.face(foe.x, foe.z)
    me.play('throw'); yield* wait(0.95)
    const a = new T.Vector3(me.x + Math.sin(me.turn) * 0.2, me.y + 0.6, me.z + Math.cos(me.turn) * 0.2)
    const b = foe ? new T.Vector3(foe.x, foe.y + 0.4, foe.z) : new T.Vector3(me.x + Math.sin(me.turn) * 5, 0, me.z + Math.cos(me.turn) * 5)
    if (!foe) b.y = world.ground(b.x, b.z)
    const ball = toss(a, b)
    while (ball.t < 1) yield
    if (!foe) { me.say(pick(['好远！', '看我的！'])); yield* wait(0.5); return }
    // 打中了：它笑，团一个扔回来；轻轻的，碎在脚边或者糊他一脸
    const F = foe.fam
    troop.borrow(F, foe)
    try {
      foe.face(me.x, me.z, 1, 9); foe.play(foe.role === 'kid' ? 'cheer' : 'wave'); foe.say(pick(['打中啦！哈哈！', '哎哟，冰脖子！', '好啊 Punch，看招！'])); yield* wait(1.3)
      foe.face(me.x, me.z, 1, 9); foe.play(foe.role === 'kid' ? 'throw' : 'wave'); yield* wait(0.9)
      const back = toss(new T.Vector3(foe.x, foe.y + 0.6, foe.z), new T.Vector3(me.x, me.y + 0.42, me.z))
      while (back.t < 1) yield
      me.play('cheer'); me.say(pick(['糊我脸上了！', '呸呸，雪是甜的！', '再来！'])); yield* wait(1.4)
    } finally { troop.giveBack(F) }
  }
  function* rollInSnow() {
    me.say('哇——'); me.play('tantrum', 0.8)
    const t0 = me.turn, dx = Math.cos(t0), dz = -Math.sin(t0)
    let t = 0
    while (t < 3.2) { const dt = yield; t += dt; me.x += dx * dt * 0.5 * Math.sin(t * 2); me.z += dz * dt * 0.5 * Math.sin(t * 2); if (Math.random() < dt * 14) bits.burst(me.x, me.y + 0.1, me.z, { n: 4, speed: 0.8, up: 0.9, floor: me.y }) }
    me.play('sprawl'); me.say('雪软得像云。'); yield* wait(2.4)
  }
  const men = []
  function* snowman() {
    const x = me.x + Math.sin(me.turn) * 0.55, z = me.z + Math.cos(me.turn) * 0.55
    const K = new Kit(), w = 0xfafcff
    K.put(G.ball, w, 0, 0.14, 0, 0.17); K.put(G.ball, w, 0, 0.36, 0, 0.12)
    for (const s of [-1, 1]) { K.put(G.ball, w, s * 0.11, 0.37, 0, 0.03, 0.04, 0.02); K.put(G.ball, 0x1a1210, s * 0.04, 0.385, 0.1, 0.014); K.beam(0x6a4a2a, [s * 0.13, 0.2, 0], [s * 0.27, 0.3, 0.02], 0.008) }
    K.put(G.ball, 0xf0b4aa, 0, 0.35, 0.085, 0.06, 0.05, 0.04); K.put(G.cyl, pick([0xd83a4a, 0x3f7fd0, 0x5aa04a, 0xf2a83a]), 0, 0.265, 0, 0.11, 0.035, 0.11)
    const m = mesh(K); m.castShadow = true; m.position.set(x, world.ground(x, z, me.y + 0.3), z); m.rotation.y = me.turn + Math.PI; scene.add(m); men.push(m)
    if (men.length > 12) men.shift().removeFromParent()
    me.play('groom', 1.6); me.say('滚一个大的，再滚一个小的。')
    let t = 0
    while (t < 4) { const dt = yield; t += dt; m.scale.setScalar(0.15 + 0.85 * Math.min(1, t / 3.6)); if (Math.random() < dt * 6) bits.burst(x, m.position.y + 0.1, z, { n: 3, speed: 0.5, up: 0.5, floor: m.position.y }) }
    me.play('cheer'); me.say(pick(['这个是奥兰。', '这个是妈妈。', '这个是我，小一点的我。', '给它一条围巾，就不冷了。'])); yield* wait(2)
  }

  // ---------------- 捉迷藏 ----------------
  function* hideAndSeek() {
    const P = stages.park, kids = P.kids
    P.busy = true
    const spots = [...P.hides].sort(() => Math.random() - 0.5)
    try {
      kids.forEach(k => { k.play('cheer') }); kids[0].say('捉迷藏！Punch 当找的！')
      yield* wait(1.4)
      me.play('count'); me.shot = { pitch: 0.2, dist: 2.2 }
      let t = 0, n = 0
      while (t < 7) {
        const dt = yield; t += dt
        if (Math.floor(t) > n && n < 6) { n++; me.say(['一……', '二……', '三……', '四……', '五……不许偷看是吧', '我来啦！'][n - 1], 1.2) }
        kids.forEach((k, i) => { if (!k.go(spots[i].x, spots[i].z, 2.6, dt)) k.play('run', 2.4); else k.play('count') })
      }
      kids.forEach((k, i) => { k.x = spots[i].x; k.z = spots[i].z; k.play('count') })
      me.shot = null; me.steer = true
      const found = new Set()
      ui.toast('藏好了。走过去，绕到后面找找看（三个小伙伴）', 5)
      t = 0
      while (found.size < 3 && t < 120) {
        const dt = yield; t += dt
        kids.forEach((k, i) => {
          if (found.has(i)) { k.face(me.x, me.z, dt); return }
          if (dist(k, me) < 1.15) { found.add(i); k.play('cheer'); k.say(pick(['被找到啦！', '你耳朵好灵！', '哇！吓我一跳！'])); me.say(pick(['找到你了！', `${k.name}！出来！`])); ui.toast(`找到 ${k.name}，还差 ${3 - found.size} 个`) }
          else if (Math.random() < dt * 0.06) k.say(pick(['嘻嘻', '嘘……', '看不见我看不见我']), 1.4)
        })
      }
      if (found.size < 3) { me.say('出来吧，我认输。'); yield* wait(1) }
      // 换 Punch 躲
      const q = ui.ask('小伙伴：「换你躲，我们来找！」', ['好，我去躲', '不躲了'])
      while (q.value === null) yield
      if (q.value === 1) { me.steer = false; me.say('不要，我累了。'); me.play('refuse'); kids[0].say('好吧，那下次！'); yield* wait(2); return }
      const seeker = kids[0]
      ui.toast('快躲！找一个东西挡在你和它中间，别动（还有 10 秒）', 5)
      t = 0
      while (t < 10) {
        const dt = yield; t += dt
        kids.forEach((k, i) => { const a = i * 2.1; if (!k.go(P.home.x + Math.sin(a) * 0.5, P.home.z + Math.cos(a) * 0.5, 2, dt)) k.play('run', 2); else k.play('count') })
      }
      seeker.say('我们来找啦！')
      const look = [...P.hides].sort((a, b) => dist(b, me) - dist(a, me)).slice(0, 4)
      let i = 0, got = false
      t = 0
      // 中间有墙、有树挡着，它就看不见
      const sees = k => { const d = dist(k, me); if (d > 3.2) return false; for (let s = 0.2; s < d - 0.2; s += 0.15) if (world.blocked(k.x + (me.x - k.x) * s / d, k.z + (me.z - k.z) * s / d)) return d < 0.8; return true }
      while (i < look.length && !got && t < 45) {
        const dt = yield; t += dt
        kids.forEach((k, j) => { const g = look[Math.min(look.length - 1, i + j)]; if (!k.go(g.x, g.z, 1.5, dt)) k.play('run', 1.7); else { k.play('look_up'); if (j === 0) { i++; k.say(pick(['不在这儿……', '奇怪，哪儿去了？', 'Punch——？'])) } } if (sees(k)) { got = true; k.say('找到 Punch 啦！！'); k.play('cheer') } })
      }
      me.steer = false
      if (got) { me.play('cheer'); me.say('哈哈哈，再来！') } else { for (const k of kids) k.play('wave'); seeker.say('我们认输！Punch 最会藏！'); me.play('cheer'); me.say('我在这儿呢！'); ui.toast('Punch 赢了') }
      yield* wait(2.6)
    } finally { me.steer = false; P.busy = false; for (const k of kids) k.play('sit') }
  }

  // ---------------- 看人做饭、尝一口 ----------------
  function* watchCook(st) {
    yield* me.walkTo(st.seat.x, st.seat.z, { sec: 4 })
    me.turn = st.seat.turn
    me.shot = { yaw: st.turn + 0.62, pitch: 0.3, dist: 3.1, lift: 0.25 }
    me.play('look_up'); st.chef.say('Punch 来看做饭啦？')
    yield* wait(2.2)
    st.chef.play('stir', 1.8); st.chef.say(st.cook, 3); bits.burst(st.center.x, me.y + 1.1, st.center.z, { n: 16, color: 0xffc060, speed: 0.5, up: 1.4, floor: me.y })
    yield* wait(2.6)
    me.say(pick(['好香……', '我能看一整天。', '口水要掉下来了。'])); yield* wait(1.6)
    const q = ui.ask(`${st.name}好了。大厨：「${st.serve}」`, ['尝一口', '先给奥兰尝', '不要，我还不饿'])
    while (q.value === null) yield
    st.chef.play('wave')
    if (q.value === 2) { me.play('refuse'); me.say('不要，我自己说饿了才饿。'); st.chef.say('好，给你留着，一直热着。'); yield* wait(2.4); st.chef.play('stir'); return }
    const food = mesh(st.make())
    me.give(food)
    if (q.value === 1) { me.play('feed'); me.say('奥兰，啊——'); yield* wait(2); me.say(me.night > 0.5 ? '奥兰说好吃！' : '奥兰说它吃饱了，剩下归我。'); yield* wait(1.2) }
    me.play('eat'); st.chef.play('stir')
    let t = 0
    while (t < 5) { const dt = yield; t += dt; food.scale.setScalar((1 - 0.8 * t / 5) / 0.52) }
    me.give(null); me.play('cheer'); me.say(pick(st.taste)); yield* wait(1.9)
    st.chef.say(pick(['慢点，锅里还有。', '明天还来啊。', '看你吃，比我自己吃还香。']))
    yield* wait(1.2)
  }

  // ---------------- 偷野果，酸得满地逃窜 ----------------
  function* steal(tree) {
    const k = SOUR[tree.kind]
    const a = Math.atan2(me.x - tree.x, me.z - tree.z)
    yield* me.walkTo(tree.x + Math.sin(a) * 0.42, tree.z + Math.cos(a) * 0.42, { sec: 4 })
    me.turn = a + Math.PI + 2.6; me.play('look_up'); me.say('（左看看，右看看）', 1.6); yield* wait(1.2)
    me.turn = a + Math.PI; me.play('feed', 1.4); me.say('嘘……'); yield* wait(1.3)
    const f = fruit(k.color, 0.05); me.give(f)
    me.turn = a; me.play('eat'); me.shot = { yaw: a + 0.35, pitch: 0.15, dist: 1.9 }
    me.say(`${k.name}，归我了。`); yield* wait(2.2)
    me.give(null); me.play('stand'); me.say('……', 1); yield* wait(0.9)
    me.play('sour', 1.2); me.say(k.line, 2.6)
    bits.burst(me.x, me.y + 0.45, me.z, { n: 26, color: 0xbfe6ff, speed: 1.6, up: 1.6, floor: me.y })
    const near = troop.nearest(me.x, me.z, 9, ['kid', 'dad', 'mum'])
    if (near) setTimeout(() => near.say(pick(['又是 Punch！哈哈哈！', '哎呀，说了酸的嘛。', '快去喝水！'])), 900)
    yield* wait(1.7)
    // 满地逃窜
    me.shot = { pitch: 0.42, dist: 5 }
    let t = 0, dir = me.turn, next = 0
    const yells = ['水！水！水！', '啊啊啊啊啊', '舌头没有了！', '救——命——']
    while (t < 7) {
      const dt = yield; t += dt; next -= dt
      if (next <= 0) { next = 0.45 + Math.random() * 0.5; dir += (Math.random() - 0.5) * 3.4; if (Math.random() < 0.45) me.say(pick(yells), 1.2) }
      let nx = me.x + Math.sin(dir) * 3.9 * dt, nz = me.z + Math.cos(dir) * 3.9 * dt
      if (world.blocked(nx, nz) || !world.inside(nx, nz) || Math.hypot(nx - orchard.x, nz - orchard.z) > orchard.size - 0.8) { dir = Math.atan2(orchard.x - me.x, orchard.z - me.z) + (Math.random() - 0.5) * 2.4; next = 0.4; nx = me.x; nz = me.z }
      me.x = nx; me.z = nz; me.turn += turnGap(dir - me.turn) * Math.min(1, dt * 14); me.play('run', 3)
      if (Math.random() < dt * 12) bits.burst(me.x, me.y + 0.45, me.z, { n: 2, color: 0xbfe6ff, speed: 0.8, up: 1, floor: me.y })
    }
    me.play('tantrum', 1.2); me.say('酸死我了……'); yield* wait(2.4)
    me.play('sit'); me.say(pick(['……还想再吃一颗。', '其实也没有那么酸。', '奥兰，你别学我。'])); yield* wait(2.4)
  }
  function* pickSweet(tree) {
    const a = Math.atan2(me.x - tree.x, me.z - tree.z)
    yield* me.walkTo(tree.x + Math.sin(a) * 0.42, tree.z + Math.cos(a) * 0.42, { sec: 3 })
    me.turn = a + Math.PI; me.play('feed', 1.3); yield* wait(1.2)
    me.give(fruit({ peach: 0xf49a90, pomegranate: 0xd83a3a, fig: 0x7a4a7a }[tree.kind], 0.055)); me.turn = a; me.play('eat'); yield* wait(3.4)
    me.say(pick(['甜的！', '汁水流到胳膊肘了。', '这棵树认识我。'])); yield* wait(0.8)
  }

  // ---------------- 上学 ----------------
  function* goSchool() {
    const C = stages.school
    C.busy = true
    try {
      yield* me.walkTo(C.gate.x, C.gate.z, { sec: 6 })
      me.say('奥兰，上学了。'); C.teacher.play('wave'); C.teacher.say('Punch 来啦，奥兰也来啦。', 3); yield* wait(2)
      yield* me.walkTo(C.seat.x, C.seat.z, { sec: 5 })
      me.turn = C.seat.turn; me.play('sit')
      me.oranSpot = { x: C.oran.x, z: C.oran.z, turn: C.oran.turn, y: C.y + 0.02 }
      me.shot = { yaw: C.shot + Math.PI + 0.55, pitch: 0.34, dist: 3.6, lift: 0.1 }
      C.pupils[0].say('Punch，我们给你留了前排！'); yield* wait(2.4)
      C.teacher.play('sit'); C.teacher.play('stand'); C.teacher.say('点名：Punch。', 2); yield* wait(1.8)
      me.play('wave'); me.say('到！'); yield* wait(1.4)
      C.teacher.say('奥兰。', 2); yield* wait(1.6)
      me.play('wave'); me.say('奥兰也到！它不爱说话。', 3); yield* wait(2.4); me.play('sit')
      const ask = [
        ['老师：「一根香蕉，加一根香蕉，是几根？」', ['两根！', '吃掉了，零根', '我不想回答'], ['对！Punch 数得真清楚。', '……也对。吃掉了，就是甜的。', '好，不想说就不说。想说的时候老师都在。'], ['两根！一根给奥兰！', '零根！因为我吃掉了！', '不想说。']],
        ['老师：「月亮为什么跟着我们走？」', ['它怕我们黑', '它也想来岛上玩', '我要去问月亮'], ['说得真好，月亮听见了。', '那今晚给它留个座位。', '去吧，问完回来告诉我们。'], ['它怕我们走夜路怕黑。', '它也想来我家玩！', '我今晚自己去问它。']],
        ['老师：「长大以后，想做什么？」', ['想做大王', '想一直做 Punch', '想和奥兰在一起'], ['这座岛上，你已经是了。', '那是最好的一个。', '会的，一直在一起。'], ['大王！管所有的香蕉！', '我就做 Punch。', '和奥兰在一起就行。']],
      ]
      for (const [text, opts, replies, mine] of ask.sort(() => Math.random() - 0.5).slice(0, 2)) {
        const q = ui.ask(text, [...opts, '溜出去玩'])
        C.pupils[1].play('cheer')
        while (q.value === null) yield
        C.pupils[1].play('sit')
        if (q.value === 3) {
          me.say('（嘘，奥兰，走）'); me.oranSpot = null
          yield* me.walkTo(C.gate.x, C.gate.z, { sec: 5, run: true })
          C.teacher.play('wave'); C.teacher.say('玩够了再回来，门一直开着。', 4); me.play('cheer'); me.say('自由啦！'); yield* wait(2); return
        }
        me.play(q.value === 2 && opts[2].startsWith('我不') ? 'refuse' : 'wave'); me.say(mine[q.value], 3); yield* wait(2.4)
        me.play('sit'); C.teacher.play('cheer'); C.teacher.say(replies[q.value], 3.4); yield* wait(3); C.teacher.play('stand')
      }
      C.teacher.say('下课！'); for (const p of C.pupils) p.play('cheer')
      me.play('cheer'); me.say('放学啦！奥兰今天得了一朵小红花。', 3.5); yield* wait(3)
    } finally { C.busy = false; me.oranSpot = null; C.teacher.play('stand'); for (const p of C.pupils) p.play('sit') }
  }

  // ---------------- 水帘洞：甜果和百果酿 ----------------
  function* toFeast() {
    const F = stages.feast
    // 从石台边绕到自己的草垫，不从桌上踩过去
    if (dist(me, F.seat) > 0.2) { const a0 = Math.atan2(me.x - F.center.x, me.z - F.center.z), a1 = Math.atan2(F.seat.x - F.center.x, F.seat.z - F.center.z), g = turnGap(a1 - a0); for (let k = 1; k <= 3; k++) { const a = a0 + g * k / 4; yield* me.walkTo(F.center.x + Math.sin(a) * 1.75, F.center.z + Math.cos(a) * 1.75, { sec: 2.5, stop: 0.2 }) } yield* me.walkTo(F.seat.x, F.seat.z, { sec: 3 }) }
    me.turn = F.seat.turn
    me.shot = { yaw: F.face - 0.45, pitch: 0.24, dist: 4.4, lift: 0.2 }
  }
  function* feastFruit() {
    const F = stages.feast
    yield* toFeast()
    me.play('sit'); F.mum.say('坐这儿，最甜的都给你留着。'); yield* wait(2)
    const list = [['桃子', 0xf49a90, 0.055], ['荔枝', 0xd8404a, 0.038], ['葡萄', 0x7a4a9a, 0.03], ['金橘', 0xf2a83a, 0.042]].sort(() => Math.random() - 0.5)
    for (const [name, color, r] of list.slice(0, 2)) { me.give(fruit(color, r)); me.play('eat'); me.say(pick([`${name}！甜！`, `这个${name}会流蜜。`, `再来一颗${name}。`])); yield* wait(3); me.give(null) }
    // 小伙伴把最红的塞给 Punch，Punch 转手塞进爷爷嘴里
    F.kid.play('wave'); F.kid.say('Punch，这颗最红，给你！'); yield* wait(1.8)
    const q = ui.ask('手里有一颗最红的果子。', ['塞进爷爷嘴里', '自己吃', '给奥兰'])
    me.give(fruit()); me.play('sit')
    while (q.value === null) yield
    if (q.value === 0) {
      F.busy = true
      try {
        const e = F.elder, a0 = Math.atan2(F.seat.x - F.center.x, F.seat.z - F.center.z), a1 = Math.atan2(e.x - F.center.x, e.z - F.center.z), g = turnGap(a1 - a0)
        for (let k = 1; k <= 3; k++) { const a = a0 + g * k / 3.6; yield* me.walkTo(F.center.x + Math.sin(a) * 1.85, F.center.z + Math.cos(a) * 1.85, { sec: 2.5, stop: 0.15 }) }
        yield* me.walkTo(e.x + Math.sin(e.turn - 0.7) * 0.46, e.z + Math.cos(e.turn - 0.7) * 0.46, { sec: 2 })
        me.face(e.x, e.z); e.play('look_up'); me.play('feed'); me.say('爷爷，张嘴，啊——'); me.shot = { yaw: F.face + 0.2, pitch: 0.2, dist: 2.6 }; yield* wait(2)
        me.give(null); e.play('eat'); yield* wait(1.4); e.say('Punch 给的，最甜。', 3); me.play('cheer'); yield* wait(1.6); e.play('groom'); me.say('♥', 2); yield* wait(2); e.play('sit')
      } finally { F.busy = false }
    } else if (q.value === 1) { me.play('eat'); me.say('我的！'); yield* wait(2.6); F.elder.say('对，自己吃，吃得饱饱的。'); yield* wait(1.4) }
    else { me.play('hold'); me.say('奥兰，红的给你。'); yield* wait(2.6) }
  }
  function* drink() {
    const F = stages.feast
    if (S.season !== 'autumn') {
      const q = ui.ask('爷爷：「百果酿要等秋风来了才最香。」', ['让秋风来吧', '现在就想喝', '不喝了'])
      while (q.value === null) yield
      if (q.value === 2) { me.play('refuse'); me.say('不喝，我改主意了。'); yield* wait(1.8); return }
      if (q.value === 0) { setSeason('autumn'); ui.toast('秋风来了，满山的叶子都红了', 4) }
    }
    yield* toFeast()
    F.dad.say(pick(['来，百果酿，满上！', '小口喝，后劲大。'])); me.play('sit'); yield* wait(1.4)
    me.give(cup())
    const lines = [['甜甜的……有桃子味！', '风里也是这个味道。'], ['肚子里有个小太阳。', '咦，瀑布怎么有两条？'], ['我、我没醉……嗝。', '爷爷，你别晃呀。']]
    for (let n = 0; n < 3; n++) {
      me.play('drink', 0.75); F.dad.play('drink', 0.75); yield* wait(2.7)
      me.drunk++; me.say(lines[n][0], 2.6); me.play('sit'); yield* wait(2.4); me.say(lines[n][1], 2.6); yield* wait(1.7)
      if (n === 2) break
      const q = ui.ask(n ? '有点晕乎乎的了。' : '喝完第一杯。', ['再来一杯', '够了'])
      while (q.value === null) yield
      if (q.value === 1) { me.give(null); me.say('够了，我知道自己。'); F.elder.say('懂分寸，好孩子。'); me.dizzy = n ? 6 : 0; yield* wait(1.8); return }
    }
    me.give(null)
    // 站起来晃两步，扑通一声，四仰八叉
    me.play('stand'); me.say('我要飞……'); let t = 0
    const a = Math.atan2(me.x - F.center.x, me.z - F.center.z)
    const bx = F.center.x + Math.sin(a) * 2.15, bz = F.center.z + Math.cos(a) * 2.15, x0 = me.x, z0 = me.z
    while (t < 2.4) { const dt = yield; t += dt; const k = t / 2.4; me.play('walk', 1.1); me.x = x0 + (bx - x0) * k + Math.cos(a) * 0.18 * Math.sin(t * 5); me.z = z0 + (bz - z0) * k - Math.sin(a) * 0.18 * Math.sin(t * 5); me.roll = 0.28 * Math.sin(t * 5); me.turn = a + 0.6 * Math.sin(t * 3) }
    me.roll = 0; me.turn = a + Math.PI; me.play('sprawl', 0.6); bits.burst(me.x, me.y + 0.05, me.z, { kind: 'dust', n: 7, color: 0xd8c8a8, speed: 0.7, up: 0.5, floor: me.y })
    me.say('扑通'); F.kid.say('Punch 睡着啦！'); F.kid.play('cheer')
    me.shot = { yaw: F.face - 0.2, pitch: 0.72, dist: 2.2 }
    yield* wait(2.5); F.kid.play('eat'); F.mum.say('嘘，让他睡。', 3)
    // 盖一片芭蕉叶
    const K = new Kit(); K.put(G.ball, 0x6aae4a, 0, 0, 0, 0.1, 0.018, 0.15); K.put(G.box, 0x9ad06a, 0, 0.016, 0, 0.008, 0.008, 0.28)
    const leaf = mesh(K); scene.add(leaf)
    try {
      t = 0
      const f = { x: Math.sin(me.turn), z: Math.cos(me.turn) }
      while (t < 600) {
        const dt = yield; t += dt
        const drop = Math.max(0, 1 - t / 1.6)
        leaf.position.set(me.x + f.x * 0.06 + 0.2 * Math.sin(t * 3) * drop, me.y + 0.17 + drop * 1.2 + 0.008 * Math.sin(t * 1.6), me.z + f.z * 0.06); leaf.rotation.set(0, me.turn, 0.35 * Math.sin(t * 3) * drop)
        if (Math.floor(t / 4) !== Math.floor((t - dt) / 4)) me.say(pick(['呼……噜……', 'Zzz', '奥兰……还有一个……', '呼……桃子别跑……']), 3)
        if (t > 22) { const q = ui.ask('太阳挪了一小块。', ['起来', '再睡会儿']); while (q.value === null) { const d2 = yield; leaf.position.y = me.y + 0.17 + 0.008 * Math.sin((t += d2) * 1.6) } if (q.value === 0) break; t = 2 }
      }
    } finally { leaf.removeFromParent(); me.drunk = 0 }
    me.play('sit'); me.say('我刚才梦见妈妈了。', 3); F.mum.say('那就再抱一下。', 3); me.dizzy = 5; yield* wait(2.6)
  }

  // ---------------- 冬天围炉听丰年 ----------------
  function* hearth() {
    const H = stages.hearth
    H.busy = true
    try {
      yield* me.walkTo(H.seat.x, H.seat.z, { sec: 5 })
      me.turn = H.seat.turn; me.play('sit'); me.shot = { yaw: H.seat.turn + Math.PI - 0.5, pitch: 0.24, dist: 3.6, lift: 0.1 }
      H.elder.say('来，坐近点，手伸过来烤烤。', 3); yield* wait(3)
      const tale = ['夏天那会儿，稻花香得呀，整片田都是。', '晚上躺在田埂上，蛙叫了一整夜。', '呱——呱——一只起头，一百只跟着。', '它们是在数，今年能收多少稻子。', '现在蛙睡在泥里，麦子睡在雪里。', '雪盖三层被，明年枕着馒头睡。']
      for (const [i, line] of tale.entries()) {
        H.elder.play(i % 2 ? 'sit' : 'wave', 0.6); H.elder.say(line, 3.4)
        if (i === 1 || i === 2) { if (me.onFrogs) me.onFrogs(); stages.frogGlow = 6 }
        yield* wait(3.5)
        if (i === 2) { me.play('cheer'); me.say('呱！呱呱！'); H.kid.say('呱——！'); yield* wait(1.8); me.play('sit') }
      }
      me.give(fruit(0xc8764a, 0.055)); me.play('eat'); H.granny.say('红薯好了，掰开，里面是金的。', 3); yield* wait(4.2); me.give(null)
      me.play('hold'); me.say('奥兰，明年夏天我们来听蛙叫。', 4); yield* wait(3.5)
    } finally { H.busy = false; H.elder.play('sit') }
  }

  // ---------------- 抱抱、喂果子、打闹 ----------------
  function* lapTime(big) {
    const F = big.fam
    troop.borrow(F, big)
    try {
      big.say(pick(['来，到怀里来。', '抱抱我们 Punch。'])); big.play('sit')
      const f = 0.17 * (big.role === 'dad' ? 1.7 : 1.5) * 0.52 + 0.03
      big.face(me.x, me.z, 1, 9)
      yield* me.walkTo(big.x + Math.sin(big.turn) * 0.4, big.z + Math.cos(big.turn) * 0.4, { sec: 3 })
      me.ride = true; big.play('hold'); big.tail(true)
      me.x = big.x + Math.sin(big.turn) * f; me.z = big.z + Math.cos(big.turn) * f; me.y = big.y + 0.07; me.turn = big.turn + 0.3
      me.play('sit'); me.shot = { yaw: big.turn + 0.45, pitch: 0.2, dist: 2.1 }
      const talk = [[big, '尾巴卷好了，摔不着。'], [me, '好暖和。'], [big, '累了就睡，我在呢。'], [me, '……再抱一会儿。'], [big, '想抱多久抱多久。'], [me, '♥']]
      for (const [who, line] of talk) { who.say(line, 3); yield* wait(3.2) }
      me.play('sleep')
      yield* wait(600)
    } finally { big.tail(false); me.ride = false; me.x = big.x + Math.sin(big.turn) * 0.46; me.z = big.z + Math.cos(big.turn) * 0.46; troop.giveBack(F) }
  }
  function* feedElder(big) {
    const F = big.fam
    troop.borrow(F, big)
    try {
      me.give(fruit()); me.say('我挑了一颗最红的。'); big.play('sit')
      const a = Math.atan2(me.x - big.x, me.z - big.z); big.turn = a
      yield* me.walkTo(big.x + Math.sin(a) * 0.44, big.z + Math.cos(a) * 0.44, { sec: 3 })
      me.turn = a + Math.PI; big.play('look_up'); me.play('feed'); me.say('张嘴，啊——'); me.shot = { yaw: a + 1.35, pitch: 0.12, dist: 2 }; yield* wait(2.2)
      me.give(null); big.play('eat'); yield* wait(1.6); big.say(pick(['甜！Punch 给的就是甜。', '这颗该你自己吃呀。', '我们 Punch 长大了。']), 3); me.play('cheer'); yield* wait(2.6)
      big.play('groom'); me.play('sit'); me.say('♥', 2); yield* wait(2.6)
    } finally { troop.giveBack(F) }
  }
  function* playFight(k, done) {
    me.say(pick(['来打一架！', '看我的！', '接招！'])); k.say(pick(['来呀！', '我让你一只手！', '哼，这次我要赢！']))
    k.guided = true
    let t = 0
    const a = Math.atan2(k.x - me.x, k.z - me.z)
    me.shot = { yaw: a + 1.5, pitch: 0.18, dist: 2.5 }
    const cx = (me.x + k.x) / 2, cz = (me.z + k.z) / 2
    while (t < 6.5) {
      const dt = yield; t += dt
      const an = a + 0.9 * Math.sin(t * 1.3), r = 0.18 + 0.035 * Math.sin(t * 8), push = 0.14 * Math.sin(t * 2.1)
      const mx = cx + Math.sin(a) * push, mz = cz + Math.cos(a) * push, q = Math.min(1, dt * 8)
      me.x += (mx - Math.sin(an) * r - me.x) * q; me.z += (mz - Math.cos(an) * r - me.z) * q; k.x += (mx + Math.sin(an) * r - k.x) * q; k.z += (mz + Math.cos(an) * r - k.z) * q
      const ease = t < 0.15 ? Math.min(1, dt * 14) : 1; me.turn += turnGap(an - me.turn) * ease; k.turn += turnGap(an + Math.PI - k.turn) * ease; k.y = world.ground(k.x, k.z, k.y + 0.3)
      me.play('wrestle', 1.5); k.play('wrestle', 1.35)
      if (Math.random() < dt * 4) bits.burst(cx, me.y + 0.04, cz, { kind: 'dust', n: 2, color: me.snow ? 0xffffff : 0xc8b890, speed: 0.6, up: 0.5, floor: me.y })
      if (Math.random() < dt * 0.5) (Math.random() < 0.5 ? me : k).say(pick(['嘿！', '哈！', '呀——', '不许挠痒痒！', '哎哟！']), 1)
    }
    k.play('sprawl'); k.say(pick(['我输啦！Punch 力气好大！', '哈哈哈哈投降！'])); me.play('cheer'); me.say('赢啦！'); yield* wait(2.2)
    me.play('feed'); me.say('拉你起来。'); yield* wait(1.2); k.play('cheer'); k.say(pick(['明天再打！', '你最厉害，我第二。', '我们是最好的朋友。'])); yield* wait(2)
    done()
  }
  const friendNear = reach => {
    const t = troop.nearest(me.x, me.z, reach, ['kid'])
    if (t) return { k: t, take: () => troop.borrow(t.fam, t), done: () => { t.guided = false; troop.giveBack(t.fam) } }
    if (!stages.park.busy && !stages.park.night) { const p = stages.park.kids.filter(k => dist(k, me) < reach).sort((a, b) => dist(a, me) - dist(b, me))[0]; if (p) return { k: p, take: () => { stages.park.busy = true }, done: () => { stages.park.busy = false } } }
    return null
  }
  me.onPlayFight = () => {
    if (me.lock) return
    if (me.swim) { me.say('上岸再打！'); return }
    const f = friendNear(4)
    me.start('打闹', (function* () {
      if (!f) { me.say(pick(['谁来和我打一架？', '哼，哈，看拳！'])); me.play('wrestle', 1.6); yield* wait(2.2); return }
      f.take()
      let t = 0
      try { while (t < 3 && !f.k.go(me.x + Math.sin(me.turn) * 0.5, me.z + Math.cos(me.turn) * 0.5, 2.2, yield)) { t += 0.016; f.k.play('run', 2) } yield* playFight(f.k, () => {}) } finally { f.done() }
    })())
  }
  // ---------------- 路过的猴子，抱一抱、一起玩（第九轮） ----------------
  const NAME = { kid: '小猴子', mum: '猴妈妈', dad: '猴爸爸', baby: '猴宝宝' }
  /** 离得最近、现在有空的一只：会动的大模型猴子，或者草地上、石头上的小猴子。 */
  function someone(reach) {
    let best = null, bd = reach
    for (const s of smalls) { const d = dist(s, me); if (d < bd && !s.held && Math.abs(s.y - me.y) < 0.7) { bd = d; best = { s, name: s.name || SPECIES[s.species].name, small: true } } }
    for (const A of cast.actors) {
      const d = dist(A, me); if (d >= bd || !A.shown || !A.ready || A.lap || A.guided || A.busy || Math.abs(A.y - me.y) > 0.6 || !A.kind.startsWith('macaque')) continue
      const pal = herd.pals.includes(A), walker = herd.walkers.find(w => w.big === A || w.kid === A)
      if (!pal && !walker && (!A.fam || A.fam.night || A.fam.busy)) continue
      bd = d; best = { A, name: pal ? A.name : NAME[A.role] || (A.kind === 'macaque-kid' ? '小猴子' : A.kind === 'macaque-mum' ? '猴妈妈' : '猴爸爸') }
    }
    return best
  }
  /** 把它请过来。小猴子交给 held 摆位置，大模型的标成 busy，别的剧本就先不动它。 */
  function hold(o) {
    if (o.small) {
      const s = o.s, h = { x: s.x, y: s.y, z: s.z, turn: s.a ?? s.turn ?? 0, tip: 0, roll: 0 }, was = { ...h }
      if (s.mate) { s.mate.mate = null; s.mate.mode = 'sit'; s.mate.t = 2; s.mate = null }
      s.held = h
      return { at: h, big: false, size: s.s ?? 0.9, play: () => {}, say: (text, sec) => bubbles.say(Object.assign(h, { tall: () => 0.5 }), text, sec),
        done: () => { if (s.p) { s.x = h.x; s.z = h.z; s.a = h.turn; s.mode = 'glad'; s.t = 2.4; s.held = null } else { Object.assign(h, was); s.held = null } } }
    }
    const A = o.A, F = A.fam
    if (F) troop.borrow(F, A); else { A.busy = true; const w = herd.walkers.find(w => w.big === A || w.kid === A); if (w) for (const k of [w.big, w.kid]) { k.busy = true; if (k !== A) k.play('cheer') } }
    A.guided = true
    return { at: A, big: A.kind !== 'macaque-kid', size: 1, play: (c, r) => A.play(c, r), say: (t, s) => A.say(t, s),
      done: () => { A.guided = false; if (F) troop.giveBack(F); else { const w = herd.walkers.find(w => w.big === A || w.kid === A); if (w) { w.rest = 2; w.hi = 30; w.big.busy = w.kid.busy = false } A.busy = false } } }
  }
  function* hugTime(o) {
    const k = hold(o), h = k.at
    try {
      let a = Math.atan2(h.x - me.x, h.z - me.z); const D = k.big ? 0.36 : 0.27
      me.say(pick(['来，抱一个。', '过来过来，抱抱。', '我可以抱抱你吗？'])); h.turn = a + Math.PI
      me.shot = { yaw: a + 1.35, pitch: 0.16, dist: 2.1 }
      // 第十一轮：不再先招手站 0.9 秒，按下就走过去；最后几步转过身面对面，4 到 6 帧转完，不一下子扭过去
      yield* me.walkTo(h.x - Math.sin(a) * D, h.z - Math.cos(a) * D, { sec: 3 }); a = Math.atan2(h.x - me.x, h.z - me.z)
      { let q = 0; while (q < 0.1) { const dt = yield; q += dt; const s = Math.min(1, dt * 16); me.turn += turnGap(a - me.turn) * s; if (h.turn !== undefined) h.turn += turnGap(a + Math.PI - h.turn) * s } }
      k.say(pick(['抱！', '你身上香香的。', '好呀！', '嘿嘿，抱紧一点。']), 2.4)
      if (k.big) k.play('hold')
      let t = 0
      while (t < 4.6) {
        const dt = yield; t += dt
        // 贴在一起，轻轻左右晃
        const s = Math.min(1, t * 2), w = 0.07 * Math.sin(t * 2.2) * s
        me.play('stand_hug'); me.roll = w; me.pitch = 0.1 * s
        const ease = Math.min(1, dt * 14); me.turn += turnGap(a - me.turn) * ease
        if (k.big) { h.turn += turnGap(a + Math.PI - h.turn) * ease } else if (o.small) { h.roll = -w; h.tip = 0.16 * s; h.turn += turnGap(a + Math.PI - h.turn) * ease } else { h.play(h.kind ? 'cheer' : 'sit', 0.4) }
        if (t > 2 && t - dt <= 2) me.say('♥', 2)
      }
      k.say(pick(['下次还要抱。', 'Punch 最好了！', '你抱得好暖和。']), 2.6); k.play('cheer'); me.play('cheer')
      { let q = 0; while (q < 1.8) { const dt = yield; q += dt; const s = Math.min(1, dt * 10); me.roll -= me.roll * s; me.pitch -= me.pitch * s; if (o.small) { h.roll -= (h.roll || 0) * s; h.tip -= (h.tip || 0) * s } } }
    } finally { me.roll = me.pitch = 0; k.done() }
  }
  function* tagTime(o) {
    // 你追我赶：它在前面跑，Punch 在后面追，追上了挠两下，一起笑倒
    const k = hold(o), h = k.at
    try {
      me.say(pick(['来追！', '数三下，你先跑！'])); k.say(pick(['来追我呀！', '抓不到抓不到！'])); me.play('cheer'); k.play('cheer'); yield* wait(1)
      let t = 0, a = Math.atan2(h.x - me.x, h.z - me.z), ph = 0; const way = Math.random() < 0.5 ? 1 : -1
      me.shot = { pitch: 0.42, dist: 4.2 }
      while (t < 6.5) {
        const dt = yield; t += dt
        const gap = dist(h, me), v = gap > 1.5 ? 1.6 : 2.3
        a += way * dt * 0.75
        for (const turn of [0, 0.6, -0.6, 1.3, -1.3, 2.2]) { const b = a + turn, x = h.x + Math.sin(b) * v * dt, z = h.z + Math.cos(b) * v * dt; if (!world.blocked(x + Math.sin(b) * 0.2, z + Math.cos(b) * 0.2) && world.water(x, z) === null) { a = b; h.x = x; h.z = z; break } }
        ph += dt; h.turn = a; h.y = world.ground(h.x, h.z, h.y + 0.3) + (o.small ? 0.07 * Math.abs(Math.sin(ph * 9)) : 0); if (o.small) h.tip = 0.2; k.play('run', 1.7)
        const b = Math.atan2(h.x - me.x, h.z - me.z), want = t > 5 ? 2.9 : 2.1
        if (gap > 0.32) { const s = Math.min(gap - 0.3, want * dt), x = me.x + Math.sin(b) * s, z = me.z + Math.cos(b) * s; if (!world.blocked(x, z) || world.blocked(me.x, me.z)) { me.x = x; me.z = z } }
        me.face(h.x, h.z, dt, 9); me.play('run', 1.6)
        if (t > 5 && gap < 0.42) break
      }
      h.y = world.ground(h.x, h.z, h.y + 0.3); if (o.small) { h.tip = -0.5; h.turn = Math.atan2(me.x - h.x, me.z - h.z) }
      me.say('抓到你啦！'); me.play('wrestle', 1.2); k.play('wrestle', 1.2); k.say('哈哈哈哈别挠！', 2); yield* wait(1.8)
      me.play('cheer'); k.play('cheer'); k.say(pick(['再来一次！', '你跑得真快！', '明天换我追你。'])); yield* wait(2)
    } finally { if (o.small) h.tip = 0; k.done() }
  }

  // ---------------- 潜水、跳水（第九轮） ----------------
  function* plunge() {
    me.gear = me.gearWant = 'ring'; me.keepGear = true
    try {
      const a = Math.atan2(reef.center.x - me.x, reef.center.z - me.z); me.turn = a; me.say('一、二、三——'); me.play('cheer'); yield* wait(1.3)
      const x0 = me.x, z0 = me.z, y0 = me.y; me.ride = true; let t = 0
      while (t < 0.85) { const dt = yield; t += dt; const k = Math.min(1, t / 0.85); me.x = x0 + Math.sin(a) * 2.3 * k; me.z = z0 + Math.cos(a) * 2.3 * k; me.y = y0 + 0.9 * Math.sin(k * Math.PI) * (1 - k * 0.2) - 0.35 * k }
      bits.burst(me.x, reef.sea, me.z, { n: 46, color: 0xd8f4ff, up: 2.6, speed: 1.8, floor: reef.sea - 0.1 }); me.say('哗——啦！')
    } finally { me.ride = false; me.keepGear = false; me.swim = true }
  }
  function* dive() {
    // 换上潜水服，吸一口气，慢慢沉下去；水下还是自己游，空格浮上来
    me.gear = 'dive'; me.keepGear = true
    try {
      me.say('奥兰，头盔戴好了吗？'); me.play('hug'); me.shot = { pitch: 0.15, dist: 2.2 }; yield* wait(1.8)
      if (!me.swim) {
        const a = Math.atan2(reef.center.x - me.x, reef.center.z - me.z), x0 = me.x, z0 = me.z, y0 = me.y; me.turn = a; me.ride = true; let t = 0; me.play('cheer')
        while (t < 0.9) { const dt = yield; t += dt; const k = Math.min(1, t / 0.9); me.x = x0 + Math.sin(a) * 2.5 * k; me.z = z0 + Math.cos(a) * 2.5 * k; me.y = y0 + 0.8 * Math.sin(k * Math.PI) - 0.4 * k }
        me.ride = false; bits.burst(me.x, reef.sea, me.z, { n: 40, color: 0xd8f4ff, up: 2.2, speed: 1.6, floor: reef.sea - 0.1 })
      }
      me.swim = true; me.diving = true; me.surface = false; me.steer = true; me.shot = null; me.pace = 0.9
      const c = me.cam; if (c) { c.pitch = 0.06; c.dist = 2.7 }
      ui.toast('潜下去了。自己游着看，空格浮上来', 4)
      const talk = ['咕噜咕噜……好多鱼！', '那朵珊瑚像花。', '海龟爷爷，你好。', '奥兰，你看，光在水底跳舞。', '橙色的小鱼，是不是你的亲戚？', '这里好安静。']
      let t = 0, n = 0
      while (!me.surface && t < 240) {
        const dt = yield; t += dt
        if (gear.take()) reef.puff(me.x + Math.sin(me.turn) * 0.28, me.y + 0.45, me.z + Math.cos(me.turn) * 0.28)
        if (t > 3 + n * 11 && n < talk.length) me.say(talk[n++], 3)
        if (reef.deep(me.x, me.z) < 0.62) { if (t > 2) break }
      }
      me.say('噗哈——！'); me.diving = false; bits.burst(me.x, reef.sea, me.z, { n: 22, color: 0xd8f4ff, up: 1.6, floor: reef.sea - 0.1 }); if (c) c.pitch = 0.3
    } finally { me.diving = false; me.steer = false; me.pace = 1; me.keepGear = false; me.ride = false; if (me.gear === 'dive') me.gear = me.gearWant || 'vest' }
  }

  // 发脾气：想发多久发多久。发完了，最近的大猴子走过来坐在旁边，不说教
  me.onTemper = function* () {
    if (me.swim) { me.say(pick(['哼！', '我要把水都拍飞！'])); me.play('cheer', 2); for (let t = 0; t < 2.4;) { t += yield; if (Math.random() < 0.4) bits.burst(me.x, me.y + 0.3, me.z, { n: 5, color: 0xd8f0ff, speed: 1.2, up: 1.6 }) } return }
    me.say(pick(['我生气了！！', '就是不高兴！', '啊——！！！'])); me.play('stomp', 1.5); me.shot = { pitch: 0.2, dist: 2.5 }
    let t = 0, puff = 0
    while (t < 2.6) { const dt = yield; t += dt; if ((puff -= dt) < 0) { puff = 0.3; bits.burst(me.x, me.y + 0.03, me.z, { kind: 'dust', n: 3, color: me.snow ? 0xffffff : 0xd0c0a0, speed: 0.8, up: 0.5, floor: me.y }) } }
    me.say('不要不要不要！'); me.play('tantrum', 1.4); yield* wait(3.4)
    const big = troop.nearest(me.x, me.z, 12, ['mum', 'dad'])
    if (big) {
      const F = big.fam
      troop.borrow(F, big)
      try {
        big.say(pick(['怎么啦，我们 Punch？', '来了来了。'])); t = 0
        const a = Math.atan2(big.x - me.x, big.z - me.z), gx = me.x + Math.sin(a) * 0.5, gz = me.z + Math.cos(a) * 0.5
        while (t < 9) { const dt = yield; t += dt; if (big.go(gx, gz, 1.7, dt)) break; big.play('walk4', 2.4) }
        big.turn = a + Math.PI; big.play('sit'); big.say(pick(['生气也没关系。', '想喊就喊，我陪着。', '这座岛装得下你的脾气。']), 3.4); yield* wait(3.2)
        me.play('sit'); me.face(big.x, big.z); big.play('groom'); me.say('……哼。', 2); yield* wait(2.6); me.say('……好一点了。', 2.6); yield* wait(2.4)
      } finally { troop.giveBack(F) }
    } else { me.play('sit'); me.say('……发完了。舒服。', 3); yield* wait(2.4) }
  }

  // ---------------- 站在哪儿，能做什么 ----------------
  const peakStations = mountains.ropes.flatMap(R => [0, 1].map(i => ({ R, i, ...R.ends[i] })))
  const plays = more(act)          // 第八轮：四季的新玩法（seasonplay.js）
  function offers() {
    const L = []
    const at = (p, r) => Math.hypot(me.x - p.x, me.z - p.z) < r
    if (me.air || me.flying()) return L
    if (me.swim) {
      const D = reef.deep(me.x, me.z)
      if (D > 0.85) L.push(act('dive', '穿上潜水服潜下去', dive))
      L.push(me.gear === 'ring' ? { id: 'vest', label: '换上救生衣', run: () => { me.gear = me.gearWant = 'vest'; me.say('扣子扣好，奥兰也扣好。') } } : { id: 'ring', label: '套上小黄鸭泳圈', run: () => { me.gear = me.gearWant = 'ring'; me.say(pick(['嘎嘎嘎！', '小黄鸭，出发！'])) } })
      return L
    }
    if (at(reef.raft, 1.4)) L.push(act('dive', '穿上潜水服潜下去', dive), act('plunge', '套上泳圈跳下水', plunge))
    if (at(deck, 4.5)) L.push(act('mill', '坐大风车', rideMill))
    for (const s of peakStations) if (at(s, 2.2) && L.length < 2) L.push(act('rope' + s.name + s.R.ends[1 - s.i].name, `坐缆车去${s.R.ends[1 - s.i].name}`, () => rideRope(s.R, s.i)))
    for (const sl of mountains.slides) { const p = sl.top ||= sl.curve.getPointAt(0); if (at(p, 2)) L.push(act('slide', '滑长滑梯', () => slideDown(sl))) }
    L.push(...plays.offers(at))
    const C = stages.school
    if (at(C.center, 4) && !C.busy) L.push(S.hour > 7 && S.hour < 17.5 ? act('school', '带奥兰上学', goSchool) : act('school', '（放学了，白天再来）', function* () { me.say('学堂关门了，明天再来。'); yield* wait(1.4) }, { sure: true }))
    for (const st of stages.stalls) if (at(st.seat, 1.9) && L.length < 2) L.push(act('cook' + st.kind, `看大厨做${st.name}`, () => watchCook(st)))
    const F = stages.feast
    if (at(F.center, F.R + 1.4)) L.push(act('fruit', '和猴子们吃甜果', feastFruit), act('drink', '喝百果酿', drink))
    if (stages.hearth.shown && at(stages.hearth, 3.2)) L.push(act('hearth', '围炉听丰年', hearth))
    if (at(stages.park.home, 4.5) && !stages.park.busy && !stages.park.night) L.push(act('hide', '玩捉迷藏', hideAndSeek))
    for (const p of houses.swings) { const q = p.userData.foot ||= new T.Vector3().setFromMatrixPosition(p.matrixWorld); if (at(q, 1.3) && !L.some(a => a.id === 'swing')) L.push(act('swing', '荡秋千', () => swing(p))) }
    if (at(spring, 2.5)) L.push(act('soak', '泡温泉', soak))
    if (Math.hypot(me.x - orchard.x, me.z - orchard.z) < orchard.size + 1) { const t = wild.filter(t => at(t, 1.5)).sort((a, b) => dist(a, me) - dist(b, me))[0]; if (t) L.push(act('steal', `偷一颗${SOUR[t.kind].name}`, () => steal(t))) }
    const big = troop.nearest(me.x, me.z, 2, ['mum', 'dad'])
    if (big && !big.fam.night) L.push(act('lap', big.role === 'mum' ? '让猴妈妈抱抱' : '让猴爸爸抱抱', () => lapTime(big)), act('feed', '把最红的果子塞给长辈', () => feedElder(big)))
    { const o = someone(1.5); if (o) { const nm = o.name; if (!big) L.push({ id: 'hug', label: `抱抱${nm}`, run: () => me.start('抱抱', hugTime(o)) }); if (!big || big.fam.night) L.push({ id: 'tag', label: `和${nm}追着玩`, run: () => me.start('追着玩', tagTime(o)) }) } }
    if (friendNear(2.2)) L.push({ id: 'fight', label: '和小伙伴打闹', run: () => me.onPlayFight() })
    if (me.snow) L.push(act('ball', '团雪球打雪仗', snowball, { sure: true }), act('man', '堆个小雪人', snowman), act('rollsnow', '在雪里打滚', rollInSnow))
    if (L.length < 3 && (S.season === 'summer' || S.season === 'autumn')) { const t = peaches.find(t => at(t, 1.1)); if (t) L.push(act('peach', '摘个甜的吃', () => pickSweet(t))) }
    return L
  }

  // 「去哪儿玩」：叫一朵云飞过去
  const park = stages.park.home, feast = stages.feast, rope0 = (() => { const s = peakStations.filter(s => s.name !== '花果山').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; return s })()
  const faceTo = (p, q) => ({ ...p, turn: Math.atan2(q.x - p.x, q.z - p.z) })
  const n0 = windmill.group.rotation.y
  const trips = [
    ...plays.trips,
    ['学堂', { x: stages.school.gate.x, z: stages.school.gate.z, turn: stages.school.seat.turn }],
    ['美食天地', faceTo({ x: stages.stalls[1].seat.x + Math.sin(stages.stalls[1].turn) * 0.8, z: stages.stalls[1].seat.z + Math.cos(stages.stalls[1].turn) * 0.8 }, stages.stalls[1].center)],
    ['野果园', (() => { const t = wild.find(t => { const p = { x: t.x + 0.8, z: t.z }; return !world.blocked(p.x, p.z) }); return faceTo({ x: t.x + 0.8, z: t.z }, t) })()],
    ['水帘洞', faceTo({ x: feast.center.x + Math.sin(feast.face + 1.2) * 2.2, z: feast.center.z + Math.cos(feast.face + 1.2) * 2.2 }, feast.center)],
    ['大风车', { x: deck.x + Math.sin(n0) * 1.9, z: deck.z + Math.cos(n0) * 1.9, turn: n0 + Math.PI }],
    ['缆车站', { x: rope0.x, z: rope0.z, turn: rope0.R.ang + (rope0.i ? Math.PI : 0) }],
    ['捉迷藏', { x: park.x + 0.3, z: park.z + 1.6, turn: Math.PI }],
    ['抱抱雪坡', (() => { const p = spotIn('snow', 0.6, -3.2); return { x: p.x, z: p.z, turn: spotIn('snow', 0, 0, 0).turn } })()],
    ['花果山草坪', { x: HUAGUO.play.x, z: HUAGUO.play.z, turn: 0 }],
    ['温泉', (() => { const p = spotIn('snow', -3.3, -1.5); return faceTo(p, spring) })()],
    ['冬天的火塘', faceTo({ x: stages.hearth.x + 1.6, z: stages.hearth.z + 1.6 }, stages.hearth), 'winter'],
    ['神树', { x: 2.6, z: 2.8, turn: -2.4 }],
    ['潜水湾', { x: reef.raft.x, z: reef.raft.z, turn: reef.raft.turn }],
    ['造浪池', faceTo(spotIn('water', 0.35, 1.9), spotIn('water', 1.04, 5.9))],
  ]

  let look = 0
  function update(dt, season, night, hour) {
    plays.sync(season, night, hour)
    S.season = season; S.night = night; S.hour = hour
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i]
      b.t = Math.min(1, b.t + dt / b.dur)
      b.m.position.lerpVectors(b.from, b.to, b.t); b.m.position.y += 0.9 * Math.sin(b.t * Math.PI) * Math.min(1, b.dur)
      if (b.t >= 1) { bits.burst(b.to.x, b.to.y, b.to.z, { n: 16, speed: 1, up: 0.9, floor: b.to.y - 0.5 }); b.m.removeFromParent(); balls.splice(i, 1) }
    }
    me.byRope -= dt
    if (!me.on) return
    const top = MOUNTAINS.some(m => m.theme === 'snow' && Math.hypot(me.x - m.x, me.z - m.z) < m.r * 0.7 && mountainH(me.x, me.z) > m.h * 0.4)
    me.snow = season === 'winter' || Math.hypot(me.x - snow.x, me.z - snow.z) < snow.size - 0.3 || top
    look -= dt
    if (look <= 0 && !me.act) { look = 0.2; ui.setActions(offers()) }
  }
  return { update, offers, trips, peakStations }
}
