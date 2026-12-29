// 鸟（第九轮重做）。原来的鸟是一个球加两块方板，颜色又深，看着像乌鸦。现在每种鸟的身子是一圈圈放样出来的流线形，
// 翅膀按羽毛的轮廓画，扇动时从肩到翅尖弯着走。一共九种：
//   白鸽：广场上一群一群，踱步、啄地，Punch 跑近了扑棱棱飞起来，绕一圈再落回去；神树四周还有一群绕着飞。
//   鹦鹉：金刚鹦鹉（红、蓝黄）、绿鹦鹉、白凤头鹦鹉，停在树上，隔一会儿换一棵树；走近了会跟你打招呼。
//   小鸣禽：黄的、橙肚子的、蓝的，停在枝头，一跳一跳。
//   老鹰：展着翅膀在高处盘旋，过一阵子飞来几只，又飞走。接 Punch 落地的也是它。
//   白鹭：站在湖边。海鸥：海湾上空。燕子：春天和夏天，深蓝的背、白肚子、剪刀尾巴。大雁和野鸭：秋天（autumn.js 用）。
// 下雨的时候，天上飞的都躲雨去了，树上的还在。这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../kit/tools.js'
import { PLACES, LAKES, coastR } from '../config/layout.js'
import { spotIn } from '../gameplay/world.js'
import { perchAt } from '../world/vegetation/trees.js'

const TAU = Math.PI * 2, pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const C = h => new T.Color(h)
const mix = (a, b, t) => C(a).lerp(C(b), clamp(t, 0, 1))

// 每种鸟：len 身长，fat 胖瘦，span 单边翅膀多长，chord 翅膀多宽，tail 尾巴 [长, 张开多宽, 分叉]，
// body(t, up) 身上的颜色（t 从尾到头 0 到 1，up 从肚子到背 -1 到 1），wing(s, c) 翅膀的颜色（s 从肩到翅尖，c 从前缘到后缘）
const KINDS = {
  dove: { len: 0.34, fat: 1.05, span: 0.36, chord: 0.17, tail: [0.15, 0.1, 0], beak: 0xe8a08a, hook: 0.2, feet: 0xe07a6a, body: (t, up) => mix(0xffffff, 0xe4e8f0, up * 0.5 + 0.1), wing: (s, c) => mix(0xffffff, 0xdfe5ee, c * 0.8) },
  macaw: { len: 0.42, fat: 0.85, span: 0.4, chord: 0.17, tail: [0.48, 0.035, 0.1], beak: 0xf0e8d8, hook: 1, feet: 0x5a4a40, body: (t, up) => t > 0.8 && up < 0.35 && t < 0.93 ? C(0xfff4ec) : C(0xe0281e), wing: (s, c) => c < 0.36 ? C(0xe0281e) : c < 0.62 ? C(0xf8c62a) : C(0x2a6ad8), end: 0x2a5ac8 },
  bluegold: { len: 0.42, fat: 0.85, span: 0.4, chord: 0.17, tail: [0.48, 0.035, 0.1], beak: 0x2a2622, hook: 1, feet: 0x5a4a40, body: (t, up) => t > 0.82 && up < 0.4 && t < 0.93 ? C(0xfdf6ee) : up > 0.05 ? C(0x1f8ad8) : C(0xf8b820), wing: (s, c) => mix(0x2a9ae4, 0x1b5cc0, c * 0.7 + s * 0.4), end: 0x1a6ac8 },
  parrot: { len: 0.3, fat: 1, span: 0.27, chord: 0.14, tail: [0.2, 0.045, 0], beak: 0xe8483a, hook: 1, feet: 0x8a7a6a, body: (t, up) => t > 0.82 ? mix(0x7ad83a, 0xf8d84a, t > 0.9 ? 0.7 : 0) : mix(0x9ae04a, 0x3aa83a, up * 0.5 + 0.5), wing: (s, c) => s > 0.6 ? C(0x2a7ad0) : mix(0x4ab83a, 0x2a8a3a, c), end: 0x2a8ac0 },
  cockatoo: { len: 0.36, fat: 1.05, span: 0.34, chord: 0.19, tail: [0.16, 0.09, 0], beak: 0x4a4644, hook: 1, feet: 0x6a6460, crest: 0xf8d040, body: () => C(0xffffff), wing: (s, c) => mix(0xffffff, 0xfdf0c0, c) },
  canary: { len: 0.19, fat: 1.15, span: 0.16, chord: 0.085, tail: [0.09, 0.03, 0.2], beak: 0xf0a05a, hook: 0.1, feet: 0xd08a6a, body: () => C(0xfbd83a), wing: (s, c) => mix(0xf8d23a, 0x8a8a4a, c * 0.9) },
  robin: { len: 0.19, fat: 1.2, span: 0.16, chord: 0.085, tail: [0.09, 0.03, 0.1], beak: 0x4a4038, hook: 0.1, feet: 0x8a5a4a, body: (t, up) => up < 0.1 && t > 0.45 ? C(0xf07a2e) : up < -0.2 ? C(0xfaf2e6) : C(0xa8845a), wing: (s, c) => mix(0xb08a5e, 0x8a6a48, c) },
  bluebird: { len: 0.19, fat: 1.15, span: 0.16, chord: 0.085, tail: [0.09, 0.03, 0.1], beak: 0x3a3a44, hook: 0.1, feet: 0x6a5a5a, body: (t, up) => up < -0.1 ? (t > 0.5 ? C(0xf2a060) : C(0xffffff)) : C(0x3a94ec), wing: (s, c) => mix(0x3a94ec, 0x2a5cb0, c * 0.8) },
  swallow: { len: 0.22, fat: 0.75, span: 0.27, chord: 0.085, tail: [0.19, 0.06, 1], sweep: 0.75, beak: 0x3a3a44, hook: 0.1, feet: 0x6a5a5a, body: (t, up) => up < 0 ? (t > 0.82 ? C(0xd8603a) : C(0xfffaf0)) : C(0x3f6cc4), wing: (s, c) => mix(0x4a78cc, 0x34549a, c) },
  eagle: { len: 0.62, fat: 0.95, span: 0.98, chord: 0.32, tail: [0.26, 0.14, 0], fingers: 6, beak: 0xf4b428, hook: 1, feet: 0xf0b030, body: (t, up) => t > 0.76 ? C(0xfffaf0) : mix(0x8a5c34, 0x6a4426, up * 0.5 + 0.5), wing: (s, c) => c < 0.35 ? mix(0x9a6c40, 0x7a5230, s) : mix(0xa87c4e, 0x5a3c24, c * 0.6 + s * 0.4), end: 0xfff6e8 },
  gull: { len: 0.34, fat: 0.9, span: 0.5, chord: 0.13, tail: [0.11, 0.06, 0], sweep: 0.35, beak: 0xf8b830, hook: 0.5, feet: 0xf0a040, body: () => C(0xffffff), wing: (s, c) => s > 0.88 ? C(0x4a4e58) : mix(0xc4d2e0, 0xf4f8fc, c) },
  egret: { len: 0.42, fat: 0.62, span: 0.48, chord: 0.2, tail: [0.1, 0.05, 0], neck: 0.3, legs: 0.3, beak: 0xf2b840, long: 2.4, hook: 0, feet: 0x3a3836, body: () => C(0xffffff), wing: (s, c) => mix(0xffffff, 0xeaf0f8, c) },
  crane: { len: 0.5, fat: 0.66, span: 0.66, chord: 0.24, tail: [0.12, 0.07, 0], neck: 0.36, legs: 0.42, beak: 0x8a8468, long: 2, hook: 0, feet: 0x2e2c2a, body: (t, up) => t > 0.92 && up > 0.45 ? C(0xe02a22) : t > 0.89 ? C(0xfafafa) : t > 0.79 ? C(0x26262c) : C(0xffffff), wing: (s, c) => (s < 0.55 && c > 0.6) || s > 0.92 ? C(0x2a2a30) : C(0xfdfdfd), end: 0x2a2a30 },
  goose: { len: 0.5, fat: 0.9, span: 0.6, chord: 0.2, tail: [0.12, 0.08, 0], neck: 0.22, beak: 0xf0a040, long: 1.2, hook: 0, feet: 0xf0a040, body: (t, up) => t > 0.8 ? C(0xb89a78) : up < -0.2 ? C(0xf2ead8) : C(0xa88a68), wing: (s, c) => mix(0xb09270, 0x6a543e, c * 0.5 + s * 0.4) },
  duck: { len: 0.38, fat: 1.05, span: 0.36, chord: 0.14, tail: [0.09, 0.05, 0], beak: 0xf2c040, long: 1.2, hook: 0, feet: 0xf0a040, body: (t, up) => t > 0.78 ? C(0x2a9a6a) : t > 0.73 ? C(0xffffff) : t > 0.55 ? C(0x9a5c38) : mix(0xe8e0d0, 0xa89880, up * 0.5 + 0.5), wing: (s, c) => s < 0.5 && c > 0.5 ? C(0x3a7ad8) : mix(0xc0b09a, 0x7a6a58, c) },
}

/** 攒三角形：位置、颜色，和「这一点在翅膀上离肩膀多远」。 */
class Mesh3 {
  constructor() { this.P = []; this.C = []; this.W = []; this.I = [] }
  v(x, y, z, c, side = 0, d = 0) { this.P.push(x, y, z); this.C.push(c.r, c.g, c.b); this.W.push(side, d); return this.P.length / 3 - 1 }
  tri(a, b, c) { this.I.push(a, b, c) }
  quad(a, b, c, d) { this.I.push(a, b, c, a, c, d) }
  geo() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3)); g.setAttribute('wing', new T.Float32BufferAttribute(this.W, 2)); g.setIndex(this.I); g.computeVertexNormals(); return g
  }
}
/** 一串圆圈连成的身子：rings 是 [x, y, z, 横半径, 竖半径, 颜色函数(up)]。 */
function loft(M, rings, seg = 12) {
  const rows = rings.map(([x, y, z, rx, ry, col]) => Array.from({ length: seg }, (_, i) => { const a = i / seg * TAU, up = Math.sin(a); return M.v(x + Math.cos(a) * rx, y + up * ry, z, col(up)) }))
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; M.quad(rows[r][i], rows[r + 1][i], rows[r + 1][j], rows[r][j]) }
}
/** perched：停着的样子（身子立起来、翅膀收着、有脚）。feet 在原点。 */
function birdGeometry(kind, perched) {
  const K = KINDS[kind], M = new Mesh3(), L = K.len, R = L * 0.19 * K.fat, neck = (K.neck || 0) * (perched ? 1 : 0.8)
  // ---- 身子：从尾根到胸，再到脖子和头。先按平飞摆（头朝 +z），停着时整个身子抬起来，头再放平
  const prof = [[0, 0.16], [0.1, 0.42], [0.24, 0.76], [0.4, 0.98], [0.54, 1], [0.66, 0.86], [0.74, 0.64]]
  const tilt = perched ? (kind === 'dove' || kind === 'gull' || kind === 'duck' || kind === 'goose' ? 0.32 : kind === 'egret' || kind === 'crane' ? 0.5 : 0.95) : 0, ct = Math.cos(tilt), st = Math.sin(tilt)
  const place = (y, z) => [y * ct + z * st, z * ct - y * st]           // 绕肚子中间抬头
  const b0 = M.P.length
  const rings = prof.map(([t, r]) => [0, 0, (t - 0.46) * L, R * r, R * r * 0.95, up => K.body(t, up)])
  loft(M, rings)
  for (let i = b0; i < M.P.length; i += 3) { const [y, z] = place(M.P[i + 1], M.P[i + 2]); M.P[i + 1] = y; M.P[i + 2] = z }
  // ---- 脖子和头：一路连到喙
  const [sy, sz] = place(0, 0.28 * L), hr = R * (kind === 'egret' || kind === 'crane' || kind === 'goose' ? 0.5 : kind === 'eagle' ? 0.6 : 0.68)
  const head = perched ? [0, sy + neck * 0.95 + hr * (tilt > 0.6 ? 0.75 : 0.9), sz + neck * 0.25 + hr * 0.55] : [0, sy + hr * 0.25, sz + neck + hr * 0.75]
  if (neck) { const n = 7, rows = []; for (let i = 0; i <= n; i++) { const t = i / n, bend = perched && (kind === 'egret' || kind === 'crane') ? Math.sin(t * TAU) * 0.05 : 0; rows.push([0, sy + (head[1] - sy) * t, sz + (head[2] - sz) * t + bend, hr * (1.15 - 0.35 * t), hr * (1.15 - 0.35 * t), () => K.body(0.8 + 0.1 * t, 0)]) } loft(M, rows, 8) }
  else loft(M, [0, 0.35, 0.7, 1].map(t => [0, sy + (head[1] - sy) * t, sz + (head[2] - sz) * t, R * 0.66 * (1 - t) + hr * 0.98 * t, (R * 0.62) * (1 - t) + hr * 0.98 * t, up => K.body(0.74 + 0.1 * t, up)]), 12)
  const hs = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI, rr = Math.cos(a) * hr; hs.push([0, head[1], head[2] + Math.sin(a) * hr * 1.06, rr, rr, up => K.body(0.86 + 0.14 * (i / 8), up)]) } loft(M, hs, 12)
  // 眼睛：一圈浅色，中间黑亮
  for (const s of [-1, 1]) { const c = [s * hr * 0.8, head[1] + hr * 0.24, head[2] + hr * 0.5]; loft(M, [[c[0] - s * hr * 0.1, c[1], c[2] - hr * 0.2, hr * 0.02, hr * 0.02, () => C(0x15120f)], [c[0], c[1], c[2], hr * 0.17, hr * 0.2, () => C(0x15120f)], [c[0] - s * hr * 0.1, c[1], c[2] + hr * 0.2, hr * 0.02, hr * 0.02, () => C(0x15120f)]], 8) }
  // 喙：直的、或者像鹦鹉老鹰那样勾下来
  { const bl = hr * (K.long || (K.hook > 0.6 ? 0.85 : 0.8)), bw = hr * (K.hook > 0.6 ? 0.42 : 0.24), rows = []; for (let i = 0; i <= 5; i++) { const t = i / 5; rows.push([0, head[1] - hr * 0.08 - K.hook * hr * 0.75 * t * t, head[2] + hr * 0.86 + bl * (t - (K.hook > 0.6 ? 0.35 * t * t : 0)), bw * (1 - t * 0.97) , bw * 1.15 * (1 - t * 0.97), () => C(K.beak)]) } loft(M, rows, 8) }
  if (K.crest) for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.24, l = hr * (1.7 - Math.abs(i - 1.5) * 0.18), x = (i % 2 - 0.5) * hr * 0.2, y0 = head[1] + hr * 0.8, z0 = head[2] + hr * 0.2 - i * hr * 0.16, p = M.v(x - hr * 0.1, y0, z0, C(K.crest)), q = M.v(x + hr * 0.1, y0, z0, C(K.crest)), r = M.v(x, y0 + Math.cos(a) * l, z0 - Math.sin(a) * l, C(K.crest)); M.tri(p, q, r) }
  // ---- 尾巴：一片片窄羽毛排成扇面
  { const [tl, tw, fork] = K.tail, n = 7, spread = perched ? 0.55 : 1
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1) - 0.5) * 2, l = tl * (1 - 0.1 * Math.abs(u) + fork * (Math.abs(u) - 0.5) * 0.9), x1 = u * tw * spread, w = Math.max(0.012, tw * 0.3) * (perched ? 0.8 : 1), col = mix(K.end ?? K.wing(0.7, 0.5).getHex(), 0xffffff, 0.06 * (i % 2)), base = K.body(0.02, 1)
      const pts = [[u * R * 0.12 - 0.008, R * 0.1, -0.4 * L, base], [u * R * 0.12 + 0.008, R * 0.1, -0.4 * L, base], [x1 * 0.7 + w * 0.5, 0, -0.44 * L - l * 0.75, col], [x1, 0, -0.44 * L - l, col], [x1 * 0.7 - w * 0.5, 0, -0.44 * L - l * 0.75, col]].map(([x, y, z, c]) => { const [Y, Z] = place(y + Math.abs(u) * -0.006, z); return M.v(x, Y, Z, c) })
      M.tri(pts[0], pts[1], pts[2]); M.tri(pts[0], pts[2], pts[4]); M.tri(pts[4], pts[2], pts[3])
    }
  }
  // ---- 翅膀
  const hinge = R * 0.62
  for (const s of [-1, 1]) {
    if (!perched) {
      const n = 16, rows = [], sweep = K.sweep ?? 0.2, fing = K.fingers || 0, z0 = 0.2 * L
      for (let i = 0; i <= n; i++) {
        const t = i / n, d = t * K.span * (fing ? 0.78 : 1)
        // 前缘先往前拱到手腕再往后收，后缘一片片羽毛尖，锯齿似的
        const lead = z0 + K.chord * (0.28 * Math.sin(Math.min(1, t * 2) * Math.PI / 2) - sweep * 1.7 * Math.max(0, t - 0.42) ** 1.35 * 1.6), ch = K.chord * (fing ? 1 - 0.28 * t * t : Math.sqrt(Math.max(0.0025, 1 - t ** 3.2)) * (1 - 0.25 * t)), tip = (i % 2 ? 0.93 : 1.04)
        rows.push([0, 0.16, 0.45, 0.75, 1].map(c => M.v(s * (hinge + d), R * 0.35 + 0.1 * K.chord * Math.sin(Math.min(1, c * 1.6) * Math.PI) * (1 - t * 0.6), lead - ch * c * (c === 1 ? tip : 1), K.wing(t, c), s, d)))
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) M.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k])
      // 老鹰翅尖像手指一样张开
      for (let f = 0; f < fing; f++) { const u = f / (fing - 1), d0 = K.span * 0.72, a = 0.28 - u * 1.25, l = K.span * (0.36 - 0.1 * Math.abs(u - 0.35)), zz = z0 + K.chord * (0.2 - u * 0.78) - K.chord * sweep * 0.35, w = K.chord * 0.085, c1 = K.wing(0.8, 0.6), c2 = C(0x4a3220), P = (q, o, c) => { const d = d0 + Math.cos(a) * l * q; return M.v(s * (hinge + d), R * 0.35 + 0.03 * q * l, zz + Math.sin(a) * l * q + o, c, s, d) }, r = [P(0, w, c1), P(0, -w, c1), P(0.7, w, c2), P(0.7, -w, c2), P(1, 0, c2)]; M.quad(r[0], r[1], r[3], r[2]); M.tri(r[2], r[3], r[4]) }
    } else {
      // 收着的翅膀：贴在身侧的一片长水滴，翅尖叠到尾巴上
      const n = 9, rows = []
      for (let i = 0; i <= n; i++) { const t = i / n, w = R * 0.74 * Math.sin(Math.min(1, t * 1.15 + 0.14) * Math.PI) ** 0.7 * (1 - t * 0.35) + 0.002, z = (0.25 - t * 0.86) * L, r = R * (0.96 - t * t * 0.62)
        rows.push([0, 0.3, 0.65, 1].map(c => { const ang = 0.75 - c * 1.1, [Y, Z] = place(Math.sin(ang) * r * 0.9 * (w / (R * 0.74)) + (1 - t) * 0.04 * R, z); return M.v(s * (Math.cos(ang) * r * 1.07 + R * 0.07), Y, Z, K.wing(0.15 + t * 0.8, c)) })) }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) M.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k])
    }
  }
  // ---- 脚
  if (perched) { const h = K.legs || L * 0.1, low = -R * (tilt > 0.6 ? 1.05 : 0.9); for (const s of [-1, 1]) { loft(M, [[s * R * 0.4, low - h, -0.004, 0.007, 0.007, () => C(K.feet)], [s * R * 0.4, low - h, 0.004, 0.007, 0.007, () => C(K.feet)]], 5); const x = s * R * 0.4, w = L * 0.018, c = C(K.feet), q = [[-w, 0], [w, 0], [0, w], [0, -w]].map(([a, b]) => [M.v(x + a, low + R * 0.25, b, c), M.v(x + a, low - h, b, c)]); M.quad(q[0][0], q[0][1], q[1][1], q[1][0]); M.quad(q[2][0], q[2][1], q[3][1], q[3][0]); for (const a of [-0.5, 0, 0.5]) { const p = M.v(x - w, low - h, 0, c), r = M.v(x + w, low - h, 0, c), t = M.v(x + Math.sin(a) * L * 0.11, low - h, Math.cos(a) * L * 0.11, c); M.tri(p, r, t) } }
    for (let i = 1; i < M.P.length; i += 3) M.P[i] -= low - h }
  return M.geo()
}
let flyMat = null, sitMat = null
function material() {
  if (flyMat) return flyMat
  flyMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.05 })
  // beat 是翅膀抬起的角度：越靠翅尖弯得越多
  flyMat.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 wing; attribute float beat;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if (wing.x != 0.0) { float a = beat * (0.7 + 0.45 * smoothstep(0.1, 0.7, wing.y)); transformed.x += wing.x * wing.y * (cos(a) - 1.0); transformed.y += wing.y * sin(a); }`) }
  flyMat.customProgramCacheKey = () => 'bird-fly'
  return flyMat
}
const geoCache = {}
const geoOf = (kind, perched) => geoCache[kind + perched] ||= birdGeometry(kind, perched)
/** 单独一只会飞的鸟（大雁、野鸭、接人的老鹰）：当普通物体摆，flap(角度) 扇翅膀。 */
export function oneBird(kind) {
  const g = geoOf(kind, false).clone(), b = new T.InstancedBufferAttribute(new Float32Array(1), 1); g.setAttribute('beat', b)
  const m = new T.InstancedMesh(g, material(), 1); m.setMatrixAt(0, new T.Matrix4()); m.frustumCulled = false; m.castShadow = true
  m.userData.flap = k => { b.setX(0, k); b.needsUpdate = true }
  return m
}

/** 一只站着的鸟（湿地里的鹤、鹭、雁、鸭），脚在原点。 */
export const standBird = kind => { const m = new T.Mesh(geoOf(kind, true), sitLook()); m.castShadow = true; return m }
const sitLook = () => sitMat ||= new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.05 })

export function makeBirds({ scene, world, treeSpots, bubbles, centre, lake }) {
  const draw = rng('birds-9'), group = new T.Group(); scene.add(group)
  sitLook()
  const all = []          // 每只鸟一张卡：kind、在哪、正在停着还是飞
  const bird = (kind, o) => { const b = Object.assign({ kind, x: 0, y: 0, z: 0, a: draw() * TAU, pitch: 0, roll: 0, beat: 0, fly: false, ph: draw() * 6, s: 0.95 + 0.15 * draw(), on: true, t: draw() * 20 }, o); all.push(b); return b }

  // ---------- 停在树上的 ----------
  const good = treeSpots.filter(t => !['bamboo', 'physalis'].includes(t.kind) && world.inside(t.x, t.z))
  const trees = []
  for (let k = 0; k < 4000 && trees.length < 150; k++) { const t = good[Math.floor(draw() * good.length)]; if (t && !trees.includes(t)) trees.push(t) }
  const PERCHERS = ['macaw', 'bluegold', 'parrot', 'cockatoo', 'macaw', 'parrot', 'canary', 'robin', 'bluebird', 'bluegold']
  trees.slice(0, 96).forEach((t, i) => { const kind = PERCHERS[i % PERCHERS.length], pair = 1 + (i % 3 === 0 ? 1 : 0); for (let k = 0; k < pair; k++) { const p = perchAt(t, i + k * 3); bird(kind, { role: 'tree', tree: t, n: i + k * 3, x: p.x, y: p.y, z: p.z, hop: 0, say: 0 }) } })

  // ---------- 广场上的白鸽 ----------
  const squares = ['village-east', 'village-west', 'food', 'school', 'observatory'].map(id => PLACES.find(p => p.id === id)).filter(Boolean).map((p, i) => { let s = null; for (let k = 0; k < 60 && !s; k++) { const q = spotIn(p.id, (draw() - 0.5) * p.size, (draw() - 0.5) * p.size); if (!world.blocked(q.x, q.z) && world.water(q.x, q.z) === null) s = q } return s }).filter(Boolean)
  squares.push({ x: 5.4, z: 14.6 }, { x: -13.6, z: 6 })
  const flocks = squares.map(s => ({ x: s.x, z: s.z, up: 0, list: [] }))
  for (const F of flocks) for (let i = 0; i < 9; i++) { const a = draw() * TAU, r = 0.4 + draw() * 1.5, x = F.x + Math.sin(a) * r, z = F.z + Math.cos(a) * r; F.list.push(bird('dove', { role: 'square', F, x, z, hx: x, hz: z, y: world.ground(x, z), gx: x, gz: z })) }

  // ---------- 天上的 ----------
  const ring = (kind, n, o) => { for (let i = 0; i < n; i++) bird(kind, { role: 'ring', fly: true, r: o.r0 + draw() * o.r1, h: o.h0 + draw() * o.h1, sp: o.sp * (0.8 + 0.4 * draw()) * (o.both && i % 2 ? -1 : 1), k: i, ...o.more }) }
  ring('dove', 13, { r0: 8, r1: 6, h0: 8, h1: 7, sp: 0.3, more: { c: centre } })
  for (const p of ['park', 'orchard', 'water']) { const q = PLACES.find(a => a.id === p); if (q) ring('dove', 5, { r0: 4, r1: 4, h0: 5, h1: 3, sp: 0.42, more: { c: { x: q.x, y: world.ground(q.x, q.z), z: q.z } } }) }
  ring('swallow', 9, { r0: 3.5, r1: 8, h0: 1.6, h1: 3.4, sp: 0.62, both: true, more: { follow: true, season: ['spring', 'summer'] } })
  const bays = [0.05, 1.6, 3.4, 4.9].map(a => { const r = coastR(Math.sin(a) * 80, Math.cos(a) * 80) + 2; return { x: Math.sin(a) * r, y: -1.7, z: Math.cos(a) * r } })
  bays.forEach(c => ring('gull', 5, { r0: 4, r1: 7, h0: 3, h1: 5, sp: 0.34, more: { c } }))
  for (let i = 0; i < 3; i++) bird('eagle', { role: 'eagle', fly: true, k: i, r: 13 + i * 4, h: 13 + i * 2.6, sp: 0.15, s: 1.25 })
  // 白鹭站在湖边浅水里
  for (const K of LAKES) for (let i = 0; i < 3; i++) { for (let k = 0; k < 60; k++) { const a = draw() * TAU, q = 0.92 + draw() * 0.2, u = Math.cos(a) * K.rx * q, v = Math.sin(a) * K.rz * q, c = Math.cos(K.turn || 0), s = Math.sin(K.turn || 0), x = K.x + c * u + s * v, z = K.z - s * u + c * v, g = world.ground(x, z), w = world.water(x, z); if (world.blocked(x, z) || (w !== null && w - g > 0.14) || Math.abs(g - K.level) > 0.35) continue; bird('egret', { role: 'stand', x, y: g, z, s: 1.25 }); break } }

  // ---------- 画：每种鸟两张网格，飞的一张，停的一张 ----------
  const by = {}; for (const b of all) (by[b.kind] ||= []).push(b)
  const sets = Object.entries(by).map(([kind, list]) => {
    const g = geoOf(kind, false).clone(), beat = new T.InstancedBufferAttribute(new Float32Array(list.length), 1); g.setAttribute('beat', beat)
    const fly = new T.InstancedMesh(g, material(), list.length), sit = new T.InstancedMesh(geoOf(kind, true), sitMat, list.length)
    for (const m of [fly, sit]) { m.frustumCulled = false; m.castShadow = true; group.add(m) }
    return { kind, list, fly, sit, beat }
  })
  const NONE = new T.Matrix4().makeScale(0, 0, 0), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3()
  const gap = d => ((d % TAU) + TAU + Math.PI) % TAU - Math.PI
  let t = 0, eagleNext = 6, eagleAt = null, talk = 4

  /** 朝目标飞过去：拍几下滑一段；快到了抬头减速，落下。到了返回 true。 */
  function wingTo(b, x, y, z, dt, speed) {
    const dx = x - b.x, dy = y - b.y, dz = z - b.z, D = Math.hypot(dx, dz), far = Math.hypot(D, dy)
    b.trip = Math.max(b.trip || 0, D)
    const up = Math.min(1, D / 3) * Math.min(3.2, b.trip * 0.3), want = Math.min(speed, 0.7 + far * 1.2)
    b.v = (b.v || 0.5) + (want - (b.v || 0.5)) * Math.min(1, dt * 3)
    if (D > 0.02) { b.a += gap(Math.atan2(dx, dz) - b.a) * Math.min(1, dt * (D < 1.5 ? 9 : 4)); const s = Math.min(D, b.v * dt); b.x += dx / D * s; b.z += dz / D * s }
    const ty = y + up; b.y += clamp(ty - b.y, -1.9 * dt, 2.2 * dt)
    b.pitch += ((D < 1 ? -0.5 : clamp((ty - b.y) * -0.12, -0.3, 0.25)) - b.pitch) * Math.min(1, dt * 5)
    b.beat = 0.15 + 0.85 * Math.sin(t * (b.kind === 'dove' ? 17 : 14) + b.ph)
    return D < 0.05 && Math.abs(b.y - y) < 0.05
  }
  function land(b) { b.fly = false; b.pitch = 0; b.roll = 0; b.trip = 0; b.v = 0.5 }

  const out = { group, all, flocks }
  out.update = (dt, night, season, rain, focus, guest, reach) => {
    t += dt; talk -= dt
    const dark = night > 0.6
    // 老鹰：过一阵子来一趟，在高处兜几圈再走
    eagleNext -= dt
    if (!eagleAt && eagleNext < 0 && !dark && rain < 0.3) { const a = Math.random() * TAU; eagleAt = { t: 0, a, long: 34 + Math.random() * 16 } }
    if (eagleAt) { eagleAt.t += dt; if (eagleAt.t > eagleAt.long + 9) { eagleAt = null; eagleNext = 28 + Math.random() * 40 } }
    for (const S of sets) {
      S.list.forEach((b, i) => {
        const near = Math.abs(b.x - focus.x) + Math.abs(b.z - focus.z) < reach
        let show = true
        if (b.role === 'tree' || b.role === 'square' || b.role === 'stand') {
          if (!near && !b.fly && b.drawn) return
          const d = guest ? Math.hypot(guest.x - b.x, guest.z - b.z) : 99
          if (b.role === 'tree') {
            if (b.fly) { const p = perchAt(b.tree, b.n); if (wingTo(b, p.x, p.y, p.z, dt, 5)) land(b) }
            else {
              b.t -= dt
              // 隔一会儿换一根枝，或者换到旁边一棵树
              if (b.t < 0 && !dark) { b.t = 14 + Math.random() * 34; const near2 = trees.filter(q => q !== b.tree && Math.hypot(q.x - b.x, q.z - b.z) < 16); if (near2.length && Math.random() < 0.7) b.tree = pick(near2); b.n = Math.floor(Math.random() * 8); b.fly = true }
              b.look = 0.7 * Math.sin(t * 0.5 + b.ph) * (Math.sin(t * 1.7 + b.ph * 3) > 0 ? 1 : 0.4)
              b.say -= dt
              if (d < 3.2 && talk < 0 && b.say < 0 && ['macaw', 'bluegold', 'parrot', 'cockatoo'].includes(b.kind)) { b.say = 40; talk = 9; b.tall ||= () => 0.4; bubbles.say(b, pick(['你好！你好！', 'Punch！Punch！', '吃了吗？吃了吗？', '奥兰！奥兰！', '好看！好看！', '抱抱！抱抱！'])) }
            }
          } else if (b.role === 'square') {
            const F = b.F
            if (b.fly) {
              if (F.up > 0) { b.off += dt; const a = b.ph + t * 1.1, r = 2.2 + (b.ph % 1) * 1.6; const x = F.x + Math.sin(a) * r, z = F.z + Math.cos(a) * r; b.a += gap(a + Math.PI / 2 - b.a) * Math.min(1, dt * 5); b.x += (x - b.x) * Math.min(1, dt * 1.6); b.z += (z - b.z) * Math.min(1, dt * 1.6); b.y += (F.y + 2.2 + (b.ph % 1.7) - b.y) * Math.min(1, dt * 1.5); b.beat = 0.15 + 0.9 * Math.sin(t * 18 + b.ph); b.pitch = -0.15; b.roll = 0.25 }
              else { b.roll *= 1 - dt * 4; if (wingTo(b, b.gx, world.ground(b.gx, b.gz), b.gz, dt, 3)) land(b) }
            } else {
              if (d < (guest && guest.speed > 1.8 ? 1.9 : 0.75)) { F.up = 4 + Math.random() * 2; F.y = b.y }
              if (F.up > 0) { b.fly = true; b.off = 0; const a = Math.random() * TAU, r = 0.3 + Math.random() * 1.6; b.gx = F.x + Math.sin(a) * r; b.gz = F.z + Math.cos(a) * r; if (world.blocked(b.gx, b.gz)) { b.gx = b.hx; b.gz = b.hz } }
              else {
                // 踱步，走两步啄一下
                b.t -= dt
                if (b.t < 0) { b.t = 1.5 + Math.random() * 4; b.peck = Math.random() < 0.6; if (!b.peck) { const a = Math.random() * TAU, x = b.hx + Math.sin(a) * 0.6, z = b.hz + Math.cos(a) * 0.6; if (!world.blocked(x, z)) { b.gx = x; b.gz = z } } }
                const dx = b.gx - b.x, dz = b.gz - b.z, D = Math.hypot(dx, dz)
                if (D > 0.03) { b.a += gap(Math.atan2(dx, dz) - b.a) * Math.min(1, dt * 6); const s = Math.min(D, 0.22 * dt) * (1 + Math.sin(t * 9 + b.ph)); b.x += dx / D * s; b.z += dz / D * s; b.y = world.ground(b.x, b.z) }
                b.pitch = b.peck && b.t > 0.6 ? 0.75 * Math.max(0, Math.sin(t * 6 + b.ph)) ** 3 : 0
              }
            }
          } else { b.look = 0.4 * Math.sin(t * 0.3 + b.ph); b.pitch = 0.06 * Math.sin(t * 0.6 + b.ph) }
        } else if (b.role === 'ring') {
          show = !dark && rain < 0.45 && (!b.season || b.season.includes(season))
          const c = b.follow ? focus : b.c
          const a = b.ph + t * b.sp, w = 1 + 0.25 * Math.sin(a * 2 + b.ph), x = c.x + Math.sin(a) * b.r * w, z = c.z + Math.cos(a) * b.r, y = c.y + b.h + Math.sin(t * 0.7 + b.ph) * 0.7
          const ox = b.x, oz = b.z, oy = b.y; b.x = x; b.y = y; b.z = z
          if (Math.hypot(x - ox, z - oz) > 1e-4) b.a = Math.atan2(x - ox, z - oz)
          b.pitch = clamp(-(y - oy) / Math.max(dt, 1e-3) * 0.16, -0.5, 0.5); b.roll = (b.sp > 0 ? -1 : 1) * 0.3
          const glide = b.kind === 'gull' ? Math.max(0, Math.sin(t * 0.5 + b.ph)) : Math.max(0, Math.sin(t * 0.9 + b.ph) - 0.3)
          const f = b.kind === 'swallow' ? 15 : b.kind === 'gull' ? 6 : 12
          b.beat = 0.14 + (1 - Math.min(1, glide * 2)) * 0.75 * Math.sin(t * f + b.ph)
        } else if (b.role === 'eagle') {
          show = !!eagleAt
          if (eagleAt) {
            const E = eagleAt, T0 = E.t - b.k * 1.5, inK = clamp(T0 / 7, 0, 1), outK = clamp((T0 - E.long) / 8, 0, 1), away = 70 * ((1 - inK) ** 2 + outK ** 2)
            const a = E.a + b.k * 2.1 + t * b.sp, x = focus.x + Math.sin(a) * b.r + Math.sin(E.a) * away, z = focus.z + Math.cos(a) * b.r + Math.cos(E.a) * away, y = focus.y + b.h + Math.sin(t * 0.3 + b.k) * 1.2 + away * 0.1
            const ox = b.x, oz = b.z; b.x = x; b.y = y; b.z = z; b.a += gap(Math.atan2(x - ox, z - oz) - b.a) * Math.min(1, dt * 3)
            b.roll = -0.32; b.pitch = 0
            // 大多时候张着翅膀滑翔，隔几秒慢慢扇两下
            b.beat = 0.16 + 0.5 * Math.max(0, Math.sin(t * 0.55 + b.k * 2) - 0.6) / 0.4 * Math.sin(t * 5.2 + b.k)
          }
        }
        b.drawn = true
        if (!show) { S.fly.setMatrixAt(i, NONE); S.sit.setMatrixAt(i, NONE); return }
        M.compose(v.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.pitch, b.a + (b.fly ? 0 : b.look || 0), b.roll, 'YXZ')), sc.setScalar(b.s * (b.kind === 'eagle' ? 1.35 : 1.12)))
        S.fly.setMatrixAt(i, b.fly ? M : NONE); S.sit.setMatrixAt(i, b.fly ? NONE : M); S.beat.setX(i, b.beat)
      })
      S.fly.instanceMatrix.needsUpdate = S.sit.instanceMatrix.needsUpdate = S.beat.needsUpdate = true
    }
    for (const F of flocks) F.up -= dt
  }
  return out
}
