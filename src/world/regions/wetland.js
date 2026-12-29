// 候鸟湿地（第十轮）：海湾另一头一大片浅水，中间露着草墩。成片的芦苇在风里刷刷地倒过来倒过去；
// 一条木栈道弯弯地走进去，尽头是草顶的观鸟亭；旁边一块干爽的空地铺着草席，能和朋友们坐着看长空。
// 春天苇芽嫩绿，夏天深绿、蜻蜓点水，秋天苇花一片银白，大雁排着人字飞过，丹顶鹤和白鹭停下来歇脚，冬天只剩淡黄的苇秆和冰。
// 这个文件是自己新写的。
import * as T from 'three'
import { Kit, G, shade } from '../architecture/houses.js'
import { WETLAND as W, wetlandK, coastR, LAYOUT } from '../../config/layout.js'
import { islandY } from '../terrain/island.js'
import { swayMaterial } from '../../core/weave.js'
import { oneBird, standBird } from '../../environment/birds.js'
import { rng, glowTexture } from '../../kit/tools.js'

const TAU = Math.PI * 2, SEA = LAYOUT.sea, pick = a => a[Math.floor(Math.random() * a.length)]
const cs = Math.cos(W.turn), sn = Math.sin(W.turn)
const at = (u, v, f = 0) => ({ x: W.x + cs * u + sn * v, z: W.z - sn * u + cs * v, turn: W.turn + f })
const WALK = [[0, -17.5], [0.5, -12], [-2.2, -7], [1.2, -2], [0, 3.2]].map(([u, v]) => at(u, v)), HUT = at(0, 4.6), MAT = at(6.2, -14.2)

export function makeWetland({ scene, grain, world, bits }) {
  const group = new T.Group(); scene.add(group)
  const draw = rng('wetland'), K = new Kit(), wood = 0xa8804e, TOP = SEA + 0.34
  // ---- 栈道 ----
  const y0 = islandY(WALK[0].x, WALK[0].z) + 0.03
  WALK.forEach((b, i) => {
    if (!i) return; const a = WALK[i - 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), turn = Math.atan2(dx, dz), yy = t => i === 1 ? y0 + (TOP - y0) * Math.min(1, t * 1.6) : TOP
    for (let d = 0.1; d < L + 0.3; d += 0.24) { const t = d / L; K.put(G.box, shade(wood, 0.82 + 0.3 * draw()), a.x + dx * t, yy(t) - 0.03, a.z + dz * t, 1.15, 0.05, 0.21, turn) }
    for (let d = 0.4; d < L; d += 1.3) for (const s of [-1, 1]) { const t = d / L, x = a.x + dx * t + dz / L * s * 0.56, z = a.z + dz * t - dx / L * s * 0.56; K.put(G.cyl8, 0x6a4a2c, x, yy(t) - 0.22, z, 0.045, 0.95, 0.045) }
    for (const s of [-1, 1]) { const o = [dz / L * s * 0.56, -dx / L * s * 0.56]; for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, e = t => [a.x + dx * t + o[0], yy(t) + 0.24 - 0.05 * Math.sin((t * 6 % 1) * Math.PI), a.z + dz * t + o[1]]; K.beam(0xc8b088, e(t0), e(t1), 0.014) } }
    world.decks.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, half: 0.6, y: t => yy(t) })
  })
  // ---- 观鸟亭：圆木台、草顶、长凳、一支木头望远镜 ----
  K.put(G.cyl, wood, HUT.x, TOP - 0.05, HUT.z, 1.9, 0.1, 1.9); world.decks.push({ x: HUT.x, z: HUT.z, r: 1.9, top: TOP })
  for (let i = 0; i < 8; i++) { const a = W.turn + Math.PI + (i + 0.5) / 8 * TAU, x = HUT.x + Math.sin(a) * 1.62, z = HUT.z + Math.cos(a) * 1.62; K.beam(0x7a5632, [x, SEA - 0.5, z], [x, TOP + 1.45, z], 0.055); if (i !== 0 && i !== 7) { const b = a + TAU / 8; if (i < 6 + 1) K.beam(0x8a6238, [x, TOP + 0.36, z], [HUT.x + Math.sin(b) * 1.62, TOP + 0.36, HUT.z + Math.cos(b) * 1.62], 0.03) } }
  { const n = 90; for (let ring = 0; ring < 5; ring++) for (let i = 0; i < n - ring * 14; i++) { const a = i / (n - ring * 14) * TAU + ring, r = 2.25 - ring * 0.46, y = TOP + 1.32 + ring * 0.24; K.beam(shade(0xcaa860, 0.78 + 0.34 * draw()), [HUT.x + Math.sin(a) * r, y - 0.08 * draw(), HUT.z + Math.cos(a) * r], [HUT.x + Math.sin(a) * Math.max(0.02, r - 0.62), y + 0.36, HUT.z + Math.cos(a) * Math.max(0.02, r - 0.62)], 0.05) } K.put(G.ball, 0x9a7a3e, HUT.x, TOP + 2.72, HUT.z, 0.14, 0.12, 0.14) }
  const seats = [-0.75, 0, 0.75].map(o => { const a = W.turn + o; return { x: HUT.x + Math.sin(a) * 1.05, z: HUT.z + Math.cos(a) * 1.05, y: TOP + 0.22, turn: a } }); for (const s of seats) { K.put(G.box, 0xb08850, s.x, TOP + 0.19, s.z, 0.78, 0.05, 0.3, s.turn); for (const o of [-0.3, 0.3]) K.put(G.box, 0x8a6238, s.x + Math.cos(s.turn) * o, TOP + 0.08, s.z - Math.sin(s.turn) * o, 0.06, 0.18, 0.24, s.turn) }
  // ---- 空地上的草席、小暖炉、果盘 ----
  const my = islandY(MAT.x, MAT.z)
  K.put(new T.CylinderGeometry(1, 1, 1, 48), 0xd8c48a, MAT.x, my + 0.045, MAT.z, 1.7, 0.06, 1.7); for (let i = 1; i < 6; i++) K.put(new T.TorusGeometry(1.7 * i / 5.4, 0.012, 4, 40), 0xb89c5e, MAT.x, my + 0.076, MAT.z, 1, 1, 1, 0, Math.PI / 2)
  K.put(G.cyl, 0x8a5a34, MAT.x, my + 0.09, MAT.z, 0.22, 0.04, 0.22); for (let i = 0; i < 6; i++) K.put(G.ball, [0xf2a03a, 0xe8503a, 0x9ab84a][i % 3], MAT.x + Math.sin(i) * 0.1, my + 0.14, MAT.z + Math.cos(i) * 0.1, 0.05)
  world.decks.push({ x: MAT.x, z: MAT.z, r: 1.7, top: my + 0.075 })
  const still = K.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'walls')); group.add(still)

  // ---- 芦苇：一丛九根，秆、长叶、穗。会成片地随风倒 ----
  const free = (x, z, pad) => { for (let i = 1; i < WALK.length; i++) { const a = WALK[i - 1], b = WALK[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < pad) return false } const mv = (x - MAT.x) * sn + (z - MAT.z) * cs, mu = (x - MAT.x) * cs - (z - MAT.z) * sn; if (mv > -1 && mv < 16 && Math.abs(mu) < 2.6 + mv * 0.2) return false; return Math.hypot(x - HUT.x, z - HUT.z) > 2.3 && Math.hypot(x - MAT.x, z - MAT.z) > 2.6 && !((x - HUT.x) * sn + (z - HUT.z) * cs > 0 && Math.abs((x - HUT.x) * cs - (z - HUT.z) * sn) < 3.2) }
  const open = (x, z, pad) => { for (let i = 1; i < WALK.length; i++) { const a = WALK[i - 1], b = WALK[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < pad) return false } return Math.hypot(x - HUT.x, z - HUT.z) > 2.5 && Math.hypot(x - MAT.x, z - MAT.z) > 2.8 }
  const clump = plume => {
    const P = [], N = [], C = [], S = [], I = [], d = rng('reed')
    const v = (x, y, z, c, w, p) => { P.push(x, y, z); N.push(x * 0.4, 0.9, z * 0.4); C.push(c[0], c[1], c[2]); S.push(w, p); return P.length / 3 - 1 }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.04 + 0.16 * Math.sqrt(i / 9), x0 = Math.sin(a) * r, z0 = Math.cos(a) * r, h = 1.0 + 0.55 * d(), lx = Math.sin(a) * 0.13, lz = Math.cos(a) * 0.13, p = d() * 1.2, g = 0.8 + 0.3 * d(), Q = t => [x0 + lx * t * t, h * t, z0 + lz * t * t]
      if (!plume) {
        for (let k = 0; k < 4; k++) { const t0 = k / 4, t1 = (k + 1) / 4, q0 = Q(t0), q1 = Q(t1), w = 0.009, c = [g * 0.8, g * 0.86, g * 0.7], j = v(q0[0] - w, q0[1], q0[2], c, 3 * t0 * t0, p); v(q0[0] + w, q0[1], q0[2] + w, c, 3 * t0 * t0, p); v(q1[0] - w, q1[1], q1[2], c, 3 * t1 * t1, p); v(q1[0] + w, q1[1], q1[2] + w, c, 3 * t1 * t1, p); I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) }
        for (let k = 0; k < 5; k++) { const t = 0.2 + k * 0.15, q = Q(t), b = a + k * 2.2, l = 0.4 - 0.03 * k, w = 0.017, w0 = 3 * t * t, pts = [0, 0.4, 0.75, 1].map(u => [q[0] + Math.sin(b) * l * u * 0.8, q[1] + l * (0.75 * u - 0.75 * u * u), q[2] + Math.cos(b) * l * u * 0.8]); const c = [g * (0.86 + 0.04 * k), g, g * 0.72]; for (let m = 0; m < 3; m++) { const wa = w * (1 - m * 0.3), wb = w * (1 - (m + 1) * 0.33), j = v(pts[m][0] + Math.cos(b) * wa, pts[m][1], pts[m][2] - Math.sin(b) * wa, c, w0 + m * 0.4, p); v(pts[m][0] - Math.cos(b) * wa, pts[m][1], pts[m][2] + Math.sin(b) * wa, c, w0 + m * 0.4, p); v(pts[m + 1][0] + Math.cos(b) * wb, pts[m + 1][1], pts[m + 1][2] - Math.sin(b) * wb, c, w0 + m * 0.4 + 0.4, p); v(pts[m + 1][0] - Math.cos(b) * wb, pts[m + 1][1], pts[m + 1][2] + Math.sin(b) * wb, c, w0 + m * 0.4 + 0.4, p); I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) } }
      } else if (i % 3 !== 2) {
        // 苇花：一根弯弯的轴，两边垂下来一缕缕细绒，整把往一边倒
        const q = Q(1), side = a + 0.6, ax = u => [q[0] + Math.sin(side) * 0.16 * u * u, q[1] - 0.05 + 0.34 * u - 0.1 * u * u, q[2] + Math.cos(side) * 0.16 * u * u]
        for (let k = 0; k < 40; k++) { const u = (k + d()) / 40, b = side + (d() - 0.5) * 3.6, len = (0.06 + 0.1 * Math.sin((u * 0.75 + 0.2) * Math.PI)) * (0.8 + 0.4 * d()), o = ax(u), tone = 0.8 + 0.22 * d(), c = [tone, tone * 0.97, tone * 0.93], w = 3.2 + u, wd = 0.0075, sx = Math.sin(b), cz = Math.cos(b), m1 = [o[0] + sx * len * 0.6, o[1] + len * 0.32, o[2] + cz * len * 0.6], e = [o[0] + sx * len, o[1] - len * 0.35, o[2] + cz * len], j = v(...o, c, w, p); v(m1[0] + cz * wd, m1[1], m1[2] - sx * wd, c, w + 0.1, p); v(m1[0] - cz * wd, m1[1] - 0.004, m1[2] + sx * wd, c, w + 0.1, p); v(...e, c, w + 0.3, p); I.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(S, 2)); g.setIndex(I); return g
  }
  const spots = []
  for (let i = 0; i < 9000 && spots.length < 1300; i++) {
    const a = draw() * TAU, r = (W.size + 1.5) * Math.sqrt(draw()), x = W.x + Math.sin(a) * r, z = W.z + Math.cos(a) * r, y = islandY(x, z), k = wetlandK(x, z)
    if (k < 0.05 || y < SEA - 0.2 || Math.hypot(x, z) > coastR(x, z) + 1 || !free(x, z, 1.05)) continue
    const dense = 0.5 + 0.5 * Math.sin(x * 0.45 + 2) * Math.cos(z * 0.38); if (draw() > dense * 1.5) continue
    spots.push([x, y - 0.04, z, 0.75 + 0.5 * draw() * (0.6 + dense), draw() * TAU])
  }
  const reedMat = swayMaterial(grain, 'leaf'), tuftMat = swayMaterial(grain, 'leaf'), m = new T.Matrix4(), q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), p3 = new T.Vector3(), s3 = new T.Vector3()
  const reeds = new T.InstancedMesh(clump(false), reedMat, spots.length), plumes = new T.InstancedMesh(clump(true), tuftMat, spots.length)
  spots.forEach(([x, y, z, s, a], i) => { m.compose(p3.set(x, y, z), q.setFromAxisAngle(UP, a), s3.setScalar(s)); reeds.setMatrixAt(i, m); plumes.setMatrixAt(i, m) }); reeds.castShadow = plumes.castShadow = true; reeds.receiveShadow = true; group.add(reeds, plumes)

  // ---- 歇脚的候鸟：鹤、鹭、雁、鸭 ----
  const flock = [], wading = (x, z) => { const y = islandY(x, z); return y < SEA + 0.03 && y > SEA - 0.26 && wetlandK(x, z) > 0.4 }
  const KIND = [['crane', 7, 1.35], ['egret', 5, 1.25], ['goose', 16, 1.15], ['duck', 10, 1.05]]
  for (const [kind, n, s] of KIND) for (let k = 0, made = 0; k < 900 && made < n; k++) {
    const a = draw() * TAU, r = W.size * 0.9 * Math.sqrt(draw()), fv = 4 + draw() * 13, fu = (draw() - 0.5) * (4 + fv * 0.4), front = k % 2, x = front ? MAT.x + cs * fu + sn * fv : W.x + Math.sin(a) * r, z = front ? MAT.z - sn * fu + cs * fv : W.z + Math.cos(a) * r; if (!open(x, z, 1.5) || !(kind === 'goose' || kind === 'duck' ? islandY(x, z) < SEA + 0.1 : wading(x, z)) || flock.some(b => Math.hypot(b.x - x, b.z - z) < 1)) continue
    const b = standBird(kind); b.scale.setScalar(s); group.add(b); flock.push({ kind, m: b, x, z, hx: x, hz: z, a: draw() * TAU, t: draw() * 9, gx: x, gz: z, s, shy: 0, ph: draw() * 6 }); made++
  }
  // ---- 天上的雁阵和鹤：成群飞过 ----
  const V = [], mk = (kind, n, s) => { const L = Array.from({ length: n }, (_, i) => { const b = oneBird(kind); b.scale.setScalar(s); b.visible = false; group.add(b); return { b, row: Math.ceil(i / 2), side: i % 2 ? 1 : -1 } }); V.push({ kind, L, t: -1, dir: 0, h: 9, off: 0 }) }
  mk('goose', 13, 1.7); mk('goose', 9, 1.7); mk('crane', 7, 1.7)
  let nextV = 4
  const ahead = (p, d) => { const c = eye ? eye() : p, D = Math.hypot(p.x - c.x, p.z - c.z) || 1; return { x: p.x + (p.x - c.x) / D * d, z: p.z + (p.z - c.z) / D * d } }
  /** 马上飞过来一队。 */
  function pass(i, near, low) { const F = V[i], c = eye ? eye() : null; F.t = 0; F.dir = (c ? Math.atan2(near.x - c.x, near.z - c.z) : W.turn) + Math.PI * 0.5 + (Math.random() - 0.5) * 0.7 + (Math.random() < 0.5 ? Math.PI : 0); F.h = low ?? 8 + Math.random() * 4; F.cx = near.x; F.cz = near.z; F.y0 = islandY(near.x, near.z); F.off = (Math.random() - 0.5) * 8; return F }
  // ---- 蜻蜓和萤火虫 ----
  const FN = 46, fp = new Float32Array(FN * 3), fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3)); const fm = new T.PointsMaterial({ map: glowTexture(), color: 0xe8ff8a, size: 10, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), flies = new T.Points(fg, fm); flies.frustumCulled = false; group.add(flies)
  const fs = Array.from({ length: FN }, () => { const a = draw() * TAU, r = W.size * Math.sqrt(draw()); return [W.x + Math.sin(a) * r, SEA + 0.4 + draw() * 1.1, W.z + Math.cos(a) * r, draw() * TAU] })

  // 走进芦苇里，身边和镜头前面的苇子往两边让开，看得见路
  const parted = new Set(); let eye = null
  const put = (i, k) => { const [x, y, z, s, a] = spots[i], h = s * (C1[season] || [0, 1])[1]; m.compose(p3.set(x, y, z), q.setFromAxisAngle(UP, a), s3.set(s, h * k, s)); reeds.setMatrixAt(i, m); if (k < 1) m.compose(p3, q, s3.set(s * k * k, h * k, s * k * k)); plumes.setMatrixAt(i, m) }
  function part(me) {
    const c = eye ? eye() : me, dx = c.x - me.x, dz = c.z - me.z, L2 = dx * dx + dz * dz || 1; let dirty = false
    for (let i = 0; i < spots.length; i++) { const x = spots[i][0] - me.x, z = spots[i][2] - me.z; let k = 1; if (me.on && x * x + z * z < 36) { const u = Math.max(0, Math.min(1.12, (x * dx + z * dz) / L2)), d = Math.hypot(x - dx * u, z - dz * u); const e = Math.max(0, Math.min(1, (d - 0.35 - 0.3 * u) / 0.75)); k = 0.16 + 0.84 * e * e * (3 - 2 * e) } if (k < 0.999) { put(i, k); parted.add(i); dirty = true } else if (parted.has(i)) { put(i, 1); parted.delete(i); dirty = true } }
    if (dirty) reeds.instanceMatrix.needsUpdate = plumes.instanceMatrix.needsUpdate = true
  }
  let t = 0, season = null
  const out = { group, at, W, HUT, MAT, seats, walk: WALK, flock, V, pass, meshes: [still], solids: [still], call: null, look: f => { eye = f }, dry: { x: HUT.x, z: HUT.z, r: 1.85, top: TOP + 1.3, what: '观鸟亭' } }
  const C1 = { spring: [0xa2c85a, 0.55], summer: [0x6f9a3e, 0.9], autumn: [0xd0a85a, 1], winter: [0xc8b48a, 0.95] }, C2 = { spring: [0xb8a880, 0.001], summer: [0xa88a90, 0.75], autumn: [0xfff8ee, 1.25], winter: [0xe8e0d0, 0.95] }
  out.update = (dt, night, s, me, focus, ppu) => {
    t += dt
    if (s !== season) { season = s; reedMat.color.set(C1[s][0]); tuftMat.color.set(C2[s][0]); reeds.scale.y = 1; plumes.visible = s !== 'spring'; spots.forEach(([x, y, z, k, a], i) => { m.compose(p3.set(x, y, z), q.setFromAxisAngle(UP, a), s3.set(k, k * C1[s][1], k)); reeds.setMatrixAt(i, m); m.compose(p3, q, s3.set(k, k * C1[s][1], k)); plumes.setMatrixAt(i, m) }); reeds.instanceMatrix.needsUpdate = plumes.instanceMatrix.needsUpdate = true }
    reeds.visible = plumes.visible = true; plumes.visible = s !== 'spring'; if (Math.hypot(focus.x - W.x, focus.z - W.z) > 85 && me.on) reeds.visible = plumes.visible = false
    const here = Math.hypot(focus.x - W.x, focus.z - W.z) < 60
    if (here) part(me)
    // 候鸟：秋天最多，冬天和春天有一些，夏天只有白鹭和鸭
    for (const b of flock) {
      const on = here && (s === 'autumn' || (s === 'summer' ? b.kind === 'egret' || b.kind === 'duck' : b.kind !== 'goose' || b.ph < 2.5)); b.m.visible = on; if (!on) continue
      const d = me.on ? Math.hypot(me.x - b.x, me.z - b.z) : 99; b.t -= dt
      if (b.t < 0) { b.t = 3 + Math.random() * 7; const a = Math.random() * TAU, r = Math.random() * 1.6, x = b.hx + Math.sin(a) * r, z = b.hz + Math.cos(a) * r; if (open(x, z, 1.2) && islandY(x, z) < SEA + 0.08) { b.gx = x; b.gz = z } }
      // Punch 走近了，它们不飞走，只慢慢让开两步，歪头看看他
      if (d < 1.1) { const a = Math.atan2(b.x - me.x, b.z - me.z); b.gx = b.x + Math.sin(a) * 0.7; b.gz = b.z + Math.cos(a) * 0.7; b.t = 2 }
      const dx = b.gx - b.x, dz = b.gz - b.z, D = Math.hypot(dx, dz), v = b.kind === 'crane' || b.kind === 'egret' ? 0.22 : 0.3; if (D > 0.05) { b.x += dx / D * v * dt; b.z += dz / D * v * dt; const g = ((Math.atan2(dx, dz) - b.a) % TAU + TAU + Math.PI) % TAU - Math.PI; b.a += g * Math.min(1, dt * 2.5) } else if (d < 3) { const g = ((Math.atan2(me.x - b.x, me.z - b.z) - b.a) % TAU + TAU + Math.PI) % TAU - Math.PI; b.a += g * Math.min(1, dt) }
      const gy = islandY(b.x, b.z), swim = b.kind === 'goose' || b.kind === 'duck', y = swim && gy < SEA - 0.06 ? SEA - 0.07 * b.s + 0.012 * Math.sin(t * 2 + b.ph) : gy
      const peck = Math.max(0, Math.sin(t * 0.5 + b.ph * 3) - 0.86) / 0.14; b.m.position.set(b.x, y, b.z); b.m.rotation.set(swim ? 0 : peck * 0.5, b.a, 0.02 * Math.sin(t * 5 + b.ph) * (D > 0.05 ? 1 : 0), 'YXZ')
    }
    // 雁阵
    nextV -= dt; const many = s === 'autumn' ? 1 : s === 'spring' ? 0.5 : 0
    if (nextV < 0) { nextV = (s === 'autumn' ? 16 : 34) + Math.random() * 14; if (many && night < 0.85) { const i = Math.floor(Math.random() * 3); if (V[i].t < 0) { pass(i, me.on ? ahead(me, 15) : { x: focus.x, z: focus.z }, me.on ? 6 + Math.random() * 2.5 : 14); if (here || Math.random() < 0.7) out.call?.(V[i].kind) } } }
    for (const F of V) {
      if (F.t < 0) continue; F.t += dt; const u = -34 + F.t * 3.6, dx = Math.sin(F.dir), dz = Math.cos(F.dir); if (u > 46) { F.t = -1; for (const o of F.L) o.b.visible = false; continue }
      F.L.forEach((o, i) => { const a = u - o.row * 1.15, w = o.row * o.side * 1.0 + F.off + 0.25 * Math.sin(t * 0.7 + i); o.b.visible = true; o.b.position.set(F.cx + dx * a + dz * w, F.y0 + F.h + 0.22 * Math.sin(t * 1.1 + i * 0.8), F.cz + dz * a - dx * w); o.b.rotation.set(0, F.dir, 0.06 * Math.sin(t + i)); o.b.userData.flap(0.12 + 0.55 * Math.sin(t * (F.kind === 'crane' ? 3.4 : 5) - i * 0.5)) })
    }
    const lit = s === 'summer' ? night : 0; flies.visible = lit > 0.1 && here; if (flies.visible) { fm.opacity = 0.9 * lit; fm.size = Math.max(4, 0.16 * ppu); fs.forEach(([x, y, z, p], i) => { const on = Math.max(0, Math.sin(t * 1.3 + p * 5)); fp[i * 3] = x + 0.7 * Math.sin(t * 0.3 + p); fp[i * 3 + 1] = on > 0.05 ? y + 0.25 * Math.sin(t * 0.5 + p * 2) : -99; fp[i * 3 + 2] = z + 0.7 * Math.cos(t * 0.27 + p * 3) }); fg.attributes.position.needsUpdate = true }
  }
  return out
}

/** 在湿地能做的事：坐在空地上看长空、在亭子里看鸟、折一支芦苇。 */
export function wetlandPlay({ wet: A, me, ui, bits, world, act, herd, clock }) {
  const { wait } = me, S = { season: 'spring', night: 0 }
  function* skyWatch() {
    const M = A.MAT, a = M.turn; yield* me.walkTo(M.x - Math.sin(a) * 0.75, M.z - Math.cos(a) * 0.75); me.turn = a; me.play('sit')
    // 朋友们围过来坐成一排
    const pals = herd.pals, seat = [[-0.75, -0.55], [0.75, -0.5], [1.3, 0.1]]; for (const p of pals) p.busy = true
    const c = Math.cos(a), s = Math.sin(a), goal = seat.map(([u, v]) => ({ x: M.x + c * u + s * v, z: M.z - s * u + c * v }))
    try {
      me.shot = { yaw: a + Math.PI - 0.35, pitch: 0.02, dist: 3.6, lift: 0.1 }; me.say(S.night > 0.6 ? '躺下来，今晚的天好高。' : '过来坐，这里能看见整片天。', 3)
      const L = S.night > 0.6 ? ['那颗最亮的，是奥兰的。', '风从芦苇那边来。', '流星！……我许好了，不告诉你。', '再坐一小会儿。'] : { spring: ['它们回来啦！', '飞了那么远，累不累？', '水边的草都醒了。'], summer: ['蜻蜓飞得好低，要下雨了。', '云走得好慢。', '嘘……青蛙在听我们说话。'], autumn: ['一个"人"字！', '最前面那只最累，它们会轮流。', '明年春天，还来这里找我们呀。', '天好高。谢谢你，秋天。'], winter: ['大雁都去南边了。', '呼——你看，白白的气。', '安静得能听见雪落下来。'] }[S.season]
      let t = 0, n = 0
      while (t < 62) {
        const dt = yield; t += dt; me.play(t % 14 < 9 ? 'look_up' : 'sit', 0.7)
        pals.forEach((p, i) => { const g = goal[i]; p.y = world.ground(p.x, p.z, p.y + 0.4); if (!p.sat && Math.hypot(p.x - g.x, p.z - g.z) < 12) { if (p.go(g.x, g.z, 1.4, dt)) p.sat = true; else p.play('run', 1.5) } else if (p.sat) { p.face(M.x + s * 9, M.z + c * 9, dt, 4); p.play((t + i * 3) % 12 < 8 ? 'look_up' : 'sit', 0.6) } })
        if ((S.season === 'autumn' || S.season === 'spring') && S.night < 0.85 && Math.floor(t / 12) !== Math.floor((t - dt) / 12)) { const i = Math.floor(t / 12) % 3; if (A.V[i].t < 0) { A.pass(i, { x: M.x + s * 17, z: M.z + c * 17 }, 5.8 + Math.random() * 1.6); A.call?.(A.V[i].kind) } }
        if (t > 4 + n * 11 && n < L.length) { const who = n % 3 === 2 ? pals[n % pals.length] : me; who.say(L[n++], 4.5) }
      }
    } finally { for (const p of pals) { p.busy = false; p.sat = false } }
    me.play('cheer'); me.say('明天还来。', 2.4); yield* wait(1.6)
  }
  function* birdWatch() {
    const s = A.seats[0]; yield* me.walkTo(s.x - Math.sin(s.turn) * 0.45, s.z - Math.cos(s.turn) * 0.45); yield* me.hop(s.x, s.z, s.y, 0.15); me.ride = true; me.turn = s.turn; me.shot = { yaw: s.turn + Math.PI + 0.5, pitch: 0.16, dist: 3.2, lift: 0.15 }
    const seen = { crane: '丹顶鹤，头上戴着一顶小红帽。', egret: '白鹭！腿细得像芦苇。', goose: '大雁在打瞌睡，有一只负责站岗。', duck: '小鸭子屁股朝天，在找吃的。' }, on = [...new Set(A.flock.filter(b => b.m.visible).map(b => b.kind))]
    try { me.play('sit'); me.say('嘘……小声一点。', 2.8); let t = 0, n = 0; while (t < 8 + on.length * 8) { t += yield; if (t > 4 + n * 8 && n < on.length) me.say(seen[on[n++]], 4.5); me.play(t % 10 < 7 ? 'sit' : 'look_up', 0.6) } if (!on.length) { me.say('今天它们都出门了。', 3); yield* wait(2.5) } } finally { me.ride = false }
    yield* me.hop(s.x - Math.sin(s.turn) * 0.5, s.z - Math.cos(s.turn) * 0.5, undefined, 0.15)
  }
  function* pluck() {
    me.play('groom', 1.3); yield* wait(1.2); const K = new Kit(); K.beam(0xc8a860, [0, -0.1, 0], [0, 0.34, 0.03], 0.007); for (let i = 0; i < 12; i++) K.put(G.ball, shade(0xf6eedc, 0.85 + 0.2 * ((i * 0.618) % 1)), Math.sin(i * 2.4) * 0.016, 0.3 + i * 0.011, 0.03 + Math.cos(i * 2.4) * 0.016 + i * 0.002, 0.016, 0.022, 0.016)
    me.give(K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))); me.play('wave', 1.3); me.say(S.season === 'autumn' || S.season === 'winter' ? '呼——飞吧！' : '一支绿旗子！', 2.6); yield* wait(0.8)
    for (let i = 0; i < 5; i++) { bits.burst(me.x + Math.sin(me.turn) * 0.2, me.y + 0.7, me.z + Math.cos(me.turn) * 0.2, { kind: 'dust', n: 5, color: 0xfffaf0, speed: 0.9, up: 1.2, size: 0.05, floor: me.y }); yield* wait(0.4) } me.say(pick(['像小雪一样。', '它们会去别的地方，长出新的芦苇。']), 3); yield* wait(2); me.give(null)
  }
  function offers(near) {
    const L = []; if (Math.hypot(me.x - A.W.x, me.z - A.W.z) > 22) return L
    if (near(A.MAT, 2.2)) L.push(act('sky', '坐下来看长空', skyWatch))
    if (near(A.HUT, 1.9)) L.push(act('watch', '在亭子里看鸟', birdWatch))
    if (Math.hypot(me.x - A.W.x, me.z - A.W.z) < 16 && L.length < 2 && S.season !== 'spring') L.push(act('reed', '折一支芦苇', pluck))
    return L
  }
  const M = A.MAT, e = { x: M.x - Math.sin(M.turn) * 1, z: M.z - Math.cos(M.turn) * 1 }
  return { offers, trips: [['候鸟湿地', { ...e, turn: M.turn }]], sync: (s, n) => { S.season = s; S.night = n } }
}
