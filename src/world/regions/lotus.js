// 荷花荡和小船（第八轮，2026-12-18）：「接天莲叶无穷碧，映日荷花别样红」。
//   码头旁边的海湾浅水里，一大片高高低低的荷叶，高的伸出水面一人多高，中间弯弯曲曲一条水道；
//   夏天满开，春天是刚卷着的小叶，秋天黄了一半、举着莲蓬，冬天只剩几枝残荷。
//   一条乌篷小船停在码头边，船头坐着 Punch，船尾一位戴草帽的船公。船到哪儿，荷叶往两边让开。
// 别的水边（河、湖）种菖蒲、芦苇、香蒲。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { at, DOCK, LAYOUT, LAKES, RIVER_LINES, coastR, placeDist, pathDist } from '../../config/layout.js'
import { islandY } from '../terrain/island.js'
import { strawHat } from '../../gameplay/stages.js'

const TAU = Math.PI * 2, SEA = LAYOUT.sea
export const BAY = { ...at(-0.5, 95), r: 17 }
const DIR = { x: Math.sin(DOCK.turn), z: Math.cos(DOCK.turn) }, START = coastR(DOCK.x, DOCK.z) - 3
const mooring = { x: DIR.x * (START + 8.6) - DIR.z * 1.35, z: DIR.z * (START + 8.6) + DIR.x * 1.35 }
// 水道：从码头弯进荷花荡，再绕出来
const LANE = []
for (let k = 0; k <= 60; k++) { const t = k / 60, a = t * 5.2 - 0.6, r = BAY.r * (1 - 0.55 * t); const ex = { x: BAY.x + Math.sin(a + DOCK.turn + 1.2) * r, z: BAY.z + Math.cos(a + DOCK.turn + 1.2) * r }; LANE.push(ex) }
const laneD = (x, z) => { let d = 99; for (const p of LANE) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d }

export function makeLotus({ scene, grain, cast, world, bits }) {
  const draw = rng('lotus-8'), group = new T.Group(); scene.add(group)
  // ---------- 荷叶 ----------
  const leafGeo = (() => {
    const g = new T.CircleGeometry(1, 22), P = g.attributes.position, col = []
    g.rotateX(-Math.PI / 2)
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z); P.setY(i, 0.2 * r * r + 0.05 * Math.sin(a * 6) * r); const k = i ? 0.82 + 0.16 * (Math.round(a * 22 / TAU) % 2) : 1.35; col.push(k, k, k) }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g
  })()
  const stemGeo = new T.CylinderGeometry(0.022, 0.03, 1, 5); stemGeo.translate(0, -0.5, 0)
  const pads = [], blooms = []
  const wetAt = (x, z) => Math.hypot(x, z) < 113 && Math.hypot(x, z) > coastR(x, z) - 4 && islandY(x, z) < SEA - 0.25
  for (let k = 0; k < 9000 && pads.length < 1600; k++) {
    const a = draw() * TAU, r = BAY.r * Math.sqrt(draw()) * 1.06, x = BAY.x + Math.sin(a) * r, z = BAY.z + Math.cos(a) * r
    if (!wetAt(x, z) || laneD(x, z) < 1.25 || Math.hypot(x - mooring.x, z - mooring.z) < 4) continue
    const patch = 0.5 + 0.5 * Math.sin(x * 0.5) * Math.cos(z * 0.44); if (draw() > 0.45 + 0.6 * patch) continue
    const tall = draw() < 0.68, h = tall ? 0.28 + 0.95 * draw() * (0.5 + 0.5 * patch) : 0.03
    pads.push({ x, z, h, s: 0.42 + 0.42 * draw(), a: draw() * TAU, tx: (draw() - 0.5) * 0.35, tz: (draw() - 0.5) * 0.35, ph: draw() * 6, dip: 0, y: SEA })
    if (draw() < 0.3) blooms.push({ x: x + 0.3, z: z + 0.24, h: h + 0.16 + 0.35 * draw(), s: 0.95 + 0.5 * draw(), kind: draw() < 0.52 ? 0 : draw() < 0.5 ? 1 : 2, pink: draw(), ph: draw() * 6, y: SEA })
  }
  // 岛里的镜湖上也立起高高的荷叶
  for (const L of LAKES) for (let k = 0, n = 0; k < 700 && n < L.rx * L.rz * 1.7; k++) {
    const a = draw() * TAU, r = 0.62 + 0.36 * draw(), u = Math.cos(a) * L.rx * r, v = Math.sin(a) * L.rz * r, x = L.x + Math.cos(L.turn) * u + Math.sin(L.turn) * v, z = L.z - Math.sin(L.turn) * u + Math.cos(L.turn) * v
    if (L.pool && k % 3) continue
    if (Math.sin(a * 2 + L.rx) < -0.2 || islandY(x, z) > L.level - 0.05 || pathDist(x, z) < 1.6) continue
    const h = 0.12 + 0.55 * draw(); n++
    pads.push({ x, z, h, s: 0.28 + 0.26 * draw(), a: draw() * TAU, tx: (draw() - 0.5) * 0.35, tz: (draw() - 0.5) * 0.35, ph: draw() * 6, dip: 0, y: L.level })
    if (draw() < 0.35) blooms.push({ x: x + 0.2, z: z + 0.18, h: h + 0.15 + 0.2 * draw(), s: 0.8 + 0.3 * draw(), kind: draw() < 0.6 ? 0 : draw() < 0.5 ? 1 : 2, pink: draw(), ph: draw() * 6, y: L.level })
  }
  const padMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x0e2a10 }), 'leaf')
  const leaf = new T.InstancedMesh(leafGeo, padMat, pads.length), stem = new T.InstancedMesh(stemGeo, grain.apply(new T.MeshLambertMaterial({ color: 0x5f8a3e }), 'leaf'), pads.length + blooms.length)
  for (const m of [leaf, stem]) { m.castShadow = m === leaf; m.receiveShadow = true; m.frustumCulled = false; group.add(m) }
  // ---------- 荷花、花苞、莲蓬 ----------
  const petal = (K, a, out, y, w, l, tilt, c) => K.put(G.ball, c, Math.sin(a) * out, y, Math.cos(a) * out, w, l, 0.018, a, tilt)
  const flower = new Kit(); for (let i = 0; i < 9; i++) petal(flower, i / 9 * TAU, 0.085, 0.07, 0.048, 0.105, 0.95, i % 2 ? 1 : 0.94); for (let i = 0; i < 7; i++) petal(flower, i / 7 * TAU + 0.3, 0.05, 0.095, 0.042, 0.1, 0.45, 1.08); flower.put(G.cyl, 0xf6d860, 0, 0.07, 0, 0.034, 0.04, 0.034)
  const bud = new Kit(); bud.put(G.ball, 1, 0, 0.08, 0, 0.048, 0.1, 0.048); bud.put(G.cone, 1.1, 0, 0.17, 0, 0.026, 0.06, 0.026)
  const pod = new Kit(); pod.put(new T.CylinderGeometry(1, 0.35, 1, 14), 0x9ab84a, 0, 0.03, 0, 0.07, 0.07, 0.07); for (let i = 0; i < 7; i++) pod.put(G.ball, 0x4f7a2e, i ? Math.sin(i / 6 * TAU) * 0.042 : 0, 0.068, i ? Math.cos(i / 6 * TAU) * 0.042 : 0, 0.011)
  const kinds = [flower, bud, pod].map((K, k) => { const list = blooms.filter(b => b.kind === k), m = new T.InstancedMesh(K.mesh(null).geometry, grain.apply(new T.MeshLambertMaterial({ vertexColors: true, emissive: k === 2 ? 0 : 0x50101c, emissiveIntensity: 0.5 }), 'leaf'), list.length); m.castShadow = true; m.frustumCulled = false; list.forEach((b, i) => m.setColorAt(i, new T.Color(k === 2 ? 0xffffff : b.pink < 0.2 ? 0xfff4f2 : b.pink < 0.6 ? 0xf890ae : 0xee5a86))); group.add(m); return { m, list } })

  const mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0)
  let look = { k: 1, h: 1 }, season = null, t = 0
  function writePad(i) {
    const p = pads[i], h = p.h * look.h, s = p.s * look.k * (look.thin && i % look.thin ? 0 : 1), sway = 0.05 * Math.sin(t * 1.1 + p.ph) * (p.h > 0.1 ? 1 : 0.2), y = p.y + Math.max(0.03, h - p.dip * (h + 0.1))
    const dx = p.dx || 0, dz = p.dz || 0
    leaf.setMatrixAt(i, mt.compose(v.set(p.x + dx + sway, y, p.z + dz), q.setFromEuler(e.set(p.h > 0.1 ? p.tx + look.droop : 0, p.a, p.h > 0.1 ? p.tz + sway : 0)), s3.set(s, s, s)))
    const L = y - p.y + 0.35; stem.setMatrixAt(i, mt.compose(v.set(p.x + dx + sway, y, p.z + dz), q.identity(), s3.set(p.h > 0.1 && s ? 1 : 0, L, p.h > 0.1 && s ? 1 : 0)))
  }
  function writeBlooms() {
    let n = pads.length
    for (const [k, { m, list }] of kinds.entries()) list.forEach((b, i) => { const on = look.bloom[k] > (i * 0.618 % 1) ? b.s : 0, y = b.y + b.h * look.h, sw = 0.04 * Math.sin(t * 1.2 + b.ph); m.setMatrixAt(i, mt.compose(v.set(b.x + sw, y, b.z), q.setFromEuler(e.set(0.12 * Math.sin(b.ph), b.ph, sw)), s3.setScalar(on))); stem.setMatrixAt(n++, mt.compose(v.set(b.x + sw, y, b.z), q.identity(), s3.set(on ? 0.8 : 0, b.h * look.h + 0.3, on ? 0.8 : 0))) })
    for (const { m } of kinds) m.instanceMatrix.needsUpdate = true
  }
  const c = new T.Color()
  function setSeason(key) {
    look = { spring: { k: 0.5, h: 0.4, droop: 0, bloom: [0, 0.35, 0] }, summer: { k: 1, h: 1, droop: 0, bloom: [1, 1, 0.5] }, autumn: { k: 0.9, h: 0.85, droop: 0.18, bloom: [0.06, 0, 1], thin: 0 }, winter: { k: 0.55, h: 0.8, droop: 1.1, bloom: [0, 0, 0.35], thin: 5 } }[key]
    pads.forEach((p, i) => { const j = (i * 0.618) % 1; c.set(key === 'summer' ? [0x3f9a4a, 0x58ae48, 0x2f8a52, 0x76bc50][i % 4] : key === 'spring' ? (i % 3 ? 0x9ad05a : 0xc08a5a) : key === 'autumn' ? [0xb8a03a, 0x8a9a3e, 0xa8742e, 0xd0b048][i % 4] : 0x8a6a48).multiplyScalar(0.85 + 0.3 * j); leaf.setColorAt(i, c); writePad(i) })
    leaf.instanceColor.needsUpdate = leaf.instanceMatrix.needsUpdate = true; writeBlooms(); stem.instanceMatrix.needsUpdate = true
  }

  // ---------- 水边的菖蒲、芦苇、香蒲 ----------
  {
    const reeds = [], K = new Kit(), C = new Kit()
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + 0.02 * i, h = 0.5 + 0.3 * ((i * 0.618) % 1); K.beam(shade(0x7aa84a, 0.85 + 0.05 * (i % 4)), [Math.sin(a) * r * 0.5, 0, Math.cos(a) * r * 0.5], [Math.sin(a) * r * 1.7, h, Math.cos(a) * r * 1.7], 0.012); if (i % 3 === 0) K.put(G.ball, 0x7a4a2a, Math.sin(a) * r * 1.75, h + 0.05, Math.cos(a) * r * 1.75, 0.026, 0.09, 0.026) }
    for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.04 + 0.018 * i, h = 0.35 + 0.2 * ((i * 0.618) % 1); C.beam(shade(0x4f9a4e, 0.9 + 0.05 * (i % 3)), [0, 0, 0], [Math.sin(a) * r * 1.6, h, Math.cos(a) * r * 1.6], 0.014); if (i % 2 === 0) { for (let k = 0; k < 3; k++) C.put(G.ball, i % 4 ? 0x7a6ae0 : 0xf6d84a, Math.sin(a) * r * 1.6 + Math.sin(k * 2.1) * 0.035, h + 0.03, Math.cos(a) * r * 1.6 + Math.cos(k * 2.1) * 0.035, 0.032, 0.018, 0.032) } }
    for (const R of RIVER_LINES) for (let i = 4; i < R.line.length - 4; i += 4) { const p = R.line[i], s = draw() < 0.5 ? 1 : -1, o = p.w + 0.1 + 0.4 * draw(), x = p.x + p.dz * o * s, z = p.z - p.dx * o * s; if (pathDist(x, z) > 1.6 && placeDist(x, z).d > 0.5 && Math.hypot(x, z) > 17 && draw() < 0.6) reeds.push([x, z, draw() < 0.5]) }
    for (const L of LAKES) for (let k = 0; k < 26; k++) { const a = draw() * TAU, u = Math.cos(a) * (L.rx + 0.2), w = Math.sin(a) * (L.rz + 0.2), x = L.x + Math.cos(L.turn) * u + Math.sin(L.turn) * w, z = L.z - Math.sin(L.turn) * u + Math.cos(L.turn) * w; if (pathDist(x, z) > 1.6) reeds.push([x, z, draw() < 0.5]) }
    const mat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'leaf')
    for (const f of [true, false]) { const list = reeds.filter(r => r[2] === f), m = new T.InstancedMesh((f ? K : C).mesh(null).geometry, mat, list.length); list.forEach(([x, z], i) => m.setMatrixAt(i, mt.compose(v.set(x, islandY(x, z) - 0.03, z), q.setFromAxisAngle(UP, i), s3.setScalar(0.8 + 0.6 * ((i * 0.618) % 1))))); m.castShadow = true; group.add(m) }
  }

  // ---------- 乌篷船和船公 ----------
  const boat = { ...mooring, turn: DOCK.turn + Math.PI, speed: 0, home: { ...mooring, turn: DOCK.turn + Math.PI }, sailing: false }
  {
    const K = new Kit(), w = 0x8a5a34
    K.put(G.ball, shade(w, 0.75), 0, 0.02, 0, 0.5, 0.24, 1.5); K.put(G.box, w, 0, 0.16, 0, 0.72, 0.04, 2.1); for (const s of [-1, 1]) { K.beam(shade(w, 1.1), [s * 0.44, 0.2, -0.8], [s * 0.44, 0.2, 0.8], 0.035); K.beam(shade(w, 1.1), [s * 0.44, 0.2, 0.8], [0, 0.32, 1.5], 0.035); K.beam(shade(w, 1.1), [s * 0.44, 0.2, -0.8], [0, 0.3, -1.5], 0.035) }
    const hood = new T.CylinderGeometry(0.46, 0.46, 0.8, 14, 1, true, -Math.PI / 2, Math.PI); hood.rotateX(-Math.PI / 2); const rows = [0x4a3a2c, 0x5a4632, 0x3e3226]
    for (let k = 0; k < 4; k++) K.put(hood, rows[k % 3], 0, 0.2, -0.45 + k * 0.17, 1 + 0.02 * (k % 2), 1.15, 0.24)
    K.put(G.cyl, 0xd8b868, 0, 0.2, 0.72, 0.24, 0.04, 0.24)
    for (let i = 0; i < 5; i++) K.put(G.ball, i % 2 ? 0x9ab84a : 0xf27aa0, -0.24 + 0.02 * i, 0.22 + 0.012 * i, 0.32 + 0.05 * i, 0.045, 0.035, 0.045)
    const mat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'walls'); boat.mesh = K.mesh(mat); boat.mesh.castShadow = boat.mesh.receiveShadow = true; scene.add(boat.mesh)
    const P = new Kit(); P.put(G.cyl8, 0xb8a060, 0, 0.35, 0, 0.018, 2.4, 0.018); boat.pole = P.mesh(new T.MeshLambertMaterial({ vertexColors: true })); scene.add(boat.pole)
    boat.man = cast.hire('macaque-dad', { x: boat.x, z: boat.z, scale: 0.94 }); boat.man.wear(strawHat(), 0.36); boat.man.play('stand')
  }
  // 码头的木板能走
  const d0 = START - 0.3, d1 = START + 12.8; world.decks.push({ ax: DIR.x * d0, az: DIR.z * d0, bx: DIR.x * d1, bz: DIR.z * d1, half: 0.8, y: () => SEA + 0.6 })
  boat.board = { x: DIR.x * (START + 8.6) - DIR.z * 0.4, z: DIR.z * (START + 8.6) + DIR.x * 0.4, turn: DOCK.turn - Math.PI / 2 }
  boat.floor = () => boat.mesh.position.y + 0.19
  /** 船往 (dx, dz) 的方向划；want 0 到 1。碰到岸就停。 */
  boat.row = (dx, dz, want, fast, dt) => {
    if (want > 0.05) { const a = Math.atan2(dx, dz); let g = ((a - boat.turn) % TAU + TAU + Math.PI) % TAU - Math.PI; boat.turn += g * Math.min(1, dt * 1.5) }
    boat.speed += ((want > 0.05 ? (fast ? 3.4 : 1.9) * want : 0) - boat.speed) * Math.min(1, dt * (want > 0.05 ? 1.1 : 0.5))
    const ok = (x, z) => Math.hypot(x, z) < 112 && [0, 1.1, -1.1].every(o => { const X = x + Math.sin(boat.turn) * o, Z = z + Math.cos(boat.turn) * o; return world.water(X, Z) === SEA && islandY(X, Z) < SEA - 0.12 && Math.abs((X - DIR.x * d0) * DIR.z - (Z - DIR.z * d0) * DIR.x) + (X * DIR.x + Z * DIR.z > d1 + 0.4 ? 9 : 0) > 1.05 })
    const nx = boat.x + Math.sin(boat.turn) * boat.speed * dt, nz = boat.z + Math.cos(boat.turn) * boat.speed * dt
    if (ok(nx, nz) || !ok(boat.x, boat.z)) { boat.x = nx; boat.z = nz } else boat.speed *= -0.25
  }
  let slow = 0, ripple = 0
  function update(dt, night, key, focus, me) {
    t += dt
    if (key !== season) { season = key; setSeason(key) }
    const bob = 0.03 * Math.sin(t * 1.3), B = boat.mesh; B.position.set(boat.x, SEA + 0.08 + bob, boat.z); B.rotation.set(0.018 * Math.sin(t * 0.9), boat.turn, 0.035 * Math.sin(t * 1.1), 'YXZ')
    const M = boat.man, fx = Math.sin(boat.turn), fz = Math.cos(boat.turn); M.x = boat.x - fx * 0.98; M.z = boat.z - fz * 0.98; M.y = boat.floor() - 0.02; M.turn = boat.turn; M.play(boat.sailing ? 'stir' : 'stand', 0.6)
    const k = Math.sin(t * 1.8) * (boat.speed > 0.2 ? 1 : 0.15); boat.pole.position.set(boat.x - fx * (0.9 + 0.2 * k) + fz * 0.42, SEA + 0.35, boat.z - fz * (0.9 + 0.2 * k) - fx * 0.42); boat.pole.rotation.set(0.3 * k + 0.12, boat.turn, -0.08, 'YXZ')
    if (Math.abs(boat.speed) > 0.5 && (ripple -= dt) < 0) { ripple = 0.14; bits.burst(boat.x + fx * 1.3, SEA + 0.02, boat.z + fz * 1.3, { n: 3, color: 0xe8f6ff, speed: 0.7, up: 0.5, size: 0.018, floor: SEA }) }
    // 荷叶：船和人过来就往两边让；近处随风轻轻摇，远处隔几帧动一动
    slow = (slow + 1) % 6
    const reach = me.on ? 26 : 60
    let any = false
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i], bx = p.x - boat.x, bz = p.z - boat.z, along = bx * fx + bz * fz, side = bx * fz - bz * fx
      const push = Math.abs(along) < 1.7 && Math.abs(side) < 0.95 ? 1 : 0, was = p.dip
      if (push || p.dip > 0.01) { p.dip += ((push ? 0.75 : 0) - p.dip) * Math.min(1, dt * (push ? 7 : 1.4)); const s = side > 0 ? 1 : -1; if (push) { p.sx = fz * s; p.sz = -fx * s } p.dx = (p.sx || 0) * p.dip * 0.55; p.dz = (p.sz || 0) * p.dip * 0.55 }
      if (was !== p.dip || (i % 6 === slow && Math.abs(p.x - focus.x) + Math.abs(p.z - focus.z) < reach)) { writePad(i); any = true }
    }
    if (any) { leaf.instanceMatrix.needsUpdate = stem.instanceMatrix.needsUpdate = true }
    if (!boat.sailing && Math.random() < dt * 0.03 && me.on) boat.man.say(['坐船咯——', '荷花深处，凉快着呢。', 'Punch，今天去哪儿？'][Math.floor(Math.random() * 3)])
  }
  const parasol = () => { const K = new Kit(); K.put(G.cyl8, 0x6a9a44, 0, 0.16, 0, 0.011, 0.42, 0.011); return { K } }
  /** 拿在手里的荷叶伞、莲蓬。 */
  const held = kind => { if (kind === 'pod') return pod.mesh(new T.MeshLambertMaterial({ vertexColors: true })); const g = new T.Group(), { K } = parasol(); g.add(K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))); const m = new T.Mesh(leafGeo, new T.MeshLambertMaterial({ color: 0x55ac4c, vertexColors: true, side: T.DoubleSide })); m.scale.set(0.3, -0.4, 0.3); m.position.y = 0.42; m.castShadow = true; g.add(m); return g }
  return { boat, update, held, bay: BAY, lane: LANE }
}
