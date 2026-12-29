// 雨后的秋天（第八轮，2026-12-18）：「空山新雨后，天气晚来秋」「落霞与孤鹜齐飞，秋水共长天一色」。
//   刚入秋先下一小阵雨，雨停了，地上汪着水、山脚起一层薄雾，天边挂一道很淡的虹；
//   傍晚落霞里，一只野鸭贴着水飞过去，远处一行大雁；
//   枫林里一地红叶：Punch 跑过去，叶子会被带起来；拿上扫帚能扫成一堆，堆高了一头扎进去；
//   林子边停着一辆小木车（停车坐爱枫林晚）。丹桂树下一圈碎金，空气里飘着桂花香。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng, glowTexture, smooth } from '../kit/tools.js'
import { Kit, G, shade } from '../world/architecture/houses.js'
import { GROVE } from '../world/vegetation/groves.js'
import { MOUNTAINS, LAKES, LAYOUT, placeDist, coastR } from '../config/layout.js'
import { islandY } from '../world/terrain/island.js'
import { mapleLeafGeometry } from '../world/vegetation/sprays.js'
import { oneBird } from './birds.js'

const TAU = Math.PI * 2
const LEAF = 1500

export function makeAutumn({ scene, grain, world, bits }) {
  const draw = rng('autumn-8'), group = new T.Group(); scene.add(group)
  const M = GROVE.maple, y0 = islandY(M.x, M.z)
  const out = { grove: { ...M, y: y0 }, sweeping: false }

  // ---------- 一地红叶 ----------
  const COL = [0xd8301c, 0xc4221e, 0xe8561e, 0xf08a28, 0xb81c30, 0xf2b23a]
  const leaves = new T.InstancedMesh(mapleLeafGeometry(), new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0x401008 }), LEAF); leaves.frustumCulled = false; leaves.receiveShadow = true; group.add(leaves)
  const L = []
  for (let i = 0; i < LEAF; i++) {
    const a = draw() * TAU, r = (i % 3 ? 5.2 : 10) * Math.sqrt(draw()), x = M.x + Math.sin(a) * r, z = M.z + Math.cos(a) * r
    L.push({ x, z, y: 0, vx: 0, vy: 0, vz: 0, a: draw() * TAU, rx: (draw() - 0.5) * 0.5, rz: (draw() - 0.5) * 0.5, s: 0.045 + draw() * 0.04, air: false, lift: draw() })
    leaves.setColorAt(i, new T.Color(COL[Math.floor(draw() * COL.length)]).multiplyScalar(0.8 + 0.4 * draw()))
  }
  const heap = out.heap = { x: M.x, z: M.z, r: 1.05, n: 0, h: 0 }
  const mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3()
  const inHeap = l => Math.hypot(l.x - heap.x, l.z - heap.z) < heap.r
  function rest(l) { const d = Math.hypot(l.x - heap.x, l.z - heap.z) / heap.r; return world.ground(l.x, l.z) + 0.018 + (d < 1 ? heap.h * (1 - d * d) * (0.35 + 0.65 * l.lift) : 0) }
  function write(i) { const l = L[i]; leaves.setMatrixAt(i, mt.compose(v.set(l.x, l.y, l.z), q.setFromEuler(e.set(l.rx, l.a, l.rz)), s3.setScalar(l.s))) }
  L.forEach((l, i) => { l.y = rest(l); write(i) })
  /** 把一圈叶子扬起来。 */
  out.toss = (x, z, r, power) => { for (const l of L) { const d = Math.hypot(l.x - x, l.z - z); if (d < r) { const a = Math.atan2(l.x - x, l.z - z) + (Math.random() - 0.5); const p = power * (0.4 + Math.random()); l.vx = Math.sin(a) * p * 0.7; l.vz = Math.cos(a) * p * 0.7; l.vy = p * 1.1; l.air = true } } }
  let px = 0, pz = 0
  function leafStep(dt, me) {
    if (!me.on) return
    const sp = Math.hypot(me.x - px, me.z - pz) / Math.max(dt, 1e-3), fx = Math.sin(me.turn), fz = Math.cos(me.turn); px = me.x; pz = me.z
    const near = Math.hypot(me.x - M.x, me.z - M.z) < 13, broom = out.sweeping
    heap.n = 0; let dirty = false
    for (let i = 0; i < LEAF; i++) {
      const l = L[i]
      if (near && !l.air && sp > 0.3 && sp < 12) {
        const dx = l.x - me.x, dz = l.z - me.z, f = dx * fx + dz * fz, side = dx * fz - dz * fx
        if (broom ? f > -0.1 && f < 0.85 && Math.abs(side) < 0.62 : f > -0.1 && f < 0.3 && Math.abs(side) < 0.24) {
          if (broom) {
            // 扫帚一推，叶子就往圈里跳一截；已经在圈里的不再动
            if (inHeap(l)) continue
            const hx = heap.x - l.x, hz = heap.z - l.z, hd = Math.hypot(hx, hz), v = Math.min(4.2, 0.5 + hd * 1.5)
            l.air = true; l.vy = 0.7 + 0.5 * Math.random(); l.vx = hx / hd * v + fx * 0.3 + (Math.random() - 0.5) * 0.6; l.vz = hz / hd * v + fz * 0.3 + (Math.random() - 0.5) * 0.6
          }
          else { l.air = true; l.vy = 0.5 + Math.random() * 0.4 * sp; l.vx = fx * sp * 0.4 + (Math.random() - 0.5); l.vz = fz * sp * 0.4 + (Math.random() - 0.5) }
          write(i); dirty = true
        }
      }
      if (l.air) {
        l.vy -= 2.4 * dt; l.vx *= 1 - dt * 1.4; l.vz *= 1 - dt * 1.4; if (l.vy < -0.55) l.vy = -0.55
        l.x += (l.vx + 0.2 * Math.sin(l.a * 3)) * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.a += dt * 4; l.rx = Math.sin(l.a * 2) * 0.8; l.rz = Math.cos(l.a * 1.7) * 0.8
        const g = rest(l); if (l.y <= g && l.vy < 0) { l.y = g; l.air = false; l.rx *= 0.4; l.rz *= 0.4 }
        write(i); dirty = true
      }
      if (!l.air && inHeap(l)) heap.n++
    }
    const h = 0.62 * smooth(50, 330, heap.n)
    if (Math.abs(h - heap.h) > 0.004) { heap.h += (h - heap.h) * Math.min(1, dt * 3); for (let i = 0; i < LEAF; i++) if (!L[i].air && inHeap(L[i])) { L[i].y = rest(L[i]); write(i) } dirty = true }
    if (dirty) leaves.instanceMatrix.needsUpdate = true
  }
  /** 重新撒一地。 */
  out.scatter = () => { L.forEach((l, i) => { if (Math.hypot(l.x - heap.x, l.z - heap.z) < 1.6) { const a = Math.random() * TAU, r = 1.8 + 3.2 * Math.sqrt(Math.random()); l.x = M.x + Math.sin(a) * r; l.z = M.z + Math.cos(a) * r; l.y = rest(l); write(i) } }); leaves.instanceMatrix.needsUpdate = true }
  out.broom = () => {
    const K = new Kit(); K.put(G.cyl8, 0xc8a060, 0, 0.42, 0, 0.013, 0.72, 0.013); K.put(G.cyl, 0xb8323a, 0, 0.1, 0, 0.03, 0.05, 0.03)
    for (let k = 0; k < 15; k++) { const u = (k - 7) / 7; K.beam(shade(0xd8a848, 0.85 + 0.04 * (k % 5)), [u * 0.02, 0.12, 0], [u * 0.15, -0.06, 0.03 * (k % 2)], 0.008) }
    const m = K.mesh(new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; return m
  }

  // ---------- 停在林边的小木车 ----------
  {
    const K = new Kit(), w = 0x9a6a3e
    K.put(G.box, w, 0, 0.42, 0, 0.8, 0.05, 1.25); for (const s of [-1, 1]) { K.put(G.box, shade(w, 0.85), s * 0.4, 0.55, 0, 0.04, 0.22, 1.25); K.put(new T.TorusGeometry(0.3, 0.035, 6, 24), 0x6a4426, s * 0.48, 0.3, -0.1, 1, 1, 1, Math.PI / 2); for (let k = 0; k < 4; k++) K.put(G.box, 0x7a5230, s * 0.48, 0.3, -0.1, 0.03, 0.58, 0.035, 0, k * Math.PI / 4); K.beam(w, [s * 0.3, 0.42, 0.6], [s * 0.26, 0.12, 1.5], 0.022) }
    K.put(G.box, shade(w, 0.8), 0, 0.55, -0.62, 0.8, 0.22, 0.04); K.put(G.cyl8, 0x6a4426, 0, 0.3, -0.1, 0.03, 0.96, 0.03, 0, 0, Math.PI / 2)
    for (const [x, z, c] of [[-0.18, -0.3, 0xf08a2a], [0.16, -0.34, 0xe86a24], [0.0, 0.0, 0xf2a83a]]) { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; K.put(G.ball, shade(c, 0.9 + 0.1 * (k % 2)), x + Math.sin(a) * 0.07, 0.53, z + Math.cos(a) * 0.07, 0.08, 0.095, 0.08) } K.put(G.cyl8, 0x6a8a3a, x, 0.64, z, 0.015, 0.06, 0.015) }
    const m = K.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')); m.castShadow = m.receiveShadow = true
    const a = 2.3, x = M.x + Math.sin(a) * 2.9, z = M.z + Math.cos(a) * 2.9; m.position.set(x, islandY(x, z), z); m.rotation.y = a + 1.2; scene.add(m); out.cart = { x, z, mesh: m }
    world.addCircle({ x, z, r: 0.62 })
  }

  // ---------- 丹桂：树下一圈碎金，空气里一缕缕香 ----------
  const O = GROVE.osmanthus, PET = O.length * 44
  const petals = new T.InstancedMesh(new T.CircleGeometry(0.02, 5).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0xffb030, emissive: 0x803800, emissiveIntensity: 0.4 }), PET); petals.frustumCulled = false; group.add(petals)
  for (let i = 0; i < PET; i++) { const o = O[i % O.length], a = draw() * TAU, r = 1.5 * Math.sqrt(draw()), x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r; petals.setMatrixAt(i, mt.makeScale(1 + draw(), 1, 1 + draw()).setPosition(x, islandY(x, z) + 0.016, z)) }
  const SC = O.length * 10, sp = new Float32Array(SC * 3), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3))
  const sm = new T.PointsMaterial({ map: glowTexture(), color: 0xffc04a, size: 6, sizeAttenuation: false, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending }), scent = new T.Points(sg, sm); scent.frustumCulled = false; group.add(scent)
  const base = O.map(o => islandY(o.x, o.z))

  // ---------- 山脚的薄雾 ----------
  const mistMat = new T.SpriteMaterial({ map: glowTexture(), color: 0xf6f2f0, transparent: true, opacity: 0.2, depthWrite: false, fog: false }), mist = []
  for (const m of MOUNTAINS.filter(m => m.outer)) for (let k = 0; k < 3; k++) { const a = draw() * TAU, r = m.r * (0.8 + 0.4 * draw()), x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r, s = new T.Sprite(mistMat), wide = 17 + draw() * 9, tall = 4 + draw() * 1.5; if (placeDist(x, z).d < 12 || Math.hypot(x, z) > coastR(x, z) - 14) continue; s.position.set(x, Math.max(islandY(x, z), LAYOUT.sea) + tall * 0.46, z); s.scale.set(wide, tall, 1); s.renderOrder = 6; group.add(s); mist.push({ s, x, ph: draw() * 6 }) }
  for (const Q of LAKES) { const s = new T.Sprite(mistMat); s.position.set(Q.x, Q.level + 1.15, Q.z); s.scale.set(Q.rx * 2.4, 2.4, 1); s.renderOrder = 6; group.add(s); mist.push({ s, x: Q.x, ph: 2 }) }

  // ---------- 孤鹜和雁阵 ----------
  const duck = oneBird('duck'); group.add(duck); duck.scale.setScalar(1.5)
  const geese = Array.from({ length: 9 }, (_, i) => { const b = oneBird('goose'); b.userData.k = [Math.ceil(i / 2), i % 2 ? 1 : -1]; b.scale.setScalar(2.2); group.add(b); return b })

  let t = 0
  out.update = (dt, night, season, hour, ppu, me, focus, weather) => {
    t += dt
    const on = season === 'autumn'
    group.visible = on
    if (!on) return
    leafStep(dt, me)
    for (let i = 0; i < SC; i++) { const o = O[i % O.length], a = i * 2.399 + t * 0.12, k = (t * 0.09 + i * 0.137) % 1, r = 0.7 + 1.6 * k; sp[i * 3] = o.x + Math.sin(a) * r + k * 1.4; sp[i * 3 + 1] = base[i % O.length] + 1.2 + k * 1.1 + 0.2 * Math.sin(t + i); sp[i * 3 + 2] = o.z + Math.cos(a) * r }
    sg.attributes.position.needsUpdate = true; sm.size = Math.max(2.5, 0.12 * ppu)
    mistMat.opacity = (0.16 + 0.22 * smooth(9, 5.5, Math.abs(hour - 6) + 4) + 0.12 * smooth(20, 70, weather.rainbow)) * (1 - 0.5 * night)
    for (const m of mist) m.s.visible = me.on
    for (const m of mist) m.s.position.x = m.x + 1.6 * Math.sin(t * 0.07 + m.ph)
    // 野鸭绕着你在的地方慢慢兜圈，傍晚飞得低一点，正好从晚霞前面过去
    const fly = night < 0.6; duck.visible = fly && weather.rain < 0.4; for (const b of geese) b.visible = fly
    if (fly) {
      const a = t * 0.16, r = me.on ? 17 : 26, h = me.on ? 5.2 : 9
      duck.position.set(focus.x + Math.sin(a) * r, focus.y + h + Math.sin(t * 0.5) * 0.5, focus.z + Math.cos(a) * r); duck.rotation.set(0, a + Math.PI / 2, -0.12); duck.userData.flap(0.15 + 0.65 * Math.sin(t * 8.5))
      const g = ((t * 0.011) % 1) * 2 - 1, d = { x: Math.sin(2.2), z: Math.cos(2.2) }
      geese.forEach((b, i) => { const [row, s] = b.userData.k, u = g * 130 - row * 2.2, w = row * s * 1.9 + 20; b.position.set(d.x * u + d.z * w, 30 + 0.3 * Math.sin(t + i), d.z * u - d.x * w); b.rotation.y = 2.2; b.userData.flap(0.1 + 0.5 * Math.sin(t * 4.2 - i * 0.6)) })
    }
  }
  return out
}
