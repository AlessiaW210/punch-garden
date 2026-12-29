// 丰年（第七轮，2026-12-18）：「稻花香里说丰年，听取蛙声一片」和「瑞雪兆丰年」。
//   夏：水田上浮着稻花的淡金光点，田埂上、荷叶旁蹲着一群青蛙，鼓着腮帮子叫，一蹦一蹦；
//   秋冬：田边堆起金黄的稻草垛、圆圆的谷仓，贴着红纸「丰」，架子上挂着玉米和红辣椒；
//   冬：路边和村口点起红灯笼，积雪的白里有金有红；
//   围炉的时候，爷爷讲起夏天，火塘四周会浮起一圈发着光的稻田和青蛙，是记忆里的蛙声。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng, glowTexture } from '../kit/tools.js'
import { Kit, G, shade } from '../world/architecture/houses.js'
import { FIELDS, LAKES, PLACES, ROAD_LINES, LAYOUT, pathDist, riverDist, lakeDist, placeDist } from '../config/layout.js'
import { islandY, mountainH } from '../world/terrain/island.js'

const TAU = Math.PI * 2

export function frogGeo() {
  const K = new Kit(), c = 0x5aa83a, b = 0xe8f0b8
  K.put(G.ball, c, 0, 0.07, 0, 0.075, 0.055, 0.1, 0, -0.35); K.put(G.ball, b, 0, 0.055, 0.05, 0.055, 0.04, 0.05)
  K.put(G.ball, c, 0, 0.115, 0.075, 0.062, 0.042, 0.055)
  for (const s of [-1, 1]) {
    K.put(G.ball, c, s * 0.035, 0.15, 0.075, 0.022); K.put(G.ball, 0x1a1a10, s * 0.04, 0.153, 0.092, 0.011)
    K.put(G.ball, shade(c, 0.85), s * 0.075, 0.035, -0.04, 0.03, 0.03, 0.065, s * 0.5); K.put(G.ball, shade(c, 0.85), s * 0.055, 0.02, 0.085, 0.018, 0.018, 0.035)
  }
  return K.mesh(null).geometry
}
function feng() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')
  g.translate(64, 64); g.rotate(Math.PI / 4); g.fillStyle = '#d8323a'; g.fillRect(-44, -44, 88, 88); g.strokeStyle = '#f2c84a'; g.lineWidth = 4; g.strokeRect(-38, -38, 76, 76); g.rotate(-Math.PI / 4)
  g.fillStyle = '#ffe08a'; g.font = '700 58px "Songti SC", "STSong", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('丰', 0, 3)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
}

export function makeHarvest({ scene, grain, treeSpots, stages }) {
  const draw = rng('harvest')
  const group = new T.Group(); scene.add(group)
  const gold = new T.Group(), cold = new T.Group(), summer = new T.Group(), memory = new T.Group()
  group.add(gold, cold, summer, memory)
  const taken = []
  const free = (x, z, r) => pathDist(x, z) > r + 0.5 && placeDist(x, z).d > 0.8 && riverDist(x, z) > r + 2 && lakeDist(x, z).d > r + 0.5 && mountainH(x, z) < 0.6 && Math.hypot(x, z) > LAYOUT.garden + 3 && treeSpots.every(t => Math.hypot(t.x - x, t.z - z) > r + 0.7) && taken.every(t => Math.hypot(t.x - x, t.z - z) > r + t.r)
  const inField = (x, z) => FIELDS.some(F => { const s = Math.sin(F.turn), c = Math.cos(F.turn), dx = x - F.x, dz = z - F.z; return Math.abs(dx * c - dz * s) < 9.4 && Math.abs(dx * s + dz * c) < 7 })
  const circles = []

  // ---------- 稻草垛、谷仓、玉米架 ----------
  const K = new Kit()
  const sign = new T.MeshLambertMaterial({ map: feng(), transparent: true, emissive: 0x602010, emissiveIntensity: 0.3 })
  const stack = (x, z, s) => {
    const y = islandY(x, z)
    K.put(G.cyl, 0xc49a52, x, y + 0.42 * s, z, 0.62 * s, 0.9 * s, 0.62 * s); K.put(G.dome, 0xd2ac62, x, y + 0.82 * s, z, 0.78 * s, 0.72 * s, 0.78 * s)
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; K.put(G.box, shade(0xb88a44, 0.9 + 0.25 * draw()), x + Math.sin(a) * 0.61 * s, y + 0.4 * s, z + Math.cos(a) * 0.61 * s, 0.07 * s, 0.82 * s, 0.05 * s, a) }
    K.put(G.cyl, 0xa8742a, x, y + 0.8 * s, z, 0.66 * s, 0.05 * s, 0.66 * s); K.put(G.cyl8, 0x8a5e2a, x, y + 1.66 * s, z, 0.025 * s, 0.3 * s, 0.025 * s)
  }
  const barn = (x, z, turn) => {
    const y = islandY(x, z)
    K.put(G.cyl, 0x8a6a4a, x, y + 0.1, z, 0.95, 0.24, 0.95); K.put(G.cyl, 0xe0c48a, x, y + 0.85, z, 0.86, 1.3, 0.86)
    for (const h of [0.45, 0.9, 1.3]) K.put(G.cyl, 0xa8763e, x, y + h, z, 0.885, 0.05, 0.885)
    K.put(G.cone, 0xc8963e, x, y + 1.9, z, 1.2, 0.85, 1.2); K.put(G.cone, 0xd8a84a, x, y + 2.2, z, 0.75, 0.6, 0.75); K.put(G.ball, 0xd8323a, x, y + 2.55, z, 0.09)
    const p = new T.Mesh(new T.PlaneGeometry(0.75, 0.75), sign); p.position.set(x + Math.sin(turn) * 0.9, y + 0.92, z + Math.cos(turn) * 0.9); p.rotation.y = turn; gold.add(p)
  }
  const rack = (x, z, turn) => {
    const y = islandY(x, z), ux = Math.cos(turn), uz = -Math.sin(turn)
    for (const s of [-1, 1]) K.put(G.cyl8, 0x7a5434, x + ux * s * 0.95, y + 0.75, z + uz * s * 0.95, 0.04, 1.5, 0.04)
    for (const h of [1.4, 0.85]) K.beam(0x7a5434, [x - ux * 1.05, y + h, z - uz * 1.05], [x + ux * 1.05, y + h, z + uz * 1.05], 0.03)
    for (let k = 0; k < 9; k++) {
      const u = -0.84 + k * 0.21, red = k % 3 === 1
      for (let j = 0; j < 4; j++) K.put(red ? G.cone : G.ball, red ? shade(0xd8282a, 0.85 + 0.1 * j) : shade(0xf2b83a, 0.88 + 0.08 * j), x + ux * u + Math.sin(j * 2.4) * 0.035, y + 1.32 - j * 0.1, z + uz * u + Math.cos(j * 2.4) * 0.035, red ? 0.03 : 0.04, red ? 0.12 : 0.075, red ? 0.03 : 0.04, 0, red ? Math.PI : 0)
    }
  }
  const place = (cx, cz, r0, r1, r, n, f) => { for (let k = 0, got = 0; k < 260 && got < n; k++) { const a = draw() * TAU, d = r0 + draw() * (r1 - r0), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (inField(x, z) || !free(x, z, r)) continue; taken.push({ x, z, r }); circles.push({ x, z, r: r * 0.8 }); f(x, z, Math.atan2(cx - x, cz - z)); got++ } }
  if (stages) taken.push({ x: stages.hearth.x, z: stages.hearth.z, r: 2.4 }, { x: stages.hearth.x + 1.6, z: stages.hearth.z + 1.6, r: 0.6 })
  for (const F of FIELDS) { place(F.x, F.z, 7, 15, 1.2, 1, (x, z, t) => barn(x, z, t)); place(F.x, F.z, 7, 16, 0.85, 6, (x, z) => stack(x, z, 0.75 + draw() * 0.4)); place(F.x, F.z, 7, 15, 1.1, 2, rack) }
  for (const p of PLACES.filter(p => p.id.startsWith('village'))) { place(p.x, p.z, p.size + 1.5, p.size + 6, 0.85, 4, (x, z) => stack(x, z, 0.7 + draw() * 0.35)); place(p.x, p.z, p.size + 1.5, p.size + 6, 1.1, 2, rack) }
  if (stages) place(stages.hearth.x, stages.hearth.z, 2.6, 6, 0.85, 3, (x, z) => stack(x, z, 0.8 + draw() * 0.3))
  gold.add(K.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))

  // ---------- 红灯笼 ----------
  const P = new Kit(), L = new Kit()
  const halo = []
  const lantern = (x, z, dx, dz) => {
    const y = islandY(x, z)
    P.put(G.cyl8, 0x5a3a26, x, y + 0.85, z, 0.035, 1.7, 0.035); P.beam(0x5a3a26, [x, y + 1.6, z], [x + dx * 0.42, y + 1.68, z + dz * 0.42], 0.022)
    const lx = x + dx * 0.4, lz = z + dz * 0.4
    L.put(G.ball, 0xff3a2a, lx, y + 1.4, lz, 0.17, 0.15, 0.17); P.put(G.cyl, 0xe8c15a, lx, y + 1.55, lz, 0.08, 0.035, 0.08); P.put(G.cyl, 0xe8c15a, lx, y + 1.25, lz, 0.07, 0.035, 0.07); P.put(G.cyl8, 0xe8a83a, lx, y + 1.13, lz, 0.015, 0.2, 0.015)
    halo.push(lx, y + 1.4, lz)
  }
  for (const R of ROAD_LINES) for (let i = 8, s = 1; i < R.line.length - 6; i += 15, s = -s) { const p = R.line[i], x = p.x + p.dz * 1.25 * s, z = p.z - p.dx * 1.25 * s; if (placeDist(x, z).d > 0.5 && riverDist(x, z) > 1.5 && lakeDist(x, z).d > 0.6 && mountainH(x, z) < 2) lantern(x, z, -p.dz * s, p.dx * s) }
  cold.add(P.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))
  const red = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xff3a1a, emissiveIntensity: 0.5 }), redMesh = L.mesh(red); redMesh.castShadow = false; cold.add(redMesh)
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(halo, 3))
  const hm = new T.PointsMaterial({ map: glowTexture(), color: 0xff7a3a, size: 30, sizeAttenuation: false, transparent: true, opacity: 0.4, depthWrite: false, blending: T.AdditiveBlending })
  const halos = new T.Points(hg, hm); halos.frustumCulled = false; cold.add(halos)

  // ---------- 青蛙：水田边、荷塘边 ----------
  const frogs = []
  for (const F of FIELDS) for (let k = 0; k < 16; k++) { const a = draw() * TAU, d = 2 + draw() * 6.5; frogs.push({ x: F.x + Math.sin(a) * d, z: F.z + Math.cos(a) * d, t: draw() * 9, a: draw() * TAU }) }
  for (const Q of LAKES) for (let k = 0; k < 12; k++) { const a = draw() * TAU, u = Math.cos(a) * (Q.rx + 1.1), v = Math.sin(a) * (Q.rz + 1.1); frogs.push({ x: Q.x + Math.cos(Q.turn) * u + Math.sin(Q.turn) * v, z: Q.z - Math.sin(Q.turn) * u + Math.cos(Q.turn) * v, t: draw() * 9, a: draw() * TAU }) }
  const fGeo = frogGeo(), fMesh = new T.InstancedMesh(fGeo, new T.MeshLambertMaterial({ vertexColors: true }), frogs.length); fMesh.castShadow = true; fMesh.frustumCulled = false; summer.add(fMesh)
  for (const f of frogs) { f.hx = f.x; f.hz = f.z; f.tx = f.x; f.tz = f.z; f.s = 1 + draw() * 0.5 }
  // 稻花香
  const RN = 420, rp = new Float32Array(RN * 3), rs = []
  for (let i = 0; i < RN; i++) { const F = FIELDS[i % FIELDS.length], c = Math.cos(F.turn), s = Math.sin(F.turn), u = (draw() - 0.5) * 17, v = (draw() - 0.5) * 12, x = F.x + c * u + s * v, z = F.z - s * u + c * v; rs.push([x, islandY(x, z) + 0.3 + draw() * 1.1, z, draw() * TAU]) }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3))
  const rm = new T.PointsMaterial({ map: glowTexture(), color: 0xffe9a0, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })
  const rice = new T.Points(rg, rm); rice.frustumCulled = false; summer.add(rice)

  // ---------- 火塘边的记忆：一圈发光的稻田和青蛙 ----------
  const mem = new T.MeshBasicMaterial({ color: 0xd8e85a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })
  const H = stages?.hearth, memFrogs = []
  let memMesh = null, memP = null
  if (H) {
    const M = new Kit()
    // 一丛一丛细细的稻子，穗子弯着
    for (let k = 0; k < 620; k++) {
      const a = k * 2.399, r = 1.7 + 3.1 * Math.sqrt(k / 620), x0 = H.x + Math.sin(a) * r, z0 = H.z + Math.cos(a) * r
      for (let j = 0; j < 3; j++) {
        const b = j * 2.1 + k, x = x0 + Math.sin(b) * 0.035, z = z0 + Math.cos(b) * 0.035, y = islandY(x, z), h = 0.26 + 0.1 * Math.sin(k * 7 + j), dx = Math.sin(b) * 0.05, dz = Math.cos(b) * 0.05
        M.beam(0xffffff, [x, y, z], [x + dx, y + h, z + dz], 0.005); for (let q = 0; q < 4; q++) M.put(G.box, 0xffffff, x + dx * (1 + q * 0.35), y + h - 0.004 * q * q, z + dz * (1 + q * 0.35), 0.009, 0.016, 0.009, b)
      }
    }
    memory.add(new T.Mesh(M.mesh(null).geometry, mem))
    memMesh = new T.InstancedMesh(fGeo, new T.MeshBasicMaterial({ color: 0x9aff7a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), 12); memMesh.frustumCulled = false; memory.add(memMesh)
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + 0.2, r = 1.9 + (k % 3) * 0.5; memFrogs.push({ x: H.x + Math.sin(a) * r, z: H.z + Math.cos(a) * r, a: a + Math.PI, t: k * 0.37 }) }
    const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 1.4 + 3.4 * draw(); p.set([H.x + Math.sin(a) * r, H.y + 0.3 + draw() * 1.5, H.z + Math.cos(a) * r], i * 3) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3))
    memP = new T.Points(g, new T.PointsMaterial({ map: glowTexture(), color: 0xe8ff9a, size: 10, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); memP.frustumCulled = false; memory.add(memP)
  }

  let t = 0, glow = 0
  const m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0)
  const pose = (mesh, i, x, y, z, a, s, puff) => mesh.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(UP, a), s3.set(s * (1 + puff), s * (1 + puff * 0.6), s)))
  function update(dt, night, season, pixelsPerUnit, focus) {
    t += dt
    gold.visible = season === 'autumn' || season === 'winter'
    cold.visible = season === 'winter'
    summer.visible = season === 'summer'
    if (cold.visible) { red.emissiveIntensity = 0.45 + night * 0.9; hm.opacity = 0.16 + 0.5 * night; hm.size = Math.max(6, 1.3 * pixelsPerUnit) }
    if (summer.visible) {
      frogs.forEach((f, i) => {
        f.t -= dt
        const near = Math.hypot(focus.x - f.x, focus.z - f.z) < 1.1
        if ((f.t <= 0 || near) && !(f.j > 0)) { f.j = 0.45; f.t = 3 + Math.random() * 8; f.a = near ? Math.atan2(f.x - focus.x, f.z - focus.z) : Math.atan2(f.hx - f.x, f.hz - f.z) + (Math.random() - 0.5) * 2.5; f.tx = f.x; f.tz = f.z }
        let y = 0
        if (f.j > 0) { f.j -= dt; f.x += Math.sin(f.a) * 1.3 * dt; f.z += Math.cos(f.a) * 1.3 * dt; y = 0.28 * Math.sin(Math.PI * Math.max(0, f.j) / 0.45) }
        pose(fMesh, i, f.x, islandY(f.x, f.z) + y, f.z, f.a, f.s, 0.12 * Math.max(0, Math.sin(t * 7 + i)) * (Math.sin(t * 0.6 + i * 1.3) > 0 ? 1 : 0))
      })
      fMesh.instanceMatrix.needsUpdate = true
      rs.forEach(([x, y, z, ph], i) => { rp[i * 3] = x + 0.5 * Math.sin(t * 0.3 + ph); rp[i * 3 + 1] = y + 0.25 * Math.sin(t * 0.5 + ph * 2); rp[i * 3 + 2] = z + 0.5 * Math.cos(t * 0.27 + ph) })
      rg.attributes.position.needsUpdate = true; rm.size = Math.max(2, 0.12 * pixelsPerUnit); rm.opacity = 0.55 + 0.3 * night
    }
    if (H) {
      stages.frogGlow = Math.max(0, (stages.frogGlow || 0) - dt)
      glow += ((stages.frogGlow > 0 ? 1 : 0) - glow) * Math.min(1, dt * 1.6)
      memory.visible = glow > 0.01
      if (memory.visible) {
        mem.opacity = glow * 0.36; memMesh.material.opacity = glow * 0.34; memP.material.opacity = glow * 0.9; memP.material.size = Math.max(4, 0.13 * pixelsPerUnit)
        memFrogs.forEach((f, i) => pose(memMesh, i, f.x, islandY(f.x, f.z) + 0.16 * Math.max(0, Math.sin(t * 3 + f.t * 6)), f.z, f.a, 1.05, 0.15 * Math.max(0, Math.sin(t * 8 + i))))
        memMesh.instanceMatrix.needsUpdate = true
      }
    }
  }
  return { update, circles, gold }
}
