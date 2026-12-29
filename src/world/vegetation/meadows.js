// 花海（第八轮，2026-12-18）：草地上一片一片的野花，夏天最盛：薰衣草、虞美人、金盏花、矢车菊、波斯菊、雏菊。
// 草地的底色在 island.js 里跟着染一点，远看是一块块彩色的毯子，走进去是一朵朵花。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng, smooth } from '../../kit/tools.js'
import { LAYOUT, FIELDS, pathDist, placeDist, riverDist, lakeDist, coastR } from '../../config/layout.js'

const COLS = [0x9a74e8, 0xf25a34, 0xffd23a, 0x5a8cf4, 0xf684bc, 0xfdf6e6, 0xff9a3a]
const SOIL = { 0x5a8cf4: 0x7f9a8a, 0x9a74e8: 0x927ab4, 0xfdf6e6: 0xc8cc90 }      // 草地底色染得浅一些，蓝花底下不染成蓝，免得看着像水
export const MEADOWS = []
{
  const draw = rng('meadows')
  for (let k = 0; k < 4000 && MEADOWS.length < 34; k++) {
    const a = draw() * 6.283, r = 21 + draw() * 78, x = Math.sin(a) * r, z = Math.cos(a) * r, R = 5 + draw() * 5
    if (r > Math.min(LAYOUT.island - 8, coastR(x, z) - 10) || placeDist(x, z).d < R * 0.5 || riverDist(x, z) < 4 || lakeDist(x, z).d < 2 || FIELDS.some(F => Math.hypot(F.x - x, F.z - z) < 9 + R) || MEADOWS.some(m => Math.hypot(m.x - x, m.z - z) < (m.r + R) * 0.92)) continue
    MEADOWS.push({ x, z, r: R, a: draw() * 6.28, color: COLS[MEADOWS.length % COLS.length], second: COLS[(MEADOWS.length * 3 + 2) % COLS.length] })
    { const m = MEADOWS[MEADOWS.length - 1]; m.soil = SOIL[m.color] ?? m.color }
  }
}
/** 这里在哪片花海里、有多深（0 到 1）。 */
export function meadowAt(x, z) {
  for (const m of MEADOWS) {
    const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz)
    if (d > m.r * 1.3) continue
    const a = Math.atan2(dz, dx), edge = m.r * (1 + 0.16 * Math.sin(a * 3 + m.a) + 0.08 * Math.sin(a * 7 + m.a * 2)), k = smooth(1, 0.72, d / edge)
    if (k > 0) return { m, k }
  }
  return null
}

export function makeMeadows({ scene, grain, islandY, world }) {
  const draw = rng('meadow-flowers')
  const parts = [0, 1].map(() => ({ pos: [], nor: [], col: [], idx: [] }))      // 一份绿的茎叶，一份花瓣
  const push = (pts, c, n = [0, 1, 0]) => { const { pos, nor, col, idx } = parts[c[0] > 0.8 ? 1 : 0]; const b = pos.length / 3; for (const p of pts) { pos.push(...p); nor.push(...n); col.push(...c) } for (let i = 1; i < pts.length - 1; i++) idx.push(b, b + i, b + i + 1) }
  // 一丛七朵：细茎、两片叶、五瓣花。花瓣的顶点色是白的，季节和品种的颜色按丛乘上去；叶子用绿色压暗
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = 0.07 + 0.05 * i, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 0.16 + 0.16 * ((i * 0.618) % 1), G = [0.22, 0.42, 0.12]
    push([[x - 0.006, 0, z], [x + 0.006, 0, z], [x + 0.004, h, z], [x - 0.004, h, z]], G)
    push([[x, 0.02, z], [x + 0.05, 0.08, z + 0.02], [x + 0.09, 0.07, z + 0.03]], G)
    const s = 0.042 + 0.014 * (i % 3)
    for (let k = 0; k < 5; k++) { const b = k / 5 * 6.283 + i, w = 0.5; push([[x, h, z], [x + Math.sin(b - w) * s * 0.8, h + 0.018, z + Math.cos(b - w) * s * 0.8], [x + Math.sin(b) * s * 1.15, h + 0.012, z + Math.cos(b) * s * 1.15], [x + Math.sin(b + w) * s * 0.8, h + 0.018, z + Math.cos(b + w) * s * 0.8]], k % 2 ? [1.05, 1.05, 1.05] : [0.92, 0.92, 0.92]) }
  }
  const geo = ({ pos, nor, col, idx }) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g }
  const spots = []
  for (const m of MEADOWS) { const n = Math.round(m.r * m.r * 7.5); for (let i = 0; i < n; i++) { const a = draw() * 6.283, r = m.r * 1.2 * Math.sqrt(draw()), x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r, q = meadowAt(x, z); if (!q || q.m !== m || q.k < draw() * 0.8 || pathDist(x, z) < 1.25 || placeDist(x, z).d < 0.5 || world.blocked(x, z)) continue; spots.push({ x, z, m, s: 0.75 + 0.6 * draw(), alt: draw() < 0.22, t: draw() }) } }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); mat.defines = { USE_TUFT: '' }; grain.apply(mat, 'live')
  const M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), c = new T.Color(), gs = geo(parts[0]), gp = geo(parts[1]), beds = []
  // 一片花海一块，看不见的不画
  for (const m of MEADOWS) { const list = spots.filter(s => s.m === m); if (!list.length) continue; const stems = new T.InstancedMesh(gs, mat, list.length), I = new T.InstancedMesh(gp, mat, list.length); for (const o of [stems, I]) { o.receiveShadow = true; scene.add(o) } beds.push({ list, stems, I }) }
  function setSeason(key) {
    const k = { spring: 0.8, summer: 1.15, autumn: 0.8, winter: 0 }[key]
    for (const { list, stems, I } of beds) {
      stems.visible = I.visible = key !== 'winter'
      list.forEach((s, i) => { const on = key === 'summer' || s.t < (key === 'spring' ? 0.45 : 0.3) ? s.s * k : 0; I.setMatrixAt(i, M.compose(new T.Vector3(s.x, islandY(s.x, s.z) - 0.02, s.z), q.setFromAxisAngle(up, s.t * 6.28), new T.Vector3(on, on, on))); stems.setMatrixAt(i, M); c.set(s.alt ? s.m.second : s.m.color); if (key === 'spring') c.lerp(new T.Color(0xffe0ea), 0.35); if (key === 'autumn') c.lerp(new T.Color(0xd8924a), 0.55); I.setColorAt(i, c.multiplyScalar(0.9 + 0.2 * s.t)) })
      stems.instanceMatrix.needsUpdate = I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true; stems.boundingSphere = I.boundingSphere = null
    }
  }
  // 蝴蝶停的花：每丛花最高的那一朵
  return { setSeason, count: spots.length, heads: spots.filter(s => s.t < 0.45).map(s => ({ x: s.x, z: s.z, y: islandY(s.x, s.z) + 0.02 + 0.2 * s.s })) }
}
