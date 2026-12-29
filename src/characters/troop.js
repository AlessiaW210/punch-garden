// Punch 的同类：几家日本猕猴（第五轮；第七轮重写成「一家人」）。
// 烟火气的核心是情感的连接，所以每一家都有自己的小戏，一幕一幕地演：
//   抱：小宝宝跑到妈妈或爸爸怀里坐下，大猴子两只手搂着，长尾巴绕过来把它卷住，怕它摔着；
//   喂：小猴子挑一颗最红的果子，踮着脚塞进长辈嘴里；
//   闹：两只小猴子绕着圈追，追上了推推搡搡，一个四脚朝天，爬起来又抱在一起；
//   理毛、溜达、晒太阳；夜里大猴子搂着宝宝睡。
// 住处：抱抱雪坡的温泉、花果山的草坪、美食天地边上、野果园、朝阳村口、晚霞村口。
// 规矩：所有猴子对 Punch 都是好的。他走近了，它们会转过来招手、蹦起来喊他；他要抱就抱，他说不就不。
// 这个文件是自己新写的。
import * as T from 'three'
import { HUAGUO } from '../config/layout.js'
import { spotIn } from '../gameplay/world.js'

const RED = 0xe8202a
const pick = a => a[Math.floor(Math.random() * a.length)]
const ball = (color, r) => { const m = new T.Mesh(new T.IcosahedronGeometry(r, 2), new T.MeshLambertMaterial({ color })); m.castShadow = true; return m }
export const fruit = (color = RED, r = 0.045) => ball(color, r)

const FAMILIES = () => {
  const lawn = { x: HUAGUO.play.x - 2, z: HUAGUO.play.z }
  return [
    { id: 'spring', home: spotIn('snow', -4.9, -0.87), r: 0.7, bath: true, who: ['dad', 'mum', 'kid'] },
    { id: 'lawn', home: lawn, r: 2.6, who: ['dad', 'mum', 'baby', 'kid', 'kid'] },
    { id: 'food', home: spotIn('food', -8.3, 3.2), r: 1.3, who: ['mum', 'baby', 'kid'] },
    { id: 'orchard', home: spotIn('orchard', -5.2, 0.6), r: 1.8, who: ['dad', 'kid', 'kid'] },
    { id: 'east', home: spotIn('village-east', 0, -10.8), r: 2.2, who: ['mum', 'dad', 'baby', 'kid'] },
    { id: 'west', home: spotIn('village-west', 0.5, -10.6), r: 2.2, who: ['mum', 'baby', 'kid', 'kid'] },
    { id: 'snow', home: spotIn('snow', 1.2, -4.6), r: 1.8, who: ['dad', 'mum', 'baby', 'kid'] },
  ]
}

export function makeTroop(cast, world) {
  const families = FAMILIES()
  // 一家子坐的地方要干、要平、没有东西挡着：不合适就在附近挪一挪
  const fine = (x, z, r) => { let lo = 99, hi = -99; for (let k = 0; k < 9; k++) { const a = k * 0.785, q = k === 8 ? 0 : r, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; if (world.water(X, Z) !== null || world.blocked(X, Z)) return false; const y = world.ground(X, Z); lo = Math.min(lo, y); hi = Math.max(hi, y) } return hi - lo < 1.1 }
  for (const F of families) if (!F.bath) for (let k = 0; k < 700; k++) { const a = k * 2.399, r = 0.5 * Math.sqrt(k), x = F.home.x + Math.sin(a) * r, z = F.home.z + Math.cos(a) * r; if (fine(x, z, F.r)) { F.home = { ...F.home, x, z }; break } }
  const members = []
  for (const F of families) {
    F.members = F.who.map((w, k) => {
      const a = k / F.who.length * Math.PI * 2 + 0.6, r = F.bath ? 0.55 : F.r * 0.6
      const kind = w === 'baby' ? 'macaque-kid' : 'macaque-' + w
      const A = cast.hire(kind, { x: F.home.x + Math.sin(a) * r, z: F.home.z + Math.cos(a) * r, turn: a + Math.PI, scale: w === 'baby' ? 0.6 : 1 }); A.roams = !F.bath; A.deep = !!F.bath
      Object.assign(A, { role: w, fam: F, greeted: 0, wait: 0, lap: null })
      members.push(A)
      return A
    })
    F.bigs = F.members.filter(m => m.role === 'dad' || m.role === 'mum')
    F.smalls = F.members.filter(m => m.role === 'kid')
    F.babies = F.members.filter(m => m.role === 'baby')
    F.play = null; F.rest = 2 + Math.random() * 4; F.busy = false
  }

  function* wait(s) { let t = 0; while (t < s) t += yield }
  /** 把小的放进大的怀里：坐在腿上，脸朝外，尾巴卷住。 */
  function lap(big, small) {
    const s = big.kind === 'macaque-dad' ? 1.7 : 1.5
    const f = 0.17 * s * 0.52 + 0.02
    small.x = big.x + Math.sin(big.turn) * f; small.z = big.z + Math.cos(big.turn) * f
    small.turn = big.turn + 0.35
    small.y = big.y + 0.05 * s; small.lap = big
  }
  function* cuddle(F, big, small) {
    while (!small.go(big.x + Math.sin(big.turn) * 0.34, big.z + Math.cos(big.turn) * 0.34, 0.75, yield)) small.play(small.role === 'baby' ? 'run' : 'run', 1.6)
    if (Math.random() < 0.6) small.say(pick(['抱！', '妈妈抱抱', '要抱抱', '困了……']))
    big.play('hold'); small.play(pick(['sit', 'look_up']))
    big.tail(true)
    yield* wait(1.4)
    if (Math.random() < 0.5) big.say(pick(['尾巴卷好，摔不着。', '坐稳咯。', '乖。', '哦——哦——']))
    try {
      let t = 0
      const long = 14 + Math.random() * 12
      while (t < long) { t += yield; lap(big, small) }
    } finally { small.lap = null; big.tail(false) }
    small.x = big.x + Math.sin(big.turn) * 0.45; small.z = big.z + Math.cos(big.turn) * 0.45
    big.play('sit'); small.play('cheer')
    yield* wait(1.2)
  }
  function* feed(F, small, big) {
    const red = fruit()
    small.give(red)
    try {
      small.say(pick(['这颗最红！', '最红的给你！', '啊——张嘴']))
      const at = () => [big.x + Math.sin(big.turn) * 0.42, big.z + Math.cos(big.turn) * 0.42]
      while (!small.go(...at(), 0.6, yield)) small.play('run', 1.4)
      big.play('look_up'); small.play('feed')
      let t = 0
      while (t < 1.8) { const dt = yield; t += dt; small.face(big.x, big.z, dt, 9) }
    } finally { small.give(null) }
    big.play('eat')
    yield* wait(1.2)
    big.say(pick(['甜！', '哎哟，真甜。', '自己留着吃嘛……甜。', '好孩子。']))
    yield* wait(2.2)
    big.play('groom'); small.play('sit')
    yield* wait(3)
    small.say('♥', 1.8)
    yield* wait(1.5)
  }
  function* tussle(F, a, b) {
    a.say(pick(['来追我呀！', '抓不到！', '你是小狗！']))
    let t = 0, ang = Math.random() * 6.28
    while (t < 5) {
      const dt = yield
      t += dt; ang += dt * 1.7
      const r = Math.min(F.r * 0.7, 1.1)
      a.go(F.home.x + Math.sin(ang) * r, F.home.z + Math.cos(ang) * r, 1.9, dt)
      b.go(F.home.x + Math.sin(ang - 0.7) * r, F.home.z + Math.cos(ang - 0.7) * r, 1.9, dt)
      a.play('run', 2); b.play('run', 2)
    }
    t = 0
    b.say(pick(['抓住啦！', '看招！', '哈！']))
    while (t < 3.5) {
      const dt = yield
      t += dt
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, d = Math.hypot(a.x - b.x, a.z - b.z) || 1, k = 0.17 + 0.03 * Math.sin(t * 9)
      const ux = (a.x - b.x) / d, uz = (a.z - b.z) / d, c = Math.cos(dt * 0.9), s = Math.sin(dt * 0.9)
      const vx = ux * c - uz * s, vz = ux * s + uz * c
      a.x = mx + vx * k; a.z = mz + vz * k; b.x = mx - vx * k; b.z = mz - vz * k
      a.face(b.x, b.z, dt, 12); b.face(a.x, a.z, dt, 12)
      a.play('wrestle', 1.4); b.play('wrestle', 1.5)
    }
    a.play('sprawl'); a.say(pick(['不玩了不玩了……', '哈哈哈哈', '你耍赖！'])); b.play('cheer')
    yield* wait(2.6)
    b.say(pick(['拉你起来。', '再来一次！', '我们还是好朋友。']))
    a.play('cheer')
    yield* wait(1.8)
  }
  function* stroll(F) {
    const who = pick(F.members.filter(m => m.role !== 'baby')), a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * F.r
    const x = F.home.x + Math.sin(a) * r, z = F.home.z + Math.cos(a) * r
    let t = 0
    while (t < 12) { const dt = yield; t += dt; if (who.go(x, z, who.role === 'kid' ? 0.45 : 0.26, dt)) break; who.play('walk4', who.role === 'kid' ? 1.7 : 1.15) }
    who.play(pick(['sit', 'groom', 'look_up']))
    yield* wait(2)
  }
  function* sleepy(F) {
    // 夜里：大的搂着宝宝睡
    const big = F.bigs[0], small = F.babies[0] || F.smalls[0]
    for (const m of F.members) m.play('sleep')
    if (big && small) { big.play('hold', 0.4); big.tail(true); small.play('sleep') }
    try { while (true) { yield; if (big && small) lap(big, small) } } finally { if (big) big.tail(false); if (small) small.lap = null }
  }

  function next(F) {
    const list = []
    if (F.bigs.length && F.babies.length) list.push(() => cuddle(F, pick(F.bigs), pick(F.babies)), () => cuddle(F, pick(F.bigs), pick(F.babies)))
    if (F.bigs.length && F.smalls.length) list.push(() => feed(F, pick(F.smalls), pick(F.bigs)), () => feed(F, pick(F.smalls), pick(F.bigs)))
    if (F.smalls.length > 1) list.push(() => tussle(F, F.smalls[0], F.smalls[1]), () => tussle(F, F.smalls[1], F.smalls[0]))
    list.push(() => stroll(F))
    return pick(list)()
  }

  const HELLO = { dad: ['Punch 来啦。', '过来坐。', '饿不饿？'], mum: ['Punch！来，抱抱。', '小宝贝回来啦。', '慢点跑，别摔着。'], kid: ['Punch！！', 'Punch 来啦！一起玩！', '等你好久啦！'], baby: ['Pu……', '咿呀！', 'Punch 哥哥！'] }
  let guest = null
  function update(dt, night, me) {
    guest = me && me.on ? me : null
    const late = night > 0.75
    for (const F of families) {
      if (F.bath) {
        // 泡温泉：坐着往下沉，只露出肩膀和红脸
        F.members.forEach((m, i) => { m.play((performance.now() / 1000 + i * 7) % 20 < 13 ? 'sit' : 'look_up', 0.6); m.y = world.ground(m.x, m.z) - 0.1; m.turn = Math.atan2(F.home.x - m.x, F.home.z - m.z) })
        continue
      }
      if (F.busy) { for (const m of F.members) if (m.aside) { if (m.go(m.aside.x, m.aside.z, 1.1, dt)) { m.turn = Math.atan2(m.aside.near.x - m.x, m.aside.near.z - m.z); m.aside = null; m.play('sit') } else m.play('run', 1.6) }
        for (const m of F.members) if (!m.lap && !m.guided) m.y = world.ground(m.x, m.z, m.y + 0.3); continue }
      if (late && !F.night) { F.night = true; if (F.play) F.play.return(); F.play = sleepy(F) }
      if (!late && F.night) { F.night = false; F.play.return(); F.play = null; F.rest = 1; for (const m of F.members) m.play('sit') }
      if (!F.play) { F.rest -= dt; if (F.rest <= 0) F.play = next(F) }
      else if (F.play.next(dt).done) { F.play = null; F.rest = 1.5 + Math.random() * 4; for (const m of F.members) if (!['sit', 'groom', 'look_up'].includes(m.clip)) m.play('sit') }
      for (const m of F.members) if (!m.lap) m.y = world.ground(m.x, m.z, m.y + 0.3)
    }
    for (const m of members) {
      m.greeted -= dt
      if (m.waving > 0) {
        m.waving -= dt
        if (guest) m.face(guest.x, guest.z, dt)
        if (m.waving <= 0) m.play('sit')
      }
      // Punch 走近了：招呼他
      if (guest && !late && m.greeted <= 0 && !m.fam.bath && !m.fam.play && !m.fam.busy && Math.hypot(m.x - guest.x, m.z - guest.z) < 2.6) {
        m.greeted = 25 + Math.random() * 30
        m.waving = 2.2
        m.play(m.role === 'kid' || m.role === 'baby' ? 'cheer' : 'wave')
        m.say(pick(HELLO[m.role]))
        m.fam.rest = Math.max(m.fam.rest, 2.4)
      }
    }
  }
  /** 离 (x, z) 最近的一只，want 是要哪几种。 */
  function nearest(x, z, reach, want) {
    let best = null, bd = reach
    for (const m of members) {
      if (m.fam.bath || (want && !want.includes(m.role)) || !m.ready) continue
      const d = Math.hypot(m.x - x, m.z - z)
      if (d < bd) { bd = d; best = m }
    }
    return best
  }
  /** Punch 要和这一家玩：先把他们正在演的停下来。 */
  // keep 是要和 Punch 演对手戏的那一只，别的挨得太近就让开两步，坐在旁边看
  function borrow(F, keep) {
    if (F.play) { F.play.return(); F.play = null }
    F.busy = true
    for (const m of F.members) {
      m.waving = 0; m.lap = null; m.aside = null
      if (m === keep || !guest) continue
      const near = [guest, keep].filter(Boolean).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]
      if (Math.hypot(near.x - m.x, near.z - m.z) > 0.95) continue
      const a = Math.atan2(m.x - near.x, m.z - near.z) || Math.random() * 6
      for (const t of [0, 0.7, -0.7, 1.4, -1.4]) { const x = near.x + Math.sin(a + t) * 1.35, z = near.z + Math.cos(a + t) * 1.35; if (!world.blocked(x, z) && world.water(x, z) === null) { m.aside = { x, z, near }; break } }
    }
  }
  function giveBack(F) { F.busy = false; for (const m of F.members) m.aside = null; F.night = false; F.rest = 2; for (const m of F.members) { m.play('sit'); m.give(null); m.tail(false); m.guided = false } }
  return { update, members, families, nearest, borrow, giveBack, lap }
}
