// 沙滩乐园（第十轮）：河口和大风车中间那片空沙地。遮阳伞和躺椅、比 Punch 还高的大沙堡、沙滩排球、冰淇淋小车、冲浪板、救生塔、
// 浅水里漂着的大火烈鸟和小黄鸭、彩旗和夜里会亮的灯串。
// 能做的事：堆沙堡、打排球、捡贝壳、冲浪、吃冰淇淋、躺在伞下听海。每件都能半路走开。
// 这个文件是自己新写的。
import * as T from 'three'
import { Kit, G, shade, stripedCone } from '../architecture/houses.js'
import { BEACH as SITE, at as polar, coastR, SEA_TURN, LAYOUT } from '../../config/layout.js'
import { islandY } from '../terrain/island.js'
import { rng } from '../../kit/tools.js'

const TAU = Math.PI * 2, pick = a => a[Math.floor(Math.random() * a.length)]
const C = { x: SITE.x, z: SITE.z, turn: SITE.turn }, cs = Math.cos(C.turn), sn = Math.sin(C.turn), SEA = LAYOUT.sea
/** 沙滩上的位置：u 往大风车那边，v 往海那边。 */
const at = (u, v, f = 0) => ({ x: C.x + cs * u + sn * v, z: C.z - sn * u + cs * v, turn: C.turn + f })
export const BEACH = { ...C, r: 13 }
export const beachPalms = () => [[-6.6, -1.6, 1.1], [-7.4, 2.4, 0.95], [3.9, -3, 1.05], [10, -2, 1.15], [-2.2, -3.6, 0.9]].map(([u, v, s], i) => { const p = at(u, v); return { kind: 'palm', x: p.x, z: p.z, y: islandY(p.x, p.z) - 0.03, s, turn: i * 1.9 } })

function words(text, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')
  g.fillStyle = bg; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, h * 0.28); g.fill(); g.strokeStyle = '#fff6dc'; g.lineWidth = 6; g.beginPath(); g.roundRect(11, 11, w - 22, h - 22, h * 0.2); g.stroke()
  g.fillStyle = fg; g.font = `600 ${h * 0.5}px "Songti SC","STSong","PingFang SC",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.53)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t
}
const SAND = 0xe6c98e, WET = 0xcba870
const BALL = [0xff5a5a, 0xfff6e6, 0x3fa8e8, 0xffd23a, 0xfff6e6, 0x52c07a]
/** 一瓣一瓣的沙滩球。 */
function beachBall(r) {
  const g = new T.SphereGeometry(r, 24, 14).toNonIndexed(), P = g.attributes.position, col = [], c = new T.Color()
  for (let i = 0; i < P.count; i += 3) { const x = P.getX(i) + P.getX(i + 1) + P.getX(i + 2), z = P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2), y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3; c.set(Math.abs(y) > r * 0.93 ? 0xffffff : BALL[Math.floor((Math.atan2(z, x) / TAU + 1) * 6 + 0.001) % 6]); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; return m
}
/** 沙堡：k 从 0 到 1 一层层长高。 */
function castle(K, k, s = 1) {
  const step = (a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)))
  const tower = (x, z, r, h, g) => { if (g <= 0) return; const H = h * g; K.put(G.cyl, shade(SAND, 0.97), x * s, H / 2 * s, z * s, r * s, H * s, r * s); K.put(G.cyl, shade(SAND, 1.06), x * s, H * s, z * s, r * 1.14 * s, 0.06 * s, r * 1.14 * s); if (g >= 1) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; K.put(G.box, shade(SAND, 1.08), (x + Math.sin(a) * r) * s, (h + 0.065) * s, (z + Math.cos(a) * r) * s, 0.07 * s, 0.08 * s, 0.07 * s, a) } for (const a of [0.2, 2.4, 4.4]) K.put(G.box, 0x9a7444, (x + Math.sin(a) * r) * s, h * 0.66 * s, (z + Math.cos(a) * r) * s, 0.05 * s, 0.1 * s, 0.015 * s, a) } }
  const b = step(0, 0.3); if (b > 0) K.put(G.dome, WET, 0, -0.04 * s, 0, 0.98 * s, 0.2 * b * s, 0.9 * s)
  const w = step(0.2, 0.5); if (w > 0) { for (const [x, z, sx, sz] of [[0, 0.5, 1, 0.14], [0, -0.5, 1, 0.14], [0.5, 0, 0.14, 1], [-0.5, 0, 0.14, 1]]) K.put(G.box, shade(SAND, 0.93), x * s, (0.1 + 0.15 * w) * s, z * s, sx * s, 0.3 * w * s, sz * s); if (w >= 1) { for (let i = 0; i < 5; i++) for (const z of [-0.5, 0.5]) K.put(G.box, shade(SAND, 1.06), (-0.32 + i * 0.16) * s, 0.43 * s, z * s, 0.07 * s, 0.07 * s, 0.14 * s); K.put(G.cyl, 0x8a6438, 0, 0.2 * s, 0.565 * s, 0.12 * s, 0.03 * s, 0.16 * s, 0, Math.PI / 2) } }
  for (const [x, z, o] of [[0.5, 0.5, 0.35], [-0.5, 0.5, 0.42], [0.5, -0.5, 0.48], [-0.5, -0.5, 0.54]]) tower(x, z, 0.17, 0.62, step(o, o + 0.18))
  tower(0, -0.05, 0.27, 1.0, step(0.6, 0.85))
  if (k >= 0.97) {
    K.put(G.cone, shade(SAND, 1.02), 0, 1.22 * s, -0.05 * s, 0.25 * s, 0.4 * s, 0.25 * s); K.beam(0xb07a3a, [0, 1.35 * s, -0.05 * s], [0, 1.78 * s, -0.05 * s], 0.012 * s); K.put(G.box, 0xff5a5a, 0.1 * s, 1.7 * s, -0.05 * s, 0.2 * s, 0.13 * s, 0.01)
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; K.put(G.ball, [0xffb0a0, 0xfff2e0, 0xf6c0d8][i % 3], Math.sin(a) * 0.86 * s, 0.07 * s, Math.cos(a) * 0.8 * s, 0.045 * s, 0.03 * s, 0.045 * s) }
  }
}
function shell(K, i, x, y, z, s, a) {
  const col = [0xffc2ae, 0xfff0dc, 0xf2b4cc, 0xf6d48a, 0xd8c0e8][i % 5]
  if (i % 3 === 0) for (let k = 0; k < 5; k++) { const b = a + k / 5 * TAU; K.put(G.cone, 0xff8a5a, x + Math.sin(b) * 0.5 * s, y, z + Math.cos(b) * 0.5 * s, 0.22 * s, 1 * s, 0.14 * s, b, Math.PI / 2) }      // 海星
  else if (i % 3 === 1) for (let k = 0; k < 6; k++) { const b = a + (k - 2.5) * 0.28; K.put(G.ball, shade(col, 0.88 + (k % 2) * 0.16), x + Math.sin(b) * 0.4 * s, y, z + Math.cos(b) * 0.4 * s, 0.14 * s, 0.13 * s, 0.5 * s, b) }      // 扇贝
  else for (let k = 0; k < 5; k++) K.put(G.ball, shade(col, 0.85 + k * 0.06), x + Math.sin(a) * (k * 0.22 - 0.4) * s, y + 0.05 * s, z + Math.cos(a) * (k * 0.22 - 0.4) * s, (0.42 - k * 0.075) * s, (0.4 - k * 0.07) * s, 0.2 * s, a)      // 海螺
}
function iceCream() { const K = new Kit(); K.put(G.cone, 0xd89a4a, 0, 0.02, 0, 0.034, 0.12, 0.034, 0, Math.PI); K.put(G.ball, 0xfff4e0, 0, 0.1, 0, 0.042); K.put(G.ball, 0xffb0c0, 0, 0.15, 0, 0.036); K.put(G.ball, 0xe84050, 0.005, 0.187, 0, 0.013); return K.mesh(new T.MeshLambertMaterial({ vertexColors: true })) }
/** 冲浪板，平躺着，头朝 +z。 */
function surfboard(K, a, b, x = 0, y = 0, z = 0) { K.put(G.ball, a, x, y, z, 0.2, 0.035, 0.72); K.put(G.ball, b, x, y + 0.012, z, 0.06, 0.03, 0.66); K.put(G.ball, b, x, y + 0.004, z + 0.3, 0.16, 0.034, 0.1); K.put(G.box, shade(a, 0.6), x, y - 0.05, z - 0.5, 0.015, 0.09, 0.1) }

export function makeBeach({ scene, grain, cast, world, bits }) {
  const group = new T.Group(); scene.add(group)
  const K = new Kit(), L = new Kit(), draw = rng('beach'), gy = (x, z) => islandY(x, z)
  const set = (u, v, f = 0, k = K) => { const p = at(u, v, f); p.y = gy(p.x, p.z); k.frame = new T.Matrix4().compose(new T.Vector3(p.x, p.y, p.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.turn), new T.Vector3(1, 1, 1)); return p }
  const wood = 0xb98a52, two = grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'walls')

  // ---- 遮阳伞、躺椅、毛巾 ----
  const SETS = [[-5, 3.3, 0xff6a5a, 0.1], [-2.6, 5.2, 0x3fb0d8, -0.15], [3.4, 5, 0xffc23a, 0.2], [-5.6, 0.2, 0x5ac08a, 0.3], [7.4, 4.1, 0xf07ab0, -0.1]], rests = [], dry = []
  SETS.forEach(([u, v, col, f], i) => {
    const p = set(u, v, f), r = 1.12
    K.beam(0xf6ead2, [0, -0.1, 0], [0.06, 1.5, 0], 0.028); K.put(stripedCone(col, 0xfff8ea, 12), 1, 0.06, 1.44, 0, r, 0.42, r); K.put(G.ball, col, 0.07, 1.68, 0, 0.05)
    for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * TAU; K.put(G.box, Math.floor(k / 2) % 2 ? col : 0xfff8ea, 0.06 + Math.sin(a) * r * 0.985, 1.2, Math.cos(a) * r * 0.985, 0.28, 0.1, 0.012, a) }
    for (const s of i % 2 ? [-1] : [-1, 1]) {      // 躺椅：脚朝海
      const x = s * 0.5; for (const a of [-0.17, 0.17]) { K.beam(wood, [x + a, 0.17, 0.5], [x + a, 0.19, -0.2], 0.018); K.beam(wood, [x + a, 0.19, -0.2], [x + a, 0.47, -0.58], 0.018); K.beam(wood, [x + a, 0, 0.42], [x + a, 0.18, 0.42], 0.018); K.beam(wood, [x + a, 0, -0.3], [x + a, 0.24, -0.3], 0.018) }
      for (let k = 0; k < 7; k++) K.put(G.box, k % 2 ? 0xfff8ea : col, x, 0.195, 0.46 - k * 0.1, 0.36, 0.02, 0.1); for (let k = 0; k < 5; k++) K.put(G.box, k % 2 ? 0xfff8ea : col, x, 0.235 + k * 0.062, -0.24 - k * 0.082, 0.36, 0.02, 0.105, 0, 0.64)
      const q = at(u, v, 0), c = Math.cos(p.turn), n = Math.sin(p.turn); rests.push({ x: q.x + c * x, z: q.z - n * x, y: p.y, turn: p.turn, taken: i === 3 && s < 0 })
    }
    if (i % 2) { K.put(G.box, shade(col, 1.15), 0.62, 0.012, 0.1, 0.5, 0.02, 1.0, 0.1); for (const z of [-0.3, 0, 0.3]) K.put(G.box, 0xfff8ea, 0.62, 0.02, 0.1 + z, 0.49, 0.016, 0.07, 0.1) }
    K.put(G.cyl, 0xe8d8b8, 0.02, 0.12, 0.32, 0.12, 0.24, 0.12); K.put(G.cyl8, [0xff9a3a, 0xff6a8a, 0x8ad05a][i % 3], 0.02, 0.3, 0.32, 0.035, 0.12, 0.035); K.beam(0xffffff, [0.03, 0.3, 0.32], [0.07, 0.43, 0.32], 0.006)      // 小圆桌和果汁
    dry.push({ x: p.x, z: p.z, r: 1.05, top: p.y + 1.15, what: '沙滩伞' })
  })
  // ---- 大沙堡，旁边是 Punch 自己堆沙堡的地方 ----
  const big = set(0.4, 2.4); castle(K, 1, 1.15)
  const mine = { ...at(-0.9, 3.9), k: 0 }, M = []; mine.y = gy(mine.x, mine.z)
  for (let i = 1; i <= 10; i++) { const Q = new Kit(); castle(Q, i / 10, 0.62); const m = Q.mesh(two); m.position.set(mine.x, mine.y, mine.z); m.rotation.y = C.turn; m.visible = false; group.add(m); M.push(m) }
  const bucket = (u, v, col, full) => { set(u, v); K.put(G.cyl, col, 0, 0.08, 0, 0.075, 0.16, 0.075); K.put(G.cyl, shade(col, 1.2), 0, 0.16, 0, 0.085, 0.02, 0.085); if (full) K.put(G.dome, SAND, 0, 0.165, 0, 0.07, 0.04, 0.07); K.beam(shade(col, 0.8), [0.2, 0.02, 0.05], [0.36, 0.05, 0.2], 0.012); K.put(G.box, shade(col, 0.8), 0.17, 0.02, 0.02, 0.08, 0.015, 0.1, 0.8) }
  bucket(1.6, 3.1, 0xff5a5a, true); bucket(-0.1, 4.4, 0x3fa8e8, false); bucket(-1.7, 3.5, 0xffc23a, true)
  // ---- 排球场 ----
  const court = { u: 6, v: 0.6 }
  set(court.u, court.v); for (const z of [-1.45, 1.45]) { K.beam(0xfff2d8, [0, -0.1, z], [0, 1.12, z], 0.04); K.put(G.ball, 0xff6a5a, 0, 1.14, z, 0.06) }
  for (let k = 0; k <= 4; k++) K.beam(0xffffff, [0, 0.62 + k * 0.1, -1.45], [0, 0.62 + k * 0.1, 1.45], k === 4 ? 0.016 : 0.006); for (let k = 1; k < 20; k++) K.beam(0xffffff, [0, 0.62, -1.45 + k * 0.145], [0, 1.02, -1.45 + k * 0.145], 0.006)
  for (let i = 0; i < 4; i++) for (let k = 0; k < 14; k++) { const t = k / 14 + 0.035, [u, v, f] = [[-2.5 + 5 * t, -1.5, 0], [-2.5 + 5 * t, 1.5, 0], [-2.5, -1.5 + 3 * t, 1], [2.5, -1.5 + 3 * t, 1]][i]; set(court.u + u, court.v + v); K.put(G.box, 0xff8a6a, 0, 0.012, 0, f ? 0.05 : 0.37, 0.014, f ? 0.22 : 0.05) }
  // ---- 冰淇淋小车 ----
  const stall = set(-2.9, 0.2, 0.25), sc = Math.cos(stall.turn), ss = Math.sin(stall.turn), near = (x, z) => ({ x: stall.x + sc * x + ss * z, z: stall.z - ss * x + sc * z })
  K.put(G.box, 0xffe2ea, 0, 0.32, 0, 1.2, 0.4, 0.52); K.put(G.box, 0xfff8ee, 0, 0.54, 0, 1.3, 0.04, 0.62); for (let k = 0; k < 6; k++) K.put(G.box, k % 2 ? 0xff9ab0 : 0xfff8ee, -0.5 + k * 0.2, 0.32, 0.263, 0.2, 0.36, 0.01)
  for (const s of [-1, 1]) { K.put(new T.TorusGeometry(0.17, 0.03, 6, 20), 0xff9ab0, s * 0.63, 0.18, 0.05, 1, 1, 1, Math.PI / 2); K.beam(0xfff8ee, [s * 0.6, 0.5, -0.26], [s * 0.6, 1.5, -0.26], 0.022); K.beam(0xfff8ee, [s * 0.6, 0.5, 0.26], [s * 0.6, 1.42, 0.26], 0.022) }
  for (let k = 0; k < 8; k++) { const u = -0.63 + k * 0.18, col = k % 2 ? 0xfff8ee : 0x6ac8e0; K.put(G.box, col, u, 1.52, 0.2, 0.18, 0.025, 0.52, 0, 0.35); K.put(G.box, col, u, 1.52, -0.22, 0.18, 0.025, 0.48, 0, -0.35); K.put(G.ball, col, u, 1.4, 0.44, 0.09, 0.07, 0.02) }
  for (const [i, c] of [0xfff4e0, 0xffb0c0, 0x9ad8b0, 0x8a5a3a, 0xffd86a].entries()) { K.put(G.cyl, 0xd8e0e8, -0.46 + i * 0.23, 0.57, 0.05, 0.085, 0.04, 0.085); K.put(G.dome, c, -0.46 + i * 0.23, 0.585, 0.05, 0.075, 0.06, 0.075) }
  K.put(G.cone, 0xd89a4a, 0, 1.88, 0, 0.14, 0.42, 0.14, 0, Math.PI); K.put(G.ball, 0xfff4e0, 0, 2.14, 0, 0.17); K.put(G.ball, 0xffb0c0, 0, 2.33, 0, 0.14); K.put(G.ball, 0xe84050, 0.02, 2.48, 0, 0.05)      // 顶上的大甜筒
  K.put(G.box, shade(wood, 0.9), 0, 0.06, -0.55, 0.6, 0.18, 0.4)
  const sell = cast.hire('macaque-mum', { ...near(0, -0.52), turn: stall.turn }); sell.y = stall.y + 0.15; sell.play('wave', 0.6); world.addCircle({ x: stall.x, z: stall.z, r: 0.56 }); dry.push({ x: near(0, 0.4).x, z: near(0, 0.4).z, r: 0.6, top: stall.y + 1.3, what: '小车的布篷' })
  const seat = { ...near(0, 0.82), turn: stall.turn + Math.PI }
  // ---- 救生塔、插着的冲浪板 ----
  const guard = set(10, 2.2, -0.5); for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) K.beam(wood, [x * 1.3, -0.1, z * 1.3], [x, 1.25, z], 0.04)
  K.put(G.box, shade(wood, 1.15), 0, 1.27, 0, 1.0, 0.07, 1.0); for (const [x, z, a, b] of [[0, -0.48, 1, 0.04], [0.48, 0, 0.04, 1], [-0.48, 0, 0.04, 1]]) { K.put(G.box, 0xfff8ee, x, 1.62, z, a, 0.05, b); K.put(G.box, 0xff6a5a, x, 1.48, z, a, 0.12, b) }
  for (const x of [-0.46, 0.46]) for (const z of [-0.46, 0.46]) K.beam(0xfff8ee, [x, 1.3, z], [x, 2.12, z], 0.025); K.put(new T.ConeGeometry(0.86, 0.36, 4), 0xff6a5a, 0, 2.28, 0, 1, 1, 1, Math.PI / 4); for (let k = 0; k < 6; k++) K.beam(wood, [-0.2, 0.15 + k * 0.2, 0.78 - k * 0.055], [0.2, 0.15 + k * 0.2, 0.78 - k * 0.055], 0.018)
  for (const x of [-0.2, 0.2]) K.beam(wood, [x, 0, 0.82], [x, 1.3, 0.46], 0.022); for (let k = 0; k < 8; k++) K.put(new T.TorusGeometry(0.17, 0.05, 8, 4, TAU / 8), k % 2 ? 0xffffff : 0xff5a3a, 0.52, 1.0, 0.1, 1, 1, 1, Math.PI / 2, 0, k / 8 * TAU); world.addCircle({ x: guard.x, z: guard.z, r: 0.6 })
  const rack = { ...at(1.9, 6.1) }; for (const [i, [a, b]] of [[0x3fb0d8, 0xfff8ea], [0xff7a6a, 0xffe08a], [0xffd23a, 0x3a9a8a]].entries()) { const p = at(1.3 + i * 0.6, 6.1 + (i % 2) * 0.15), Q = new Kit(); surfboard(Q, a, b); const y = gy(p.x, p.z), F = new T.Matrix4().compose(new T.Vector3(p.x, y + 0.6, p.z), new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + 0.1, C.turn + (i - 1) * 0.15, 0, 'YXZ')), new T.Vector3(1, 1, 1)); for (const q of Q.parts) K.parts.push([q[0], q[1], F.clone().multiply(q[2])]); world.addCircle({ x: p.x, z: p.z, r: 0.13 }) }
  // ---- 大门、彩旗、灯串 ----
  set(0, -4.2); for (const x of [-1.5, 1.5]) { K.beam(wood, [x, -0.2, 0], [x, 2.15, 0], 0.085); K.put(G.ball, 0xffd23a, x, 2.25, 0, 0.13); K.put(G.ball, 0x3fb0d8, x, 0.1, 0.12, 0.16, 0.1, 0.1) } K.beam(wood, [-1.7, 1.98, 0], [1.7, 1.98, 0], 0.06)
  { const p = at(0, -4.2), s = new T.Mesh(new T.PlaneGeometry(2.1, 0.62), new T.MeshLambertMaterial({ map: words('沙滩乐园', 512, 150, '#2f9ac0', '#fff8e0'), emissive: 0x1a2a30, side: T.DoubleSide })); s.position.set(p.x, gy(p.x, p.z) + 2.02, p.z); s.rotation.y = C.turn + Math.PI; s.translateZ(0.075); group.add(s); const s2 = s.clone(); s2.rotation.set(0, C.turn, 0); s2.position.set(p.x, s.position.y, p.z); s2.translateZ(0.075); group.add(s2); s2.material = s.material }
  const flags = [0xff6a5a, 0xffd23a, 0x3fb0d8, 0x5ac08a, 0xf07ab0], POLE = [[-6.2, -2.8], [-1.5, -4.2], [1.5, -4.2], [5, -3.2], [9.2, -2.6], [11, 1]], tops = POLE.map(([u, v], i) => { const p = at(u, v), y = gy(p.x, p.z) + 2; if (i !== 1 && i !== 2) { set(u, v); K.beam(0xf6ead2, [0, -0.2, 0], [0, 2.05, 0], 0.04); world.addCircle({ x: p.x, z: p.z, r: 0.1 }) } return [p.x, y, p.z] })
  K.frame = L.frame = new T.Matrix4()
  for (let i = 0; i < tops.length - 1; i++) { if (i === 1) continue; const a = tops[i], b = tops[i + 1], n = 14; let q = a; for (let k = 1; k <= n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.45 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t]; K.beam(0xf6ead2, q, p, 0.008); if (k < n) (k % 2 ? K.put(new T.ConeGeometry(0.1, 0.2, 3), flags[(k >> 1) % 5], p[0], p[1] - 0.1, p[2], 1, 1, 0.12, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, Math.PI) : L.put(G.ball, 0xffd890, p[0], p[1] - 0.05, p[2], 0.05)); q = p } }
  // ---- 贝壳、海星、脚印一样的小坑、浮木 ----
  for (let i = 0; i < 70; i++) { const u = -8 + draw() * 19, p0 = at(u, 0), a = Math.atan2(p0.x, p0.z), r = coastR(p0.x, p0.z) - 5 + draw() * 5.5, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - mine.x, z - mine.z) < 0.9) continue; shell(K, i, x, gy(x, z) + 0.012, z, 0.07 + draw() * 0.05, draw() * 6) }
  { const p = set(-7, 5.2, 0.5); K.beam(0xc8b8a0, [-0.7, 0.06, 0], [0.5, 0.1, 0.1], 0.07); K.beam(0xc8b8a0, [0.1, 0.1, 0.05], [0.45, 0.4, -0.1], 0.035); void p }
  const still = K.mesh(two); group.add(still)
  const glow = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb060, emissiveIntensity: 0.1 }), bulbs = L.mesh(glow); bulbs.castShadow = false; group.add(bulbs)

  // ---- 会动的：浅水里的大浮圈、排球、浪、冲浪板 ----
  const floats = []
  const floatAt = (u, v, build, s = 1) => { const p = at(u, v), Q = new Kit(); build(Q); const m = Q.mesh(new T.MeshLambertMaterial({ vertexColors: true })); m.scale.setScalar(s); m.position.set(p.x, SEA, p.z); m.rotation.y = C.turn + u; group.add(m); floats.push({ m, ph: u * 1.7, x: p.x, z: p.z, a: C.turn + u, r: 0.62 * s }) }
  const ring = (Q, a, b, R = 0.5, r = 0.17) => { for (let i = 0; i < 12; i++) Q.put(new T.TorusGeometry(R, r, 10, 4, TAU / 12), i % 2 ? b : a, 0, 0.1, 0, 1, 1, 1, i / 12 * TAU, Math.PI / 2) }
  floatAt(-3.4, 12.4, Q => { ring(Q, 0xff8ab0, 0xff9cc0); let p = [0, 0.15, 0.46]; for (const q of [[0, 0.5, 0.62], [0, 0.82, 0.5], [0, 1.02, 0.6], [0, 1.0, 0.78]]) { Q.beam(0xff8ab0, p, q, 0.075); Q.put(G.ball, 0xff8ab0, ...q, 0.08); p = q } Q.put(G.ball, 0xff8ab0, 0, 0.99, 0.72, 0.12, 0.11, 0.14); Q.put(G.cone, 0x2a2a30, 0, 0.9, 0.9, 0.05, 0.16, 0.05, 0, 2.3); for (const s of [-1, 1]) { Q.put(G.ball, 0x20202a, s * 0.1, 1.03, 0.76, 0.02); Q.put(G.ball, 0xff7aa4, s * 0.5, 0.28, -0.1, 0.1, 0.16, 0.34) } }, 1.1)
  floatAt(0.6, 13, Q => { ring(Q, 0xffd93a, 0xffe36a); Q.put(G.ball, 0xffd93a, 0, 0.4, 0.5, 0.2); Q.put(G.ball, 0xffd93a, 0, 0.64, 0.52, 0.19); Q.put(G.ball, 0xf58a2a, 0, 0.6, 0.74, 0.1, 0.04, 0.1); for (const s of [-1, 1]) Q.put(G.ball, 0x20202a, s * 0.09, 0.7, 0.67, 0.025); Q.put(G.cone, 0xffd93a, 0, 0.3, -0.62, 0.14, 0.3, 0.1, 0, -0.7) })
  floatAt(4.6, 11.4, Q => ring(Q, 0xff5a5a, 0xffffff, 0.44, 0.14)); floatAt(-6.2, 12.6, Q => { for (let k = 0; k < 5; k++) Q.put(G.ball, k % 2 ? 0x8ad8f0 : 0xfff8ea, 0, 0.06, -0.5 + k * 0.25, 0.36, 0.09, 0.16); Q.put(G.ball, 0x8ad8f0, 0, 0.14, -0.64, 0.34, 0.11, 0.13) })
  const ball = beachBall(0.15); group.add(ball); const loose = beachBall(0.2); { const p = at(-0.4, 0.6); loose.position.set(p.x, gy(p.x, p.z) + 0.2, p.z); loose.rotation.set(0.5, 1, 0.3); group.add(loose) }
  const bK = new Kit(); surfboard(bK, 0xff7a6a, 0xffe08a); const board = bK.mesh(new T.MeshLambertMaterial({ vertexColors: true })); board.visible = false; scene.add(board)
  // 一道会卷的浪：剖面往前弯，顶上一溜白沫
  const wave = new T.Group(); wave.visible = false; scene.add(wave)
  { const nu = 40, prof = [[-2.6, 0], [-1.5, 0.14], [-0.7, 0.46], [-0.2, 0.78], [0.1, 0.9], [0.32, 0.86], [0.42, 0.72], [0.3, 0.44], [0.34, 0.2], [0.7, 0.04], [1.3, 0]], P = [], Cc = [], I = [], c = new T.Color()
    for (let i = 0; i <= nu; i++) { const x = (i / nu * 2 - 1) * 4.6, e = Math.max(0, 1 - Math.abs(x / 4.6) ** 2.4); prof.forEach(([z, y], k) => { P.push(x, y * e, z * (0.4 + 0.6 * e) - Math.abs(x) * 0.1); c.set([0x2f8aa8, 0x3494b0, 0x3fa2bc, 0x58b4c6, 0xb8dce4, 0xd4ecf0, 0xa8d6e0, 0x3a9ab4, 0x2f8ca8, 0x8cc4d0, 0x3f9cb4][k]); Cc.push(c.r, c.g, c.b) }); if (i) for (let k = 0; k < prof.length - 1; k++) { const a = (i - 1) * prof.length + k, b = a + prof.length; I.push(a, a + 1, b, b, a + 1, b + 1) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.9, shininess: 90, specular: 0x9fd8e8, emissive: 0x0a2a34 })); wave.add(m) }

  // ---- 玩的小猴子 ----
  const spot = (u, v) => { const p = at(court.u + u, court.v + v); return { x: p.x, z: p.z } }
  const A = ['浪浪', '贝贝', '小沙'].map((name, i) => { const p = spot(...[[1.7, 0.3], [-1.6, -0.7], [1.5, -0.9]][i]), a = cast.hire('macaque-kid', { ...p, turn: C.turn + (i === 1 ? Math.PI / 2 : -Math.PI / 2), scale: 0.86, name }); a.y = gy(p.x, p.z); return a })
  const lazy = cast.hire('macaque-dad', { x: rests.find(r => r.taken).x, z: rests.find(r => r.taken).z, turn: C.turn + 0.3, scale: 0.92 }); lazy.y = rests[0].y * 0 + gy(lazy.x, lazy.z) + 0.2; lazy.play('sit', 0.5); lazy.deep = true
  const rally = { from: 0, to: 1, k: 0, busy: false, a: new T.Vector3(), b: new T.Vector3() }
  const hand = o => new T.Vector3(o.x, (o.y ?? 0) + 0.62, o.z)
  rally.a.copy(hand(A[0])); rally.b.copy(hand(A[1]))
  let t = 0, open = true
  const out = { group, at, C, big, mine, M, court, spot, stall, seat, sell, rests, dry, rack, A, lazy, ball, rally, hand, board, wave, floats, iceCream, shell, gy, coast: coastR, meshes: [still], solids: [still] }
  out.castle = k => { mine.k = k; M.forEach((m, i) => { m.visible = k > 0 && i === Math.min(9, Math.max(0, Math.ceil(k * 10) - 1)) }) }
  out.update = (dt, night, season, rain, me) => {
    t += dt; glow.emissiveIntensity = 0.1 + night * 1.2
    for (const f of floats) { f.m.position.y = SEA + 0.02 + 0.035 * Math.sin(t * 1.3 + f.ph); f.m.position.x = f.x + 0.2 * Math.sin(t * 0.21 + f.ph); f.m.position.z = f.z + 0.2 * Math.cos(t * 0.17 + f.ph); f.m.rotation.y = f.a + 0.3 * Math.sin(t * 0.13 + f.ph); f.m.rotation.z = 0.05 * Math.sin(t * 1.1 + f.ph) }
    open = night < 0.6 && season !== 'winter' && rain < 0.3
    for (const a of A) a.shown = open; lazy.shown = open && rain < 0.2; sell.shown = night < 0.8
    const R = rally; ball.visible = open || R.busy
    if (!open || R.busy) return
    // 三只小猴子自己垫球玩
    R.k += dt / 1.15
    const k = Math.min(1, R.k); ball.position.lerpVectors(R.a, R.b, k); ball.position.y += 1.15 * 4 * k * (1 - k) * 0.55; ball.rotation.x += dt * 4; ball.rotation.z += dt * 2
    for (const a of A) { a.y = gy(a.x, a.z); if (a.busy) continue; a.face(ball.position.x, ball.position.z, dt, 5); if (a !== A[R.to] || R.k < 0.8) { if (a.clip !== 'cheer' || R.k > 0.35) a.play('stand') } else a.play('throw', 1.6) }
    if (R.k >= 1) { A[R.to].play('cheer', 1.2); R.from = R.to; R.to = R.from === 1 ? (Math.random() < 0.5 ? 0 : 2) : Math.random() < 0.8 ? 1 : 2 - R.from; R.a.copy(hand(A[R.from])); R.b.copy(hand(A[R.to])); R.k = 0; if (Math.random() < 0.12 && me && me.on && Math.hypot(me.x - C.x, me.z - C.z) < 14) A[R.from].say(pick(['接着！', '高一点！', 'Punch，来不来？', '好球！'])) }
  }
  return out
}

/** Punch 在沙滩上能做的事。 */
export function beachPlay({ beach: B, me, ui, bits, world, act, herd, scene }) {
  const { wait } = me, S = { season: 'spring', night: 0 }
  const D = (p, q = me) => Math.hypot(p.x - q.x, p.z - q.z)
  function* choose(text, list) { const q = ui.ask(text, list); while (q.value === null) yield; return q.value }

  function* build() {
    const m = B.mine, a = B.C.turn
    yield* me.walkTo(m.x - Math.sin(a) * 0.85, m.z - Math.cos(a) * 0.85); me.turn = a; me.shot = { yaw: a + 0.7, pitch: 0.28, dist: 2.7 }
    if (B.mine.k >= 1) { me.say('浪把它收走啦，再堆一座。', 2.6); B.castle(0); yield* wait(1.4) } else me.say('奥兰，我们盖一座家。', 2.8)
    me.play('cheer'); yield* wait(1.2)
    const pal = herd.pals.find(p => D(p) < 5)
    for (let i = B.mine.k * 10 + 1; i <= 10; i++) {
      me.play(i % 3 ? 'stir' : 'groom', 1.5); let t = 0; while (t < 1.15) { t += yield }
      B.castle(i / 10); bits.burst(m.x, m.y + 0.1 + i * 0.05, m.z, { kind: 'dust', n: 5, color: 0xf0d8a0, speed: 0.4, up: 0.5, floor: m.y })
      if (i === 3) me.say('先压实，再把桶倒过来。', 2.6); if (i === 6) (pal || me).say(pal ? '我来挖护城河！' : '再来四座塔。', 2.6); if (i === 8) me.say('轻一点……轻一点……', 2.4)
    }
    me.play('cheer'); me.say('完工！最高那间给奥兰住。', 3); if (pal) { pal.play('cheer'); pal.say('哇——比大沙堡还好看！') } yield* wait(3)
  }
  function* volley() {
    const R = B.rally, home = B.spot(-1.55, 0.35), [mate, , ] = [B.A[1]], you = B.A[0]
    yield* me.walkTo(home.x, home.z, { run: true }); me.turn = B.C.turn + Math.PI / 2; mate.guided = true
    me.shot = { yaw: B.C.turn - Math.PI / 2 - 0.35, pitch: 0.24, dist: 3.6, lift: 0.2 }
    you.say('球来了，看准了垫！'); me.say('来吧！'); me.play('cheer'); ui.toast('球快落到手上的时候，按「垫球」（E）', 5); R.busy = true; B.ball.visible = true
    let n = 0, miss = 0, speed = 1.7, from = B.hand(you), to = new T.Vector3(), hit = false
    const fly = function* (a, b, sec, up) { let t = 0; while (t < sec) { const dt = yield; t += dt; const k = Math.min(1, t / sec); B.ball.position.lerpVectors(a, b, k); B.ball.position.y += up * 4 * k * (1 - k); B.ball.rotation.x += dt * 5; me.face(B.ball.position.x, B.ball.position.z, dt, 4); you.face(B.ball.position.x, B.ball.position.z, dt, 4); if (sec - t < 0.62 && fly.mine) fly.mine(t) } }
    try {
      yield* wait(1.2)
      while (n < 12 && miss < 3) {
        you.play('throw', 1.6); to.set(me.x + Math.sin(me.turn) * 0.16, me.y + 0.62, me.z + Math.cos(me.turn) * 0.16); hit = false; let shown = false
        fly.mine = () => { if (!shown) { shown = true; ui.setActions([{ id: 'hit' + n, label: '垫球！', run: () => { hit = true; me.play('throw', 1.7) } }]) } }
        yield* fly(from, to, speed, 0.85); fly.mine = null; let late = 0; while (!hit && late < 0.22) { late += yield; B.ball.position.y -= 0.02 } ui.setActions([])
        if (hit) { n++; speed = Math.max(1.15, speed - 0.05); bits.burst(to.x, to.y, to.z, { n: 6, color: 0xfff0b0, speed: 0.7, up: 0.6, floor: me.y }); if (n % 3 === 0) me.say(pick(['好球！', `${n} 个了！`, '再来再来！'])); you.play('cheer'); from = B.hand(you); yield* fly(to.clone(), from, 1.15, 0.75) }
        else { miss++; me.play(miss === 1 ? 'sour' : 'stomp'); me.say(pick(['哎呀，球亲了我一下。', '它拐弯了！', '没接到……再来！'])); you.say(pick(['没事没事！', '哈哈哈，下一个！'])); const g = to.clone(); g.y = me.y + 0.15; yield* fly(to.clone(), g, 0.35, 0.05); yield* wait(1.2); from = B.hand(you) }
      }
      const say = n >= 12 ? '十二个！你是沙滩球王！' : n >= 5 ? `一共接了 ${n} 个，厉害！` : '下次我扔慢一点。'
      you.say(say, 3); for (const a of B.A) a.play('cheer'); me.play('cheer'); me.say(n >= 5 ? '奥兰，你数了吗？' : '明天再练！', 3); yield* wait(3)
    } finally { R.busy = false; R.k = 0; R.from = 1; R.to = 0; R.a.copy(B.hand(B.A[1])); R.b.copy(B.hand(B.A[0])); mate.guided = false; ui.setActions([]) }
  }
  const found = []; for (let i = 0; i < 6; i++) { const K = new Kit(); B.shell(K, i * 2 + 1, 0, 0.02, 0, 0.17, i); const m = K.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x503020 })); m.visible = false; scene.add(m); found.push(m) }
  function* shells() {
    const a0 = Math.atan2(me.x, me.z), spots = []
    for (let k = 0; spots.length < 6 && k < 400; k++) { const p = B.at(-7 + Math.random() * 17, 0), a = Math.atan2(p.x, p.z), r = B.coast(p.x, p.z) - 4.5 + Math.random() * 5, x = Math.sin(a) * r, z = Math.cos(a) * r; if (world.blocked(x, z) || spots.some(q => Math.hypot(q.x - x, q.z - z) < 1.8)) continue; spots.push({ x, z, y: world.ground(x, z) }) }
    void a0; spots.forEach((p, i) => { found[i].position.set(p.x, p.y, p.z); found[i].visible = true })
    me.say('退潮了，海留下了礼物。', 3); me.play('look_up'); yield* wait(1.4); me.steer = true; ui.toast('沿着海边走，找六枚会发亮的贝壳。按 N 不找了', 6)
    let n = 0, t = 0
    try {
      while (n < spots.length && t < 120) { const dt = yield; t += dt; spots.forEach((p, i) => { if (p.got) return; found[i].position.y = p.y + 0.02 + 0.03 * Math.abs(Math.sin(t * 2.4 + i)); found[i].rotation.y = t + i; found[i].material.emissiveIntensity = 0.8 + 0.6 * Math.sin(t * 4 + i); if (D(p) < 0.5) { p.got = true; n++; found[i].visible = false; bits.burst(p.x, p.y + 0.1, p.z, { n: 12, color: 0xfff0c0, speed: 0.6, up: 1.3, floor: p.y }); me.say(['一枚小扇子！', '里面有海的声音。', '粉色的，给奥兰。', '这个像月亮。', '还差一枚！', '找齐啦！'][n - 1], 2.6) } }) }
    } finally { me.steer = false; for (const f of found) f.visible = false }
    if (n < 6) return
    me.play('cheer'); yield* wait(1.2)
    const k = yield* choose('六枚贝壳，都亮晶晶的。', ['串成项链送给奥兰', '摆在沙堡上', '还给大海'])
    me.play(k === 0 ? 'feed' : k === 1 ? 'groom' : 'throw'); me.say(['奥兰，你今天最好看。', '这样沙堡就有窗户啦。', '海，谢谢你，留给别的小猴子吧。'][k], 3.4); if (k === 1 && B.mine.k < 1) B.castle(1); yield* wait(3)
  }
  function* surf() {
    const b = B.board, p0 = B.at(1.9, 6.6); yield* me.walkTo(p0.x, p0.z, { run: true }); me.say('浪来了浪来了！'); me.play('cheer'); yield* wait(0.9)
    const a1 = SEA_TURN + 0.2, far = polar(0.42, 90), near = polar(0.2, B.coast(Math.sin(a1) * 70, Math.cos(a1) * 70) + 1.6), dir = { x: near.x - far.x, z: near.z - far.z }, L = Math.hypot(dir.x, dir.z); dir.x /= L; dir.z /= L
    const ride = Math.atan2(dir.x, dir.z)
    yield* me.walkTo(...(() => { const q = polar(0.2, B.coast(near.x, near.z) - 1); return [q.x, q.z] })(), { run: true })
    b.visible = true; b.position.set(near.x, SEA + 0.04, near.z); b.rotation.set(0, ride + Math.PI, 0); herd.stay = { x: me.x, z: me.z, turn: ride + Math.PI, speed: 0 }
    try {
      yield* me.hop(near.x, near.z, SEA + 0.07, 0.4); me.ride = true; me.lock = true; me.shot = { yaw: ride + 0.5, pitch: 0.2, dist: 3.4 }
      // 趴着划出去
      let t = 0; me.say('先划出去……', 2.4)
      while (t < 5.5) { const dt = yield; t += dt; const k = Math.min(1, t / 5.5), e = k * k * (3 - 2 * k); me.x = near.x + (far.x - near.x) * e; me.z = near.z + (far.z - near.z) * e; const h = SEA + 0.07 + 0.04 * Math.sin(t * 2.4); me.y = h; me.turn = ride + Math.PI; me.play('walk4', 1.2); b.position.set(me.x, h - 0.03, me.z); if (Math.random() < dt * 5) bits.burst(me.x, SEA + 0.05, me.z, { n: 3, color: 0xffffff, speed: 0.5, up: 0.6, floor: SEA }) }
      t = 0; me.say('转过来，等那一道！', 2.2); while (t < 1.4) { const dt = yield; t += dt; me.turn = ride + Math.PI * (1 - Math.min(1, t / 1.2)); b.rotation.y = me.turn; me.play('sit') }
      // 站起来，左右压板
      ui.toast('左右推摇杆（A D）压着浪拐弯', 4); B.wave.visible = true; let s = 0, side = 0, v = 0, spray = 0, said = 0; const len = L; me.say('站起来！！', 2.4); me.shot = { yaw: ride + 0.95, pitch: 0.12, dist: 3.8 }
      while (s < len) {
        const dt = yield, w = me.wish(); const rise = Math.min(1, s / 3), fall = Math.min(1, (len - s) / 3)
        s += dt * 2.3; v += ((w ? w.x : Math.sin(s * 0.8) * 0.5) * -1.5 - v) * Math.min(1, dt * 3); side = Math.max(-2.4, Math.min(2.4, side + v * dt))
        const cx = far.x + dir.x * s, cz = far.z + dir.z * s, h = SEA + 0.07 + 0.2 * rise * fall
        me.x = cx + dir.z * side; me.z = cz - dir.x * side; me.y = h; me.turn = ride + v * 0.35 + 0.5; me.roll = -v * 0.16; me.play('cheer', 0.3)
        b.position.set(me.x, h - 0.03, me.z); b.rotation.set(-0.12, ride + v * 0.35, -v * 0.14, 'YXZ'); B.wave.position.set(cx - dir.x * 0.6 + dir.z * side * 0.75, SEA - 0.06, cz - dir.z * 0.6 - dir.x * side * 0.75); B.wave.rotation.y = ride; B.wave.scale.set(1, Math.max(0.02, rise * fall), 1)
        if ((spray -= dt) < 0) { spray = 0.07; bits.burst(me.x - dir.x * 0.5, SEA + 0.12, me.z - dir.z * 0.5, { n: 4, color: 0xffffff, speed: 0.8, up: 1.1, floor: SEA }) }
        if (said === 0 && s > len * 0.35) { said = 1; me.say('哇啊啊啊——！', 2.2) } if (said === 1 && s > len * 0.7) { said = 2; me.say('奥兰抱紧我！', 2.2) }
      }
      me.roll = 0; B.wave.visible = false; bits.burst(me.x, SEA + 0.1, me.z, { n: 40, color: 0xffffff, speed: 1.8, up: 2.2, floor: SEA })
    } finally { me.ride = false; me.lock = false; me.roll = 0; B.wave.visible = false; b.visible = false; herd.stay = null }
    const q = polar(0.2, B.coast(near.x, near.z) - 1.4); yield* me.hop(q.x, q.z, world.ground(q.x, q.z), 0.4); me.play('cheer'); me.say(pick(['我骑在大海背上了！', '再来一次！再来一次！', '浪花钻进耳朵了。']), 3); yield* wait(2.4)
  }
  function* ice() {
    yield* me.walkTo(B.seat.x, B.seat.z); me.turn = B.seat.turn; me.shot = { yaw: B.stall.turn + 0.7, pitch: 0.18, dist: 2.6, lift: 0.2 }
    B.sell.play('wave'); B.sell.say(S.season === 'winter' ? '冬天吃冰的？好，热可可味！' : '香蕉味、桃子味，转两圈！', 3); me.play('look_up'); yield* wait(2.6); B.sell.play('stir', 1.5); yield* wait(1.6)
    const c = B.iceCream(); me.give(c); me.play('eat'); me.say('凉——！又甜又凉！', 3); let t = 0; while (t < 4.5) { t += yield; c.scale.setScalar((1 - 0.5 * t / 4.5) / 0.52) }
    me.give(null); me.play('sour'); me.say('脑门冻住了……', 2); yield* wait(1.8); me.play('cheer'); B.sell.say('慢点吃，化不掉的。', 2.4); yield* wait(1.8); B.sell.play('wave', 0.6)
  }
  function* rest(r) {
    const s = Math.sin(r.turn), c = Math.cos(r.turn); yield* me.walkTo(r.x + s * 0.72, r.z + c * 0.72); yield* me.hop(r.x + s * 0.02, r.z + c * 0.02, r.y + 0.2, 0.2); me.ride = true; me.turn = r.turn; me.shot = { yaw: r.turn + 2.5, pitch: 0.2, dist: 2.9 }
    try { let t = 0, n = 0; const L = S.night > 0.5 ? ['海黑黑的，可是一点也不吓人。', '星星掉进海里了。', '奥兰，你听，海在打呼噜。'] : ['一朵云，像奥兰。', '浪来，浪走，浪又来。', '沙子暖暖的。', '我们哪儿也不用去。']; me.play('sit'); while (t < 46) { t += yield; if (t > 3 + n * 10 && n < L.length) me.say(L[n++], 4); me.play(t % 16 < 9 ? 'sit' : 'look_up', 0.6) } } finally { me.ride = false; me.x = r.x + s * 0.75; me.z = r.z + c * 0.75; me.y = world.ground(me.x, me.z) }
  }
  function offers(at) {
    const L = []; if (Math.hypot(me.x - B.C.x, me.z - B.C.z) > 15) return L
    const open = S.night < 0.6 && S.season !== 'winter'
    if (at(B.seat, 1.3) && S.night < 0.8) L.push(act('icecream', '来一支冰淇淋', ice))
    if (at(B.mine, 1.9)) L.push(act('castle', B.mine.k >= 1 ? '重新堆一座沙堡' : '堆沙堡', build))
    if (open && B.A[0].shown && at(B.spot(0, 0), 3.2)) L.push(act('volley', '打沙滩排球', volley))
    if (S.season !== 'winter' && at(B.rack, 1.9)) L.push(act('surf', '去冲浪', surf))
    const r = B.rests.find(r => !r.taken && at(r, 1.1)); if (r) L.push(act('rest', '躺在伞下听海', () => rest(r)))
    if (L.length < 3 && Math.hypot(me.x, me.z) > B.coast(me.x, me.z) - 5) L.push(act('shells', '捡贝壳', shells))
    return L
  }
  const e = B.at(0, 0.2)
  return { offers, trips: [['沙滩乐园', { x: e.x, z: e.z, turn: B.C.turn }]], sync: (season, night) => { S.season = season; S.night = night } }
}
