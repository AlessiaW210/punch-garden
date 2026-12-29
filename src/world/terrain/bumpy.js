// 坑坑洼洼的地（第八轮，2026-12-18）：草地和路边有浅浅的土坑、鼹鼠拱出来的小土包、露出地面的老树根。
//   Punch 会真的踩上去、踩下去（bumpY 给 world.js 加在地面上）；跑得太急会被绊一跤。
//   秋天雨后，土坑里汪着一小片水，映着天。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng, smooth } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { SEASONS } from '../../config/palette.js'
import { pathDist, placeDist, riverDist, lakeDist, coastR, FIELDS, LAYOUT } from '../../config/layout.js'
import { islandY, mountainH } from './island.js'

const TAU = Math.PI * 2
export const BUMPS = []
{
  const draw = rng('bumpy')
  for (let k = 0; k < 4000 && BUMPS.length < 190; k++) {
    const a = draw() * TAU, r = 17.5 + draw() * 78, x = Math.sin(a) * r, z = Math.cos(a) * r, size = 0.32 + draw() * 0.4
    const pd = pathDist(x, z)
    // 一半贴着路，走着走着就会遇上
    if (pd < 0.3 || (BUMPS.length % 2 && pd > 2.2) || placeDist(x, z).d < 1.2 || riverDist(x, z) < 5 || lakeDist(x, z).d < 3 || r > coastR(x, z) - 14 || mountainH(x, z) > 0.8) continue
    if (FIELDS.some(F => Math.hypot(F.x - x, F.z - z) < 11.5) || BUMPS.some(b => Math.hypot(b.x - x, b.z - z) < 3)) continue
    const e = 0.6, flat = Math.max(Math.abs(islandY(x + e, z) - islandY(x - e, z)), Math.abs(islandY(x, z + e) - islandY(x, z - e)))
    if (flat > 0.3) continue
    BUMPS.push({ x, z, r: size, kind: ['pit', 'pit', 'mole', 'root'][Math.floor(draw() * 4)], a: draw() * TAU, seed: draw() * 9 })
  }
}
/** 土坑的剖面：外沿贴地，中间一圈鼓起的土埂，最里面凹下去。t 是离中心多远（0 到 1）。 */
const shape = (b, t) => b.kind === 'mole' ? 0.17 * smooth(1, 0.15, t) : 0.085 * smooth(1, 0.68, t) * (1 - 0.8 * smooth(0.62, 0.2, t)) + 0.004
const CELL = 4, grid = new Map(), key = (x, z) => Math.floor((x + 130) / CELL) * 100 + Math.floor((z + 130) / CELL)
for (const b of BUMPS) for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) { const k = key(b.x + dx * 0.9, b.z + dz * 0.9); if (!grid.has(k)) grid.set(k, new Set()); grid.get(k).add(b) }
/** (x, z) 处脚下多出来的高度；顺便告诉你踩着的是哪一个。 */
export function bumpAt(x, z) {
  const list = grid.get(key(x, z))
  if (!list) return null
  for (const b of list) {
    const dx = x - b.x, dz = z - b.z
    if (b.kind === 'root') {
      const u = dx * Math.cos(b.a) - dz * Math.sin(b.a), v = dx * Math.sin(b.a) + dz * Math.cos(b.a)
      if (Math.abs(u) < b.r * 1.5 && Math.abs(v) < 0.075) return { b, y: 0.075 * Math.sqrt(1 - (v / 0.075) ** 2) * smooth(1.5, 1.1, Math.abs(u) / b.r) }
      continue
    }
    const t = Math.hypot(dx, dz) / b.r
    if (t < 1) return { b, y: shape(b, t) }
  }
  return null
}

export function makeBumpy(scene, grain) {
  const group = new T.Group(); scene.add(group)
  const pos = [], idx = [], soil = []
  const RN = 7, SN = 18
  const pools = []
  for (const b of BUMPS) if (b.kind !== 'root') {
    const base = pos.length / 3
    for (let i = 0; i <= RN; i++) for (let j = 0; j < SN; j++) {
      const t = i / RN, a = j / SN * TAU, x = b.x + Math.sin(a) * b.r * t, z = b.z + Math.cos(a) * b.r * t
      pos.push(x, islandY(x, z) + (i === RN ? -0.015 : shape(b, t)), z)
      soil.push(i === RN ? 0 : b.kind === 'mole' ? 0.95 : 0.55 + 0.45 * smooth(0.85, 0.5, t), 0.82 + 0.25 * Math.sin(j * 5 + i * 3 + b.seed))
      if (i) { const p = base + (i - 1) * SN + j, q = base + (i - 1) * SN + (j + 1) % SN; idx.push(p, p + SN, q, q, p + SN, q + SN) }
    }
    if (b.kind === 'pit') pools.push(b)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); g.computeVertexNormals()
  const m = new T.Mesh(g, grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'grass')); m.receiveShadow = true; group.add(m)
  const K = new Kit()
  for (const b of BUMPS) if (b.kind === 'root') {
    const ux = Math.cos(b.a), uz = -Math.sin(b.a); let prev = null
    for (let k = -4; k <= 4; k++) { const u = k / 4 * b.r * 1.5, w = 0.05 * Math.sin(k * 1.4 + b.seed), x = b.x + ux * u - uz * w, z = b.z + uz * u + ux * w, p = [x, islandY(x, z) + (Math.abs(k) === 4 ? -0.05 : 0.022), z]; if (prev) K.beam(shade(0x7a5a3a, 0.85 + 0.05 * (k + 4)), prev, p, 0.055); prev = p }
  }
  for (const b of BUMPS) if (b.kind === 'mole') for (let k = 0; k < 7; k++) { const a = k * 2.4, r = b.r * (0.5 + 0.1 * k), x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r; K.put(G.ball, shade(0x7a5a3c, 0.8 + 0.06 * k), x, islandY(x, z) + 0.03, z, 0.04 + 0.012 * (k % 3)) }
  const extra = K.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')); group.add(extra)
  // 雨后坑里的水
  const wet = new T.InstancedMesh(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new T.MeshPhongMaterial({ color: 0x9fc0d8, emissive: 0x405868, shininess: 160, specular: 0xfff0d8, transparent: true, opacity: 0.88 }), pools.length)
  const M = new T.Matrix4()
  pools.forEach((b, i) => wet.setMatrixAt(i, M.makeScale(b.r * 0.62, 1, b.r * 0.56).setPosition(b.x, islandY(b.x, b.z) + 0.05, b.z)))
  wet.renderOrder = 1; wet.visible = false; wet.frustumCulled = false; group.add(wet)
  function setSeason(key) {
    const S = SEASONS[key], grass = new T.Color(S.grass).lerp(new T.Color(S.grassLight), 0.3), mud = new T.Color(0x8a6a48), c = new T.Color(), A = g.attributes.color
    for (let i = 0; i < A.count; i++) { c.copy(grass).lerp(mud, soil[i * 2]).multiplyScalar(soil[i * 2] ? soil[i * 2 + 1] : 1); A.setXYZ(i, c.r, c.g, c.b) }
    A.needsUpdate = true; wet.visible = key === 'autumn'
  }
  return { setSeason, setSky: c => { wet.material.color.copy(c).multiplyScalar(0.8) } }
}
