// 躲雨（第十轮）。下雨的时候，树冠、沙滩伞、亭子、屋檐底下都不落雨；找不到地方就撑一把伞：香蕉叶、荷叶、大花、花布伞。
//   小伙伴和路上的猴子也各撑各的伞。树下能和朋友们挤在一起坐着听雨。这个文件是自己新写的。
import * as T from 'three'
import { crownOf } from '../world/vegetation/trees.js'
import { LAKES, lakeDist, riverDist } from '../config/layout.js'
import { UMBRELLAS, UMBRELLA_NAME, brollyGeo } from '../characters/gear.js'

const pick = a => a[Math.floor(Math.random() * a.length)], TREE = { willow: '柳树', palm: '椰子树', cedar: '雪松', pine: '松树', maple: '枫树', ginkgo: '银杏', sakura: '樱花树', peach: '桃树', osmanthus: '桂花树', magnolia: '玉兰树', fig: '无花果树', hawthorn: '山楂树', bayberry: '杨梅树', tamarind: '酸角树', greenplum: '青梅树' }

export function makeShelter({ scene, world, treeSpots, dry, cast, herd, gear }) {
  const CELL = 4, grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)
  for (const t of treeSpots) { if (!TREE[t.kind]) continue; const c = crownOf(t.kind), s = t.s ?? 1, o = { x: t.x, z: t.z, y: t.y, r: Math.max(0.7, c.r * s), top: t.y + c.top * s * 0.8, what: TREE[t.kind], tree: true }; const k = key(t.x, t.z); grid.has(k) ? grid.get(k).push(o) : grid.set(k, [o]) }
  const around = (x, z, R) => { const L = []; for (let i = Math.floor((x - R) / CELL); i <= Math.floor((x + R) / CELL); i++) for (let j = Math.floor((z - R) / CELL); j <= Math.floor((z + R) / CELL); j++) L.push(...(grid.get(i * 1000 + j) || [])); return L }
  const trees = (x, z, R = 6) => around(x, z, R).filter(t => Math.hypot(t.x - x, t.z - z) < R).length
  /** 头顶有什么遮着：没有就是 null。 */
  function cover(x, y, z) {
    for (const d of dry) if (Math.hypot(x - d.x, z - d.z) < d.r && y < d.top) return d
    let best = null; for (const t of around(x, z, 2.5)) { const d = Math.hypot(t.x - x, t.z - z); if (d < t.r && (!best || d < best.d)) best = { ...t, d } }
    if (best) return best
    for (let h = 0.8; h < 4.6; h += 0.25) if (world.solidAt(x, y + h, z) && (world.solidAt(x + 0.25, y + h, z) || world.solidAt(x - 0.25, y + h, z) || world.solidAt(x, y + h + 0.25, z))) return { x, z, r: 0.9, top: y + h, what: '屋檐' }
    return null
  }
  /** 最近能躲雨的地方，带一个走得到的落脚点。 */
  function nearest(x, z, R = 13) {
    const L = [...dry, ...around(x, z, R)].map(o => ({ o, d: Math.hypot(o.x - x, o.z - z) - (o.tree ? 0 : 3) })).filter(q => q.d < R).sort((a, b) => a.d - b.d)
    for (const { o } of L.slice(0, 14)) { const a0 = Math.atan2(x - o.x, z - o.z); for (const k of [0, 0.7, -0.7, 1.5, -1.5, 3.1]) for (const r of o.tree ? [0.62, 0.8] : [0.3, 0.6]) { const q = Math.min(o.r * 0.85, r), X = o.x + Math.sin(a0 + k) * q, Z = o.z + Math.cos(a0 + k) * q, w = world.water(X, Z); if (!world.blocked(X, Z) && (w === null || world.ground(X, Z) > w)) return { ...o, sx: X, sz: Z, a: a0 + k } } }
    return null
  }
  // ---- 别的猴子的伞 ----
  const group = new T.Group(), mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x181410 }), N = 16, kinds = [['brolly', 0], ['leafy', 0], ['flower', 0], ['brolly', 1], ['lotus', 0], ['brolly', 2], ['lotus', 0], ['brolly', 3]]; scene.add(group)
  const pool = Array.from({ length: N }, (_, i) => { const [k, c] = kinds[i % kinds.length], m = new T.Mesh(brollyGeo(k === 'leafy' ? 'lotus' : k, c), mat); m.castShadow = true; m.visible = false; group.add(m); return { m, A: null, k: 0 } })
  let look = 0, now = null, was = false
  const out = { cover, nearest, trees, get now() { return now }, names: UMBRELLA_NAME, wet: () => was }
  out.update = (dt, weather, me, season) => {
    const wet = weather.rain > 0.2; look -= dt
    if (look < 0) {
      look = 0.25; now = me.on && !me.swim ? cover(me.x, me.y, me.z) : null
      for (const p of pool) if (p.A && (!wet || !p.A.shown || p.A.lap || cover(p.A.x, p.A.y, p.A.z) || Math.hypot(p.A.x - me.x, p.A.z - me.z) > 30)) p.go = true
      if (wet && me.on) for (const A of cast.actors) { if (!A.ready || !A.shown || A.lap || A.wet || A.busy || Math.hypot(A.x - me.x, A.z - me.z) > 24 || pool.some(p => p.A === A) || cover(A.x, A.y, A.z)) continue; const p = pool.find(p => !p.A); if (!p) break; p.A = A; p.k = 0; p.go = false }
    }
    for (const p of pool) { if (!p.A) { p.m.visible = false; continue } p.k += ((p.go ? 0 : 1) - p.k) * Math.min(1, dt * 5); if (p.go && p.k < 0.03) { p.A = null; p.m.visible = false; continue } const A = p.A, s = A.tall() / 1.12; p.m.visible = A.root.visible; p.m.position.set(A.x, A.y, A.z); p.m.rotation.set(0, A.turn, 0.04 * Math.sin(performance.now() / 600 + A.x)); p.m.scale.set(s * p.k, s * (0.6 + 0.4 * p.k), s * p.k) }
    // 刚下雨：看在哪儿，就近拿一把
    if (wet && !was) { const nearLake = LAKES.some(() => lakeDist(me.x, me.z).d < 7) || riverDist(me.x, me.z) < 4, town = cast.actors.filter(a => a.shown && a.ready && Math.hypot(a.x - me.x, a.z - me.z) < 9).length > 6; gear.kind = nearLake && season === 'summer' ? 'lotus' : town ? 'brolly' : season === 'spring' ? 'flower' : pick(['leaf', 'brolly']) }
    was = wet; gear.covered = !!now
    const c = weather.cover; if (now) c.set(now.x, now.z, now.r, now.top); else if (wet && gear.open > 0.5) c.set(me.x, me.z, 0.36, me.y + 0.72); else c.set(0, 0, 0, -99)
  }
  return out
}

/** 下雨天能做的事：去躲雨、在树下听雨、换一把伞。 */
export function rainPlay({ shelter, gear, weather, me, ui, world, act, herd, sound }) {
  const { wait } = me, S = { season: 'spring', night: 0 }
  const LINES = { drizzle: ['雨好细，像在说悄悄话。', '柳条都洗干净了。', '泥土有甜甜的味道。'], shower: ['来得快，走得也快。', '叶子在打鼓！', '太阳还在呢，一边下一边亮。'], storm: ['轰隆隆……是云在搬家具。', '奥兰别怕，我抱着你。', '你数，一、二、三……雷才到。', '大家挤一挤，就不冷了。'], cool: ['一场秋雨一场凉。', '雨打在枯叶上，沙沙的。', '想喝热热的汤。'] }
  function* listen(go) {
    const H = go || shelter.now; if (!H) return
    if (go) { me.say('快，去' + H.what + '底下！', 2.2); yield* me.walkTo(H.sx, H.sz, { run: true }) }
    const a = H.a ?? Math.atan2(me.x - H.x || 0.1, me.z - H.z || 0.1); me.turn = a; me.play('groom', 1.4); me.say('抖一抖，抖一抖。', 2); yield* wait(1.6); me.play('sit')
    const pals = herd.pals, c = Math.cos(a), s = Math.sin(a); for (const p of pals) { p.busy = true; p.sat = false }
    const goal = [[-0.5, 0.02], [0.5, 0.02], [0.92, -0.18]].map(([u, v]) => ({ x: me.x + c * u + s * v, z: me.z - s * u + c * v }))
    me.shot = { yaw: a + 0.55, pitch: 0.1, dist: 2.9, lift: 0.1 }
    try {
      let t = 0, n = 0; const L = LINES[weather.kind] || LINES.cool
      while (t < 60 && weather.rain > 0.15) {
        const dt = yield; t += dt; me.play(t % 13 < 8 ? 'sit' : 'look_up', 0.6)
        pals.forEach((p, i) => { const g = goal[i]; p.y = world.ground(p.x, p.z, p.y + 0.4); if (!p.sat) { if (Math.hypot(p.x - g.x, p.z - g.z) > 14 || world.blocked(g.x, g.z)) return; if (p.go(g.x, g.z, 1.7, dt)) p.sat = true; else p.play('run', 1.5) } else { p.face(p.x + s, p.z + c, dt, 4); p.play((t + i * 4) % 15 < 11 ? 'sit' : 'look_up', 0.6) } })
        if (t > 3 + n * 9 && n < L.length) (n % 2 ? pick(pals) : me).say(L[n++], 4)
      }
      if (weather.rain <= 0.15) { me.play('cheer'); me.say('雨停了！出去踩水！', 2.6); yield* wait(1.4) }
    } finally { for (const p of pals) { p.busy = false; p.sat = false } }
  }
  function offers() {
    const L = []; if (weather.rain < 0.25 || me.swim) return L
    if (shelter.now) L.push(act('listen', `在${shelter.now.what}下听雨`, () => listen(null), { sure: true }))
    else {
      const H = shelter.nearest(me.x, me.z); if (H) L.push(act('shelter', `去${H.what}底下躲雨`, () => listen(H), { sure: true }))
      L.push({ id: 'brolly' + gear.kind, label: '换一把伞', run: () => { gear.kind = UMBRELLAS[(UMBRELLAS.indexOf(gear.kind) + 1) % UMBRELLAS.length]; me.say({ leaf: '香蕉叶，最大的那片！', lotus: '荷叶，圆圆的。', flower: '大花借我用一下。', brolly: '花布伞，转一圈！' }[gear.kind], 2) } })
    }
    return L
  }
  return { offers, trips: [], sync: (s, n) => { S.season = s; S.night = n } }
}
