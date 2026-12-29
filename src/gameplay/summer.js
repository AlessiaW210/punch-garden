// 夏天的小朋友（第十轮）：和小青蛙比跳、踮着脚听知了、等一只蜻蜓停在手指上、夜里循着声音找蟋蟀。都是轻轻的，玩完放它们回家。
// 这个文件是自己新写的。
import * as T from 'three'
import { Kit, G, shade } from '../world/architecture/houses.js'
import { frogGeo } from '../environment/harvest.js'
import { woodOf } from '../world/vegetation/trees.js'
import { WETLAND, lakeDist, riverDist, FIELDS } from '../config/layout.js'

const TAU = Math.PI * 2, pick = a => a[Math.floor(Math.random() * a.length)]

export function summerPlay({ me, ui, bits, world, act, herd, scene, shelter, treeSpots, sound, glow }) {
  const { wait } = me, S = { season: 'spring', night: 0, hour: 12 }, group = new T.Group(); scene.add(group)
  const solid = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), clear = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false })
  const add = o => { o.visible = false; group.add(o); return o }, shape = f => { const K = new Kit(); f(K); const m = K.mesh(solid); m.castShadow = true; return m }
  const frog = add(new T.Mesh(frogGeo(), solid)); frog.castShadow = true; frog.scale.setScalar(1.25)
  // 知了：圆头大眼，翅膀收在背上，头朝上趴着
  const cicada = add(new T.Group()); cicada.add(shape(K => { K.put(G.ball, 0x3a3a24, 0, 0, 0.012, 0.026, 0.062, 0.022); K.put(G.ball, 0x5a6a2e, 0, 0.052, 0.014, 0.03, 0.02, 0.022); for (const s of [-1, 1]) { K.put(G.ball, 0xc8402a, s * 0.026, 0.062, 0.018, 0.009); for (let i = 0; i < 3; i++) K.beam(0x2a2418, [s * 0.016, 0.03 - i * 0.02, 0.006], [s * 0.05, 0.036 - i * 0.026, -0.008], 0.0035) } }))
  { const K = new Kit(); for (const s of [-1, 1]) K.put(G.ball, 0xe8f2e0, s * 0.02, -0.03, 0.028, 0.02, 0.075, 0.004, s * 0.14); cicada.add(K.mesh(clear)) }
  const shell = shape(K => { K.put(G.ball, 0xc8894a, 0, 0, 0, 0.022, 0.045, 0.02); K.put(G.ball, 0xd89a5a, 0, 0.04, 0.004, 0.024, 0.018, 0.02) })
  const cricket = add(shape(K => { K.put(G.ball, 0x4a3018, 0, 0.026, 0, 0.018, 0.016, 0.042); K.put(G.ball, 0x5a3a1e, 0, 0.032, 0.04, 0.017); for (const s of [-1, 1]) { K.beam(0x3a2412, [s * 0.015, 0.03, -0.01], [s * 0.04, 0.066, -0.03], 0.005); K.beam(0x3a2412, [s * 0.04, 0.066, -0.03], [s * 0.044, 0.002, -0.062], 0.0035); K.beam(0x3a2412, [s * 0.008, 0.045, 0.05], [s * 0.04, 0.1, 0.12], 0.0018) } })); cricket.scale.setScalar(1.2)
  const fly = add(new T.Group()); fly.add(shape(K => { K.put(G.ball, 0xd8402a, 0, 0, 0.05, 0.02); K.put(G.ball, 0xe0502e, 0, 0.002, 0.018, 0.016, 0.016, 0.03); for (let i = 0; i < 7; i++) K.put(G.ball, i % 2 ? 0xc83a24 : 0xe8603a, 0, 0, -0.02 - i * 0.02, 0.0075, 0.0075, 0.013); for (const s of [-1, 1]) K.put(G.ball, 0x3a2a5a, s * 0.013, 0.006, 0.058, 0.011) }))
  const wings = [-1, 1].flatMap(s => [0.026, -0.004].map(z => { const K = new Kit(); K.put(G.ball, 0xeaf6ff, s * 0.07, 0, 0, 0.068, 0.0015, 0.015); const m = K.mesh(clear); m.position.set(0, 0.012, z); m.userData.s = s; fly.add(m); return m }))
  const note = add(new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0xfff0a0, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }))); note.scale.setScalar(0.5)
  const hand = new T.Vector3(), handAt = () => { const b = me.handR && me.handR(); if (b) return b.getWorldPosition(hand); return hand.set(me.x + Math.sin(me.turn) * 0.2 + Math.cos(me.turn) * 0.1, me.y + 0.36, me.z + Math.cos(me.turn) * 0.2 - Math.sin(me.turn) * 0.1) }
  const dry = (x, z) => { const w = world.water(x, z); return !world.blocked(x, z) && (w === null || world.ground(x, z) > w) }
  const ponds = () => Math.min(lakeDist(me.x, me.z).d, riverDist(me.x, me.z), Math.hypot(me.x - WETLAND.x, me.z - WETLAND.z) - WETLAND.size, ...FIELDS.map(F => Math.hypot(me.x - F.x, me.z - F.z) - 7))

  function* frogJump() {
    // 往哪边跳：挑一条前面空着的路
    let a = me.turn; for (const k of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, 3.1]) if ([1, 2, 3, 4, 5].every(d => dry(me.x + Math.sin(me.turn + k) * d, me.z + Math.cos(me.turn + k) * d))) { a = me.turn + k; break }
    const sx = Math.sin(a), sz = Math.cos(a), F = { x: me.x + sx * 2 + sz * 0.5, z: me.z + sz * 2 - sx * 0.5 }, seat = (dx, dz, y = 0) => { frog.position.set(dx, world.ground(dx, dz, 1e9) + y, dz) }
    function* hop(x, z, high, dur = 0.5) { const x0 = F.x, z0 = F.z; let t = 0; frog.rotation.y = Math.atan2(x - x0, z - z0); while (t < dur) { t += yield; const k = Math.min(1, t / dur); F.x = x0 + (x - x0) * k; F.z = z0 + (z - z0) * k; seat(F.x, F.z, high * Math.sin(Math.PI * k)) } sound.play('hop') }
    frog.visible = true; seat(F.x, F.z); frog.rotation.y = a + Math.PI; me.turn = a; me.shot = { yaw: a + Math.PI / 2 + 0.35, pitch: 0.16, dist: 3.3, lift: 0.05 }
    try {
      sound.play('croak'); ui.toast('呱！小青蛙想和你比跳', 3); me.play('look_up'); me.say('你跳得高，还是我跳得高？', 2.6); yield* wait(2.4)
      yield* hop(me.x + sx * 0.75 + sz * 0.5, me.z + sz * 0.75 - sx * 0.5, 0.35)
      for (let i = 0; i < 4; i++) {
        const d = 0.7 + 0.1 * i, nx = F.x + sx * d, nz = F.z + sz * d; if (!dry(nx, nz) || !dry(me.x + sx * d, me.z + sz * d)) break
        yield* hop(nx, nz, 0.3 + 0.12 * i); sound.play('croak'); yield* wait(0.35); me.turn = a; me.play('cheer', 1.4); yield* me.hop(me.x + sx * d, me.z + sz * d, undefined, 0.28 + 0.12 * i); sound.play('hop'); me.say(['嘿！', '呱！我也会！', '嘿——哟！', '跳过你啦！'][i], 1.4); yield* wait(0.45)
      }
      // 青蛙跳到 Punch 头顶上坐着
      me.play('sit'); yield* wait(0.5); { const x0 = F.x, z0 = F.z, y0 = world.ground(F.x, F.z, 1e9), y1 = me.y + 0.375; let t = 0; frog.rotation.y = Math.atan2(me.x - x0, me.z - z0); while (t < 0.6) { t += yield; const k = Math.min(1, t / 0.6); frog.position.set(x0 + (me.x - x0) * k, y0 + (y1 - y0) * k + 0.35 * Math.sin(Math.PI * k), z0 + (me.z - z0) * k) } }
      frog.rotation.y = me.turn; me.say('……它坐在我头上了。别动，别动。', 3.2); sound.frogs(12); { let t = 0; while (t < 4.2) { t += yield; frog.position.y = me.y + 0.375 + 0.006 * Math.sin(t * 9) } }
      F.x = me.x; F.z = me.z; yield* hop(me.x + sx * 1.1, me.z + sz * 1.1, 0.4); yield* hop(F.x + sx * 1.2, F.z + sz * 1.2, 0.3); me.play('wave', 1.2); me.say(pick(['平手！明天再比。', '回池塘去吧，你的朋友在唱歌。']), 2.8); yield* hop(F.x + sx, F.z + sz, 0.3); yield* wait(1.4)
    } finally { frog.visible = false }
  }
  const songTree = () => treeSpots.filter(t => ['ginkgo', 'sakura', 'maple', 'peach', 'greenplum', 'magnolia'].includes(t.kind)).map(t => ({ t, d: Math.hypot(t.x - me.x, t.z - me.z) })).filter(o => o.d < 2.2).sort((a, b) => a.d - b.d)[0]
  function* listen(t) {
    const a0 = Math.atan2(me.x - t.x, me.z - t.z); let a = a0; for (const k of [0, 0.8, -0.8, 1.6, -1.6, 2.4]) if (dry(t.x + Math.sin(a0 + k) * 0.95, t.z + Math.cos(a0 + k) * 0.95)) { a = a0 + k; break }
    const X = t.x + Math.sin(a) * 0.95, Z = t.z + Math.cos(a) * 0.95; yield* me.walkTo(X, Z); me.turn = a + Math.PI; const y = me.y + 0.46, trunk = new T.Mesh(woodOf(t.kind)); trunk.material.side = T.DoubleSide; trunk.position.set(t.x, t.y, t.z); trunk.rotation.y = t.turn ?? 0; trunk.scale.setScalar(t.s ?? 1); trunk.updateMatrixWorld()
    // 从 Punch 站的地方朝树干看过去，碰到树皮的那一点就是知了趴的地方
    let hit = null; for (const k of [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36]) { hit = new T.Raycaster(new T.Vector3(X, y, Z), new T.Vector3(-Math.sin(a + k), 0, -Math.cos(a + k)), 0, 1.6).intersectObject(trunk)[0]; if (hit) break } const at = hit ? hit.point : new T.Vector3(t.x + Math.sin(a) * 0.2, y, t.z + Math.cos(a) * 0.2)
    cicada.visible = true; cicada.position.set(at.x + Math.sin(a) * 0.004, y, at.z + Math.cos(a) * 0.004); cicada.scale.setScalar(1.45); cicada.rotation.set(0, a, 0); me.shot = { yaw: a + 0.8, pitch: 0.06, dist: 1.5, lift: 0.16 }
    try {
      me.play('look_up'); me.say('嘘……', 1.6); yield* wait(1.8); let t1 = 0, n = 0; const L = ['是知了在唱歌。', '它在土里睡了好多年，才爬上来。', '所以它要使劲唱，把夏天都唱完。']
      while (t1 < 12) { t1 += yield; cicada.position.y = y + 0.0025 * Math.sin(t1 * 60); if (t1 > 0.6 + n * 3.8 && n < 3) me.say(L[n++], 3.5) }
      const p0 = cicada.position.clone(); let k = 0; while (k < 1.5) { k += yield; cicada.position.set(p0.x + Math.sin(a) * k * 1.4 + 0.15 * Math.sin(k * 9), p0.y + k * k * 1.3, p0.z + Math.cos(a) * k * 1.4) } cicada.visible = false
      me.play('groom'); me.give(shell); me.say('它把旧衣服留下来了。奥兰，给你当帽子。', 3.4); yield* wait(3.4); me.play('cheer'); yield* wait(1)
    } finally { cicada.visible = false; me.give(null) }
  }
  function* dragonfly() {
    me.play('sit'); me.shot = { yaw: me.turn + 0.55, pitch: 0.08, dist: 1.7, lift: 0.05 }; me.say('我不动，它就会来。', 2.6); fly.visible = true; let t = 0
    try {
      me.play('wave', 0.12)
      while (t < 13) { const dt = yield; t += dt; const h = handAt(), a = t * 1.7, r = t < 5.2 ? 1.5 - 0.2 * t : t < 10.5 ? 0 : (t - 10.5) * 1.6, sit = t > 6 && t < 10.5; const gx = h.x + Math.sin(a) * r, gy = h.y + 0.035 + (sit ? 0 : 0.12 + r * 0.35), gz = h.z + Math.cos(a) * r, k = Math.min(1, dt * 6); if (t < 0.1) fly.position.set(gx, gy, gz); fly.position.lerp(note.position.clone().set(gx, gy, gz), k); fly.rotation.y = sit ? me.turn + 0.8 : a + Math.PI / 2; for (const w of wings) w.rotation.z = w.userData.s * (sit ? -0.12 + 0.05 * Math.sin(t * 3) : 0.55 * Math.sin(t * 70)); if (t > 6.2 && t - dt <= 6.2) me.say('……来了。', 2); if (t > 8.4 && t - dt <= 8.4) me.say('它的翅膀里，装着一小块天。', 3) }
    } finally { fly.visible = false }
    me.play('cheer'); me.say('飞吧，飞吧，再见！', 2.4); yield* wait(1.5)
  }
  function* seek() {
    let H = null; for (let i = 0; i < 60 && !H; i++) { const a = Math.random() * TAU, d = 4.5 + Math.random() * 3.5, x = me.x + Math.sin(a) * d, z = me.z + Math.cos(a) * d; if (dry(x, z) && Math.abs(world.ground(x, z) - me.y) < 1.5) H = { x, z, y: world.ground(x, z) } }
    if (!H) { me.say('它躲起来了，换个地方找。', 2.5); return }
    me.say('听……草里有小提琴。', 2.6); me.play('look_up'); yield* wait(1.8); ui.toast('跟着叫声走。草丛里一闪一闪的地方就是它。按 N 不找了', 6); me.steer = true; cricket.visible = true; note.visible = true; cricket.position.set(H.x, H.y, H.z); let t = 0, next = 0, got = false
    try {
      while (t < 75 && !got) { const dt = yield; t += dt; const d = Math.hypot(me.x - H.x, me.z - H.z); if ((next -= dt) < 0) { next = 0.7 + d * 0.16; sound.play('cricket', 3.4 / (1 + d * 0.35)); note.material.opacity = 0.95 } note.material.opacity = Math.max(0, note.material.opacity - dt * 1.1); note.position.set(H.x, H.y + 0.16, H.z); cricket.rotation.y += dt * 0.5; got = d < 0.75 }
    } finally { me.steer = false; note.visible = false }
    if (!got) { cricket.visible = false; me.say('不找了，听着也很好。', 2.6); return }
    try {
      me.face(H.x, H.z); me.play('groom', 0.8); me.say('找到你啦，小提琴手。', 2.6); yield* wait(1.4); me.play('sit'); me.shot = { yaw: me.turn + 0.5, pitch: 0.1, dist: 1.7, lift: 0.04 }; let t1 = 0, n = 0; while (t1 < 8) { const dt = yield; t1 += dt; cricket.position.copy(handAt()); cricket.position.y += 0.03; cricket.rotation.y = me.turn + 0.6; if ((n -= dt) < 0) { n = 0.8; sound.play('cricket', 2.6) } if (t1 > 2.6 && t1 - dt <= 2.6) me.say('奥兰，它唱给你听的。', 3) }
      me.say('好了，回家吧。你家的灯还亮着。', 3); let k = 0; const p = cricket.position.clone(); while (k < 0.7) { k += yield; const u = Math.min(1, k / 0.7); cricket.position.set(p.x + (H.x - p.x) * u, p.y + (H.y - p.y) * u + 0.4 * Math.sin(Math.PI * u), p.z + (H.z - p.z) * u) } me.play('wave', 1); yield* wait(1.8)
    } finally { cricket.visible = false }
  }
  function offers() {
    const L = [], rainy = shelter.wet(); if (me.swim || rainy) return L
    const buggy = S.season === 'summer' || (S.season === 'autumn' && S.late < 0.35), pond = ponds()
    if (S.season === 'summer' && pond < 4) L.push(act('frog', '和小青蛙比跳', frogJump))
    if (S.season === 'summer' && S.night < 0.4 && pond < 4) L.push(act('dragonfly', '等蜻蜓停在手上', dragonfly))
    if (S.season === 'summer' && S.night < 0.4 && L.length < 2) { const o = songTree(); if (o) L.push(act('cicada', '踮着脚听知了', () => listen(o.t))) }
    if (buggy && S.night > 0.6 && L.length < 2) L.push(act('cricket', '循着声音找蟋蟀', seek))
    return L
  }
  return { offers, trips: [], sync: (s, n, h, late = 0) => { S.season = s; S.night = n; S.hour = h; S.late = late } }
}
