// 奇奇怪怪的灌木（第八轮，2026-12-18）：夏天不再只有一片绿。
//   绣球（蓝、紫、粉）、红千层、紫烟树、银蓝的龙舌兰、粉黛草、大花葱、螺旋修剪的冬青、伞一样的龙血树、三角梅、斑斓的彩叶芋。
//   成丛地长在路边、水边和草地上；夏天最盛，秋天转成金褐，冬天只剩常青的几种。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { LAYOUT, FIELDS, pathDist, placeDist, riverDist, lakeDist, coastR } from '../../config/layout.js'
import { islandY, mountainH } from '../terrain/island.js'

const TAU = Math.PI * 2
const hyd = cols => (K, d) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.28 * Math.sqrt(i / 9); K.put(G.ball, shade(0x3f8a44, 0.8 + 0.3 * d()), Math.sin(a) * r, 0.16 + 0.1 * d(), Math.cos(a) * r, 0.19, 0.13, 0.19) } for (let i = 0; i < 8; i++) { const a = i * 2.4 + 0.5, r = 0.33 * Math.sqrt((i + 0.4) / 8), y = 0.42 - r * 0.35, c = cols[i % cols.length]; for (let k = 0; k < 9; k++) { const b = k * 2.4, q = k / 9; K.put(G.ball, shade(c, 0.88 + 0.28 * d()), Math.sin(a) * r + Math.sin(b) * 0.085 * Math.sqrt(1 - q * q), y + 0.075 * q, Math.cos(a) * r + Math.cos(b) * 0.085 * Math.sqrt(1 - q * q), 0.042) } } }
const BUILD = {
  hydBlue: hyd([0x5a8af0, 0x7aa8ff, 0x8a7af0]), hydPink: hyd([0xf07ab0, 0xc87af0, 0xffa8c8]),
  bottle: (K, d) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + 0.03 * i, h = 0.6 + 0.4 * d(), x = Math.sin(a) * r, z = Math.cos(a) * r; K.beam(0x7a6a48, [0, 0, 0], [x * 1.6, h, z * 1.6], 0.012); for (let k = 0; k < 4; k++) K.put(G.ball, shade(0x5a9a54, 0.9 + 0.2 * d()), x * (0.6 + 0.2 * k), h * (0.4 + 0.12 * k), z * (0.6 + 0.2 * k), 0.07, 0.03, 0.05, a); for (let k = 0; k < 5; k++) K.put(G.cone, shade(0xe8202e, 0.9 + 0.2 * d()), x * 1.6, h + 0.03 + k * 0.045, z * 1.6, 0.058, 0.05, 0.058) } },
  smoke: (K, d) => { K.beam(0x5a3a34, [0, 0, 0], [0.04, 0.7, 0], 0.035); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.2; K.put(G.ball, shade(0x6a2a4a, 0.9 + 0.2 * d()), Math.sin(a) * r, 0.62 + 0.15 * d(), Math.cos(a) * r, 0.17, 0.13, 0.17) } for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.4 * Math.sqrt((i + 1) / 16); K.put(G.ball, shade(i % 3 ? 0xe090b0 : 0xf2b8c0, 0.9 + 0.2 * d()), Math.sin(a) * r, 1.02 - r * 0.6 + 0.12 * d(), Math.cos(a) * r, 0.13, 0.1, 0.13) } },
  agave: (K, d) => { for (let i = 0; i < 22; i++) { const a = i * 2.4, t = 1.25 - i * 0.05, l = 0.36 - i * 0.006; K.put(G.cone, shade(i % 2 ? 0x7ab0b8 : 0x94c4c0, 0.9 + 0.15 * d()), Math.sin(a) * Math.sin(t) * l * 0.5, 0.05 + Math.cos(t) * l * 0.5, Math.cos(a) * Math.sin(t) * l * 0.5, 0.045, l, 0.018, a, t) } },
  muhly: (K, d) => { for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.05 + 0.008 * i, h = 0.5 + 0.22 * d(), x = Math.sin(a) * r, z = Math.cos(a) * r; K.beam(0x8ab060, [x * 0.4, 0, z * 0.4], [x * 1.2, h * 0.7, z * 1.2], 0.006); K.put(G.ball, shade(i % 3 ? 0xf08ac0 : 0xd86ab8, 0.9 + 0.2 * d()), x * 1.5, h, z * 1.5, 0.05, 0.14, 0.05, a, 0.25) } },
  allium: (K, d) => { for (let i = 0; i < 6; i++) { const a = i * 2.4, r = 0.07 + 0.045 * i, h = 0.65 + 0.4 * d(), x = Math.sin(a) * r, z = Math.cos(a) * r, c = [0x9a5ae0, 0xb87af0, 0xe070d0][i % 3]; K.beam(0x6aa04a, [x * 0.5, 0, z * 0.5], [x, h, z], 0.012); for (let k = 0; k < 20; k++) { const y = 1 - (k + 0.5) / 10, q = Math.sqrt(1 - y * y), b = k * 2.4; K.put(G.ball, shade(c, 0.85 + 0.3 * d()), x + Math.sin(b) * q * 0.1, h + 0.1 + y * 0.1, z + Math.cos(b) * q * 0.1, 0.026) } } for (let i = 0; i < 8; i++) { const a = i * 0.78; K.put(G.cone, 0x5f9a44, Math.sin(a) * 0.13, 0.07, Math.cos(a) * 0.13, 0.035, 0.3, 0.012, a, 1.0) } },
  spiral: (K, d) => { K.beam(0x6a4a2e, [0, 0, 0], [0, 1.45, 0], 0.03); for (let i = 0; i < 46; i++) { const t = i / 45, a = t * TAU * 3.2, r = 0.3 * (1 - t * 0.85); K.put(G.ball, shade(0x3a8a5a, 0.85 + 0.25 * d()), Math.sin(a) * r, 0.18 + t * 1.3, Math.cos(a) * r, 0.14 * (1 - t * 0.55)) } K.put(G.ball, 0x46a068, 0, 1.56, 0, 0.1) },
  dragon: (K, d) => { K.beam(0xa89070, [0, 0, 0], [0, 0.55, 0], 0.07); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.sin(a) * 0.34, z = Math.cos(a) * 0.34; K.beam(0xa89070, [0, 0.52, 0], [x, 0.92, z], 0.04); for (let k = 0; k < 11; k++) { const b = k * 2.4; K.put(G.cone, shade(0x6ab08a, 0.8 + 0.3 * d()), x + Math.sin(b) * 0.08, 1.02, z + Math.cos(b) * 0.08, 0.02, 0.26, 0.012, b, 0.95) } } },
  bougain: (K, d) => { for (let i = 0; i < 34; i++) { const t = i / 33, a = (t - 0.5) * 2.8, y = 0.72 * Math.cos(a), x = Math.sin(a) * 0.6; for (let k = 0; k < 2; k++) K.put(G.ball, shade(i % 5 === 0 ? 0x5a9a48 : [0xe8308a, 0xf0509a, 0xd828a0, 0xff8a5a][(i + k) % 4], 0.88 + 0.25 * d()), x + (d() - 0.5) * 0.18, Math.max(0.06, y + (d() - 0.5) * 0.2), (d() - 0.5) * 0.42, 0.1, 0.085, 0.1) } },
  taro: (K, d) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.16 + 0.03 * i, h = 0.5 - 0.03 * i + 0.1 * d(), x = Math.sin(a) * r, z = Math.cos(a) * r, c = [0xd83a6a, 0x5a2a5a, 0xf0c8d0][i % 3]; K.beam(0x7a3a5a, [0, 0, 0], [x * 0.8, h, z * 0.8], 0.012); K.put(G.ball, 0x3f8a4a, x * 1.15, h, z * 1.15, 0.15, 0.015, 0.2, a, 0.5); K.put(G.ball, c, x * 1.15, h + 0.012, z * 1.15, 0.105, 0.016, 0.15, a, 0.5) } },
}
const EVER = ['agave', 'spiral', 'dragon'], R = { spiral: 0.22, dragon: 0.14 }

export function makeShrubs({ scene, grain, world, treeSpots, avoid = [] }) {
  const draw = rng('shrubs-8'), group = new T.Group(); scene.add(group)
  const names = Object.keys(BUILD), by = Object.fromEntries(names.map(n => [n, []])), all = []
  const ok = (x, z) => pathDist(x, z) > 1.15 && placeDist(x, z).d > 0.9 && riverDist(x, z) > 2.8 && lakeDist(x, z).d > 0.6 && Math.hypot(x, z) > LAYOUT.garden + 1.5 && Math.hypot(x, z) < Math.min(LAYOUT.island - 5, coastR(x, z) - 11) && mountainH(x, z) < 4 && !FIELDS.some(F => Math.hypot(F.x - x, F.z - z) < 11) && !avoid.some(a => Math.hypot(a.x - x, a.z - z) < a.r) && all.every(s => Math.hypot(s.x - x, s.z - z) > 0.62)
  for (let g = 0; g < 420 && all.length < 860; g++) {
    const a = draw() * TAU, r = 17 + Math.pow(draw(), 0.8) * 84, cx = Math.sin(a) * r, cz = Math.cos(a) * r, kind = names[Math.floor(draw() * names.length)], second = names[Math.floor(draw() * names.length)]
    if (pathDist(cx, cz) > 9 && draw() < 0.55) continue
    const n = 2 + Math.floor(draw() * 5)
    for (let k = 0; k < n; k++) { const x = cx + (draw() - 0.5) * 3.2, z = cz + (draw() - 0.5) * 3.2; if (!ok(x, z) || treeSpots.some(t => Math.abs(t.x - x) < 0.7 && Math.abs(t.z - z) < 0.7)) continue; const s = { x, z, y: islandY(x, z) - 0.02, s: 0.75 + 0.6 * draw(), a: draw() * TAU }; by[k > n * 0.65 ? second : kind].push(s); all.push(s) }
  }
  for (const n of names) if (R[n]) for (const s of by[n]) world.addCircle({ x: s.x, z: s.z, r: R[n] * s.s })
  const mat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'leaf'), sets = [], m = new T.Matrix4(), q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0)
  for (const n of names) { const K = new Kit(); BUILD[n](K, rng('shrub-' + n)); const geo = K.mesh(null).geometry, cells = {}; for (const s of by[n]) (cells[Math.floor((s.x + 120) / 40) + '|' + Math.floor((s.z + 120) / 40)] ||= []).push(s); for (const list of Object.values(cells)) { const I = new T.InstancedMesh(geo, mat, list.length); I.castShadow = I.receiveShadow = true; group.add(I); sets.push({ n, I, list }) } }
  const c = new T.Color(), SIZE = { spring: 0.72, summer: 1, autumn: 0.85, winter: 0.7 }
  function setSeason(key) {
    for (const { n, I, list } of sets) {
      I.visible = key !== 'winter' || EVER.includes(n)
      list.forEach((s, i) => { const k = s.s * (EVER.includes(n) ? 1 : SIZE[key]); I.setMatrixAt(i, m.compose(new T.Vector3(s.x, s.y, s.z), q.setFromAxisAngle(UP, s.a), new T.Vector3(k, k, k))); I.setColorAt(i, c.set(key === 'autumn' && !EVER.includes(n) && n !== 'muhly' ? (i % 2 ? 0xf0c890 : 0xe8a878) : 0xffffff)) })
      I.boundingSphere = null; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true
    }
  }
  return { setSeason, count: all.length, spots: all }
}
