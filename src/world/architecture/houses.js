// 八块地方的小房子。都用小几何体拼出来，颜色写进顶点，合成很少几个网格。
// 尺寸照 Punch：他站着约 0.55 高，所以门高 0.75，墙高约 1，一栋小屋约 1.6 宽。
//
// 每块场地按自己的坐标摆：u 沿环路方向，v 朝岛外。路线沿 v = 0 横穿场地，从神树来的大路和歇脚的地方在 u = 0、v < 0，
// 所以房子都摆在四个角上，门朝着最近的路。
// 两个猴子村各有十来栋不同的小屋；另外六块地方各有一栋有自己用处的房子和一组配套的东西。
// 会动的东西（秋千、风车、观星台的圆顶、喷泉）单独成网格，每帧转一转。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { HOUSE, COLOR } from '../../config/palette.js'
import { PLACES } from '../../config/layout.js'
import { islandY } from '../terrain/island.js'

// ---------------------------------------------------------------------------
// 基本形状
// ---------------------------------------------------------------------------
const G = {
  box: new T.BoxGeometry(1, 1, 1),
  cyl: new T.CylinderGeometry(1, 1, 1, 16),
  cyl8: new T.CylinderGeometry(1, 1, 1, 8),
  cone: new T.ConeGeometry(1, 1, 16),
  ball: new T.IcosahedronGeometry(1, 1),
  dome: new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
}
// 山墙的三角：底边 1 宽，高 1，厚 1，底边中点在原点
G.gable = (() => {
  const s = new T.Shape()
  s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0)
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
  g.translate(0, 0, -0.5)
  return g
})()
// 条纹伞顶：一圈扇形轮流两种颜色
function stripedCone(a, b, n = 12) {
  const g = new T.ConeGeometry(1, 1, n, 1, true).toNonIndexed()
  const p = g.attributes.position, cols = []
  const ca = new T.Color(a), cb = new T.Color(b)
  for (let k = 0; k < p.count; k += 3) {
    const ax = (p.getX(k) + p.getX(k + 1) + p.getX(k + 2)) / 3, az = (p.getZ(k) + p.getZ(k + 1) + p.getZ(k + 2)) / 3
    const seg = Math.floor(((Math.atan2(az, ax) / (Math.PI * 2)) + 1) * n) % 2
    const c = seg ? ca : cb
    for (let j = 0; j < 3; j++) cols.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  g.computeVertexNormals()
  return g
}

/** 一组零件攒在一起；frame 是当前房子在世界里的位置和朝向。 */
class Kit {
  constructor() {
    this.parts = []      // [geometry, color, matrix]
    this.frame = new T.Matrix4()
  }
  put(geom, color, x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) {
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
      new T.Vector3(sx, sy, sz))
    // 小于 1.5 的数当作亮度（灰度），其余当作颜色
    const c = typeof color === 'number' && color <= 1.5 ? new T.Color().setScalar(color) : new T.Color(color)
    this.parts.push([geom, c, new T.Matrix4().multiplyMatrices(this.frame, m)])
    return this
  }
  beam(color, a, b, r) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length()
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    const m = new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new T.Vector3(r, L, r))
    this.parts.push([G.cyl8, new T.Color(color), new T.Matrix4().multiplyMatrices(this.frame, m)])
  }
  mesh(material) {
    const pos = [], nor = [], col = [], idx = []
    const p = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3()
    for (const [g, c, m] of this.parts) {
      const first = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, own = g.attributes.color
      nm.getNormalMatrix(m)
      for (let k = 0; k < P.count; k++) {
        p.fromBufferAttribute(P, k).applyMatrix4(m); pos.push(p.x, p.y, p.z)
        n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z)
        if (own) col.push(c.r * own.getX(k), c.g * own.getY(k), c.b * own.getZ(k)); else col.push(c.r, c.g, c.b)
      }
      if (g.index) for (const i of g.index.array) idx.push(first + i)
      else for (let k = 0; k < P.count; k++) idx.push(first + k)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    geo.setIndex(idx)
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.parts = []
    return mesh
  }
}

export const shade = (hex, k) => new T.Color(hex).multiplyScalar(k)
export { Kit, G, stripedCone, cottage, roundHut, leafHut, treeHouse, gableRoof, windowAt, doorAt,
  foodHall, foodStalls, swingHouse, swingFrame, bathHouse, pool, starTower, starDeck, fruitBarn, windmillTower, snowLodge, placeFrame }

// ---------------------------------------------------------------------------
// 房子的部件。每栋房子自己的坐标：门朝 +z，地面 y = 0。
// S 是实心的部分，W 是窗（夜里会亮）。
// ---------------------------------------------------------------------------

// 第四轮：村子可以换一套屋顶坡度（陡一点更像童话房子），窗边可以加一对百叶
export const STYLE = { pitch: 0.62, shutter: null }

function windowAt(S, W, x, y, z, w, h, ry, d) {
  // 窗框、窗台、玻璃、十字窗棂，窗台下有时有一盒花
  const fx = Math.sin(ry), fz = Math.cos(ry)
  S.put(G.box, HOUSE.trim, x, y, z, w + 0.08, h + 0.08, 0.04, ry)
  W.put(G.box, HOUSE.glass, x + fx * 0.015, y, z + fz * 0.015, w, h, 0.03, ry)
  S.put(G.box, HOUSE.trim, x + fx * 0.035, y, z + fz * 0.035, w, 0.025, 0.02, ry)
  S.put(G.box, HOUSE.trim, x + fx * 0.035, y, z + fz * 0.035, 0.025, h, 0.02, ry)
  S.put(G.box, HOUSE.trim, x + fx * 0.05, y - h / 2 - 0.04, z + fz * 0.05, w + 0.14, 0.035, 0.1, ry)
  if (STYLE.shutter) {
    // 一对百叶窗，和窗框之间留一点缝；窗头上一道小拱
    for (const sx of [-1, 1]) {
      const t = sx * (w / 2 + 0.1)
      S.put(G.box, STYLE.shutter, x + fx * 0.03 + fz * t, y, z + fz * 0.03 - fx * t, w * 0.32, h + 0.04, 0.025, ry)
      for (let k = -1; k <= 1; k++) S.put(G.box, shade(STYLE.shutter, 0.85), x + fx * 0.045 + fz * t, y + k * h * 0.28, z + fz * 0.045 - fx * t, w * 0.28, 0.012, 0.01, ry)
    }
    S.put(G.cyl, HOUSE.trim, x + fx * 0.02, y + h / 2 + 0.04, z + fz * 0.02, w / 2 + 0.06, 0.04, w / 2 + 0.06, ry, Math.PI / 2)
  }
  if (d() < 0.6) {
    const box = shade(HOUSE.timber, 1.1)
    S.put(G.box, box, x + fx * 0.09, y - h / 2 - 0.1, z + fz * 0.09, w + 0.06, 0.08, 0.1, ry)
    const tones = HOUSE.flowerBox
    for (let i = 0; i < 5; i++) {
      const t = (i / 4 - 0.5) * w
      S.put(G.ball, tones[Math.floor(d() * tones.length)], x + fx * 0.1 + fz * t, y - h / 2 - 0.03, z + fz * 0.1 - fx * t, 0.045 + d() * 0.02)
    }
  }
}

function doorAt(S, W, x, z, w, h, color, ry = 0) {
  const fx = Math.sin(ry), fz = Math.cos(ry)
  S.put(G.box, HOUSE.trim, x, h / 2 + 0.02, z, w + 0.1, h + 0.06, 0.04, ry)
  S.put(G.box, color, x + fx * 0.02, h / 2, z + fz * 0.02, w, h, 0.04, ry)
  // 圆顶的门头：门上面半个圆
  S.put(G.cyl, color, x + fx * 0.02, h, z + fz * 0.02, w / 2, 0.04, w / 2, ry, Math.PI / 2)
  S.put(G.ball, HOUSE.brass, x + fx * 0.05 + fz * w * 0.3, h * 0.45, z + fz * 0.05 - fx * w * 0.3, 0.025)
  // 门前一块踏石，门上一盏小灯
  S.put(G.box, shade(HOUSE.base, 1.15), x + fx * 0.2, 0.03, z + fz * 0.2, w + 0.2, 0.06, 0.25, ry)
  W.put(G.ball, HOUSE.glow, x + fx * 0.08 + fz * (w / 2 + 0.12), h * 0.85, z + fz * 0.08 - fx * (w / 2 + 0.12), 0.045)
}

/** 两面坡的屋顶，屋脊沿 x。一排排瓦片叠着铺，檐口出挑。 */
function gableRoof(S, w, d, h, pitch, color, draw, opts = {}) {
  const o = opts.over ?? 0.16, rows = opts.rows ?? 6
  const half = d / 2 + o, run = half / Math.cos(pitch), rise = (d / 2) * Math.tan(pitch)
  const top = h + rise
  for (const side of [-1, 1]) {
    for (let k = 0; k < rows; k++) {
      const s = (k + 0.5) / rows
      const zc = side * half * s, yc = top - half * s * Math.tan(pitch)
      const c = shade(color, 0.86 + 0.2 * draw() - 0.08 * s)
      S.put(G.box, c, 0, yc + 0.03, zc, w + 2 * o + (k % 2) * 0.04, 0.07, run / rows * 1.35, 0, side * pitch)
    }
    if (opts.snow) S.put(G.box, HOUSE.snow, 0, top - half * 0.3 * Math.tan(pitch) + 0.09, side * half * 0.3, w + 2 * o, 0.07, run * 0.62, 0, side * pitch)
  }
  S.put(G.cyl8, shade(color, 0.7), 0, top + 0.06, 0, 0.06, w + 2 * o + 0.04, 0.06, 0, 0, Math.PI / 2)   // 屋脊
  // 山墙
  for (const sx of [-1, 1]) S.put(G.gable, opts.gable ?? HOUSE.trim, sx * (w / 2 - 0.02), h, 0, d, rise, 0.06, Math.PI / 2)
  return top
}

/** 盖一栋带两面坡屋顶的小屋。 */
function cottage(S, W, draw, o = {}) {
  const w = o.w ?? 1.6, d = o.d ?? 1.3, h = o.h ?? 1.0
  const wall = o.wall ?? HOUSE.walls[Math.floor(draw() * HOUSE.walls.length)]
  const roof = o.roof ?? HOUSE.roofs[Math.floor(draw() * HOUSE.roofs.length)]
  // 墙脚一圈石头、墙、四角的木柱、腰线
  S.put(G.box, HOUSE.base, 0, 0.09, 0, w + 0.08, 0.18, d + 0.08)
  S.put(G.box, wall, 0, h / 2 + 0.05, 0, w, h - 0.1, d)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(G.box, HOUSE.timber, sx * (w / 2), h / 2, sz * (d / 2), 0.08, h, 0.08)
  S.put(G.box, HOUSE.timber, 0, h - 0.04, d / 2 + 0.01, w, 0.07, 0.04)
  S.put(G.box, HOUSE.timber, 0, h - 0.04, -d / 2 - 0.01, w, 0.07, 0.04)
  doorAt(S, W, o.doorX ?? -w * 0.18, d / 2 + 0.01, 0.42, 0.72, o.door ?? HOUSE.door[Math.floor(draw() * HOUSE.door.length)])
  windowAt(S, W, w * 0.24, h * 0.58, d / 2 + 0.02, 0.36, 0.32, 0, draw)
  for (const sx of [-1, 1]) windowAt(S, W, sx * (w / 2 + 0.02), h * 0.58, 0, 0.3, 0.3, sx * Math.PI / 2, draw)
  windowAt(S, W, 0, h * 0.58, -d / 2 - 0.02, 0.3, 0.3, Math.PI, draw)
  const top = gableRoof(S, w, d, h, o.pitch ?? STYLE.pitch, roof, draw, { snow: o.snow })
  if (o.chimney !== false && draw() < 0.75) {
    const cx = w * 0.28 * (draw() < 0.5 ? -1 : 1)
    S.put(G.box, HOUSE.base, cx, top - 0.05, -d * 0.18, 0.2, 0.55, 0.2)
    S.put(G.box, shade(HOUSE.base, 0.7), cx, top + 0.25, -d * 0.18, 0.24, 0.06, 0.24)
  }
  // 屋脊上一面小旗或者一只风向鸡，让每栋房子都有点不一样
  if (draw() < 0.4) {
    S.put(G.cyl8, HOUSE.timber, w * 0.4, top + 0.25, 0, 0.012, 0.5, 0.012)
    S.put(G.box, HOUSE.awning[0], w * 0.4 + 0.1, top + 0.42, 0, 0.18, 0.11, 0.01)
  }
}

/** 圆屋：圆墙、三层稻草的尖顶。 */
function roundHut(S, W, draw, o = {}) {
  const r = o.r ?? 0.78, h = o.h ?? 0.95
  const wall = o.wall ?? HOUSE.walls[Math.floor(draw() * HOUSE.walls.length)]
  S.put(G.cyl, HOUSE.base, 0, 0.08, 0, r + 0.05, 0.16, r + 0.05)
  S.put(G.cyl, wall, 0, h / 2 + 0.05, 0, r, h - 0.1, r)
  S.put(G.cyl, HOUSE.timber, 0, h - 0.03, 0, r + 0.02, 0.06, r + 0.02)
  doorAt(S, W, 0, r - 0.02, 0.4, 0.7, o.door ?? HOUSE.door[Math.floor(draw() * HOUSE.door.length)])
  for (const a of [1.3, -1.3, Math.PI]) {
    windowAt(S, W, Math.sin(a) * (r + 0.01), h * 0.58, Math.cos(a) * (r + 0.01), 0.26, 0.28, a, draw)
  }
  const roof = o.roof ?? HOUSE.thatch
  const tiers = [[r + 0.32, 0.55, h + 0.2], [r * 0.82, 0.5, h + 0.5], [r * 0.5, 0.5, h + 0.82]]
  tiers.forEach(([rr, hh, y], i) => S.put(G.cone, shade(roof, 1 - i * 0.07 + 0.06 * draw()), 0, y, 0, rr, hh, rr))
  S.put(G.ball, shade(roof, 0.75), 0, h + 1.1, 0, 0.07)
  if (o.snow) S.put(G.cone, HOUSE.snow, 0, h + 0.88, 0, r * 0.46, 0.42, r * 0.46)
}

/** 树屋：一根粗树干，上面一个平台和一间小屋，一架梯子。 */
function treeHouse(S, W, draw, o = {}) {
  const deck = 1.5
  S.put(G.cyl8, COLOR.wood, 0, deck / 2, 0, 0.26, deck + 0.2, 0.26)
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + draw(); S.put(G.cyl8, COLOR.wood, Math.sin(a) * 0.3, 0.1, Math.cos(a) * 0.3, 0.09, 0.3, 0.09, a, 0.9) }
  S.put(G.cyl, shade(COLOR.wood, 1.15), 0, deck, 0, 1.0, 0.1, 1.0)
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2
    if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) > 0) continue
    S.put(G.cyl8, HOUSE.timber, Math.sin(a) * 0.95, deck + 0.2, Math.cos(a) * 0.95, 0.025, 0.36, 0.025)
  }
  S.put(G.cyl, HOUSE.timber, 0, deck + 0.38, 0, 0.97, 0.03, 0.97)
  // 梯子
  for (const sx of [-0.17, 0.17]) S.beam(HOUSE.timber, [sx, 0, 1.45], [sx, deck + 0.05, 0.98], 0.03)
  for (let k = 1; k < 7; k++) { const t = k / 7; S.put(G.box, shade(COLOR.wood, 1.2), 0, deck * t, 1.45 - 0.47 * t, 0.36, 0.035, 0.05) }
  // 小屋
  S.frame.multiply(new T.Matrix4().makeTranslation(0, deck + 0.05, -0.15))
  cottage(S, W, draw, { w: 1.05, d: 0.9, h: 0.85, chimney: false, roof: o.roof ?? HOUSE.roofs[2], doorX: 0, snow: o.snow })
  S.frame.multiply(new T.Matrix4().makeTranslation(0, -deck - 0.05, 0.15))
  // 树冠：几团叶子从屋后探出来
  for (let i = 0; i < 6; i++) S.put(G.ball, shade(COLOR.leaf, 0.85 + 0.3 * draw()), (draw() - 0.5) * 1.6, deck + 1.6 + draw() * 0.5, -0.7 - draw() * 0.3, 0.45 + 0.2 * draw())
}

/** 叶顶屋：用大香蕉叶片盖顶的小屋，是这个岛自己的样子。 */
function leafHut(S, W, draw, o = {}) {
  const w = 1.4, d = 1.2, h = 0.95
  const wall = o.wall ?? HOUSE.walls[Math.floor(draw() * HOUSE.walls.length)]
  S.put(G.box, HOUSE.base, 0, 0.09, 0, w + 0.08, 0.18, d + 0.08)
  S.put(G.box, wall, 0, h / 2 + 0.05, 0, w, h - 0.1, d)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(G.cyl8, COLOR.stem, sx * w / 2, h / 2, sz * d / 2, 0.05, h, 0.05)
  doorAt(S, W, 0, d / 2 + 0.01, 0.42, 0.72, HOUSE.door[3])
  for (const sx of [-1, 1]) windowAt(S, W, sx * (w / 2 + 0.02), h * 0.58, 0, 0.3, 0.3, sx * Math.PI / 2, draw)
  // 一片片长叶子从屋脊往两边垂下来，叶尖翘起
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = (i / 5 - 0.5) * (w + 0.1)
      const c = shade(i % 2 ? COLOR.leaf : COLOR.leafYoung, 0.85 + 0.25 * draw())
      S.put(G.ball, c, x, h + 0.34, side * 0.42, 0.2, 0.035, 0.62, 0.1 * (draw() - 0.5), side * 0.62)
    }
  }
  S.put(G.cyl8, COLOR.midrib, 0, h + 0.62, 0, 0.05, w + 0.3, 0.05, 0, 0, Math.PI / 2)
}

// ---------------------------------------------------------------------------
// 六栋特别的房子和配套的东西。都在场地自己的坐标里摆，原点是场地中心。
// ---------------------------------------------------------------------------

function foodHall(S, W, draw) {
  // 长长的一间，前面整面敞开，柜台上摆满水果，条纹雨篷
  const w = 3.4, d = 1.6, h = 1.25
  S.put(G.box, HOUSE.base, 0, 0.09, 0, w + 0.1, 0.18, d + 0.1)
  S.put(G.box, HOUSE.walls[1], 0, h / 2 + 0.05, -d / 2 + 0.06, w, h - 0.1, 0.12)
  for (const sx of [-1, 1]) S.put(G.box, HOUSE.walls[1], sx * (w / 2 - 0.06), h / 2 + 0.05, 0, 0.12, h - 0.1, d)
  for (let i = 0; i < 4; i++) S.put(G.box, HOUSE.timber, (i / 3 - 0.5) * w, h / 2, d / 2, 0.09, h, 0.09)
  S.put(G.box, shade(COLOR.wood, 1.1), 0, 0.42, d / 2 - 0.2, w - 0.3, 0.1, 0.4)
  S.put(G.box, shade(COLOR.wood, 0.85), 0, 0.2, d / 2 - 0.2, w - 0.3, 0.36, 0.36)
  for (let i = 0; i < 22; i++) {
    const c = HOUSE.fruit[Math.floor(draw() * HOUSE.fruit.length)]
    S.put(G.ball, c, (draw() - 0.5) * (w - 0.5), 0.52 + draw() * 0.05, d / 2 - 0.2 + (draw() - 0.5) * 0.25, 0.06 + draw() * 0.03)
  }
  // 一串串香蕉挂在檐下
  for (let i = 0; i < 4; i++) {
    const x = (i / 3 - 0.5) * (w - 0.8)
    for (let k = 0; k < 5; k++) S.put(G.cyl8, COLOR.ripe, x + (k - 2) * 0.035, h - 0.25, d / 2 - 0.05, 0.022, 0.2, 0.022, 0, 0.2, (k - 2) * 0.15)
  }
  // 条纹雨篷
  const n = 12
  for (let i = 0; i < n; i++) {
    S.put(G.box, HOUSE.awning[i % 2], ((i + 0.5) / n - 0.5) * (w + 0.2), h + 0.02, d / 2 + 0.3, (w + 0.2) / n, 0.04, 0.7, 0, 0.45)
    S.put(G.box, HOUSE.awning[i % 2], ((i + 0.5) / n - 0.5) * (w + 0.2), h - 0.18, d / 2 + 0.64, (w + 0.2) / n * 0.9, 0.14, 0.02)
  }
  windowAt(S, W, 0, h * 0.62, -d / 2 - 0.01, 0.5, 0.36, Math.PI, draw)
  gableRoof(S, w, d, h, 0.5, HOUSE.roofs[0], draw, { rows: 5 })
  // 招牌：一块圆木牌
  S.put(G.cyl, HOUSE.trim, 0, h + 0.62, d / 2 + 0.1, 0.32, 0.05, 0.32, 0, Math.PI / 2)
  S.put(G.ball, COLOR.ripe, 0, h + 0.62, d / 2 + 0.14, 0.12, 0.12, 0.04)
  // 檐下一串小灯笼
  for (let i = 0; i < 7; i++) W.put(G.ball, HOUSE.glow, ((i + 0.5) / 7 - 0.5) * w, h - 0.05, d / 2 + 0.62, 0.05)
}

function foodStalls(S, W, draw) {
  // 两张小圆桌带条纹伞，旁边是一个果汁摊
  for (const [x, z, k] of [[-1.3, 0.2, 0], [1.2, -0.6, 1]]) {
    S.put(G.cyl, shade(COLOR.wood, 1.1), x, 0.42, z, 0.45, 0.05, 0.45)
    S.put(G.cyl8, HOUSE.timber, x, 0.21, z, 0.04, 0.42, 0.04)
    S.put(G.cyl8, HOUSE.timber, x, 0.85, z, 0.025, 0.9, 0.025)
    S.put(stripedCone(...(k ? HOUSE.awning2 : HOUSE.awning)), 0xffffff, x, 1.38, z, 0.85, 0.32, 0.85)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.3
      S.put(G.cyl, HOUSE.seat, x + Math.sin(a) * 0.65, 0.22, z + Math.cos(a) * 0.65, 0.16, 0.06, 0.16)
      S.put(G.cyl8, HOUSE.timber, x + Math.sin(a) * 0.65, 0.1, z + Math.cos(a) * 0.65, 0.03, 0.2, 0.03)
    }
    for (let i = 0; i < 4; i++) S.put(G.ball, HOUSE.fruit[Math.floor(draw() * 5)], x + (draw() - 0.5) * 0.4, 0.49, z + (draw() - 0.5) * 0.4, 0.05)
  }
}

function swingHouse(S, W, draw) {
  // 一间彩色的游戏屋，屋旁接一架滑梯
  cottage(S, W, draw, { w: 1.5, d: 1.3, h: 1.1, wall: HOUSE.walls[3], roof: HOUSE.roofs[3], chimney: false })
  const top = 0.9
  S.put(G.box, shade(COLOR.wood, 1.1), 1.15, top, 0, 0.7, 0.08, 0.8)
  for (const sx of [0.85, 1.45]) for (const sz of [-0.35, 0.35]) S.put(G.cyl8, HOUSE.timber, sx, top / 2, sz, 0.04, top, 0.04)
  // 滑梯：一条斜下去的槽，两边有沿
  const a = 0.62, L = top / Math.sin(a)
  const cx = 1.5 + Math.cos(a) * L / 2
  S.put(G.box, HOUSE.awning2[0], cx, top / 2 + 0.03, 0, L, 0.04, 0.42, 0, 0, -a)
  for (const sz of [-0.22, 0.22]) S.put(G.box, HOUSE.awning[0], cx, top / 2 + 0.09, sz, L, 0.1, 0.03, 0, 0, -a)
}

function swingFrame(S, x, z, ry) {
  // 一个 A 字架，挂两个秋千；秋千本身是会动的部分，另外返回挂点
  const fx = Math.sin(ry + Math.PI / 2), fz = Math.cos(ry + Math.PI / 2), H = 1.6, span = 1.1
  for (const s of [-1, 1]) {
    const px = x + fx * span * s, pz = z + fz * span * s
    const ox = Math.sin(ry) * 0.45, oz = Math.cos(ry) * 0.45
    S.beam(COLOR.wood, [px + ox, 0, pz + oz], [px, H, pz], 0.05)
    S.beam(COLOR.wood, [px - ox, 0, pz - oz], [px, H, pz], 0.05)
  }
  S.beam(shade(COLOR.wood, 0.8), [x - fx * span, H, z - fz * span], [x + fx * span, H, z + fz * span], 0.05)
  return [-0.5, 0.5].map(t => ({ x: x + fx * span * t, z: z + fz * span * t, y: H, ry }))
}

function bathHouse(S, W, draw) {
  // 圆亭子：八根白柱、蓝灰圆顶，旁边一池水
  const r = 1.2, h = 1.5
  S.put(G.cyl, COLOR.marbleDark, 0, 0.1, 0, r + 0.2, 0.2, r + 0.2)
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; S.put(G.cyl, COLOR.marble, Math.sin(a) * r, h / 2 + 0.1, Math.cos(a) * r, 0.08, h, 0.08) }
  S.put(G.cyl, COLOR.marble, 0, h + 0.15, 0, r + 0.15, 0.14, r + 0.15)
  S.put(G.dome, HOUSE.water, 0, h + 0.2, 0, r + 0.05, 0.9, r + 0.05)
  S.put(G.ball, HOUSE.brass, 0, h + 1.15, 0, 0.1)
  // 亭子中间一个小水池，夜里池底的灯会亮
  S.put(G.cyl, COLOR.marble, 0, 0.28, 0, 0.6, 0.18, 0.6)
  S.put(G.cyl, HOUSE.water, 0, 0.36, 0, 0.5, 0.04, 0.5)
  W.put(G.cyl, HOUSE.water, 0, 0.385, 0, 0.3, 0.01, 0.3)
}

function pool(S, W, draw) {
  // 一大池浅水，石沿，中间一座小喷泉（水柱是会动的部分）
  S.put(G.cyl, COLOR.marbleDark, 0, 0.12, 0, 2.0, 0.24, 2.0)
  S.put(G.cyl, HOUSE.waterDeep, 0, 0.2, 0, 1.82, 0.1, 1.82)
  S.put(G.cyl, HOUSE.water, 0, 0.255, 0, 1.6, 0.02, 1.6)
  S.put(G.cyl, COLOR.marble, 0, 0.4, 0, 0.3, 0.4, 0.3)
  S.put(G.cyl, COLOR.marble, 0, 0.62, 0, 0.5, 0.06, 0.5)
  // 几片荷叶，一只小鸭子
  for (let i = 0; i < 5; i++) { const a = draw() * 6.3, rr = 0.8 + draw() * 0.7; S.put(G.cyl, COLOR.leafYoung, Math.sin(a) * rr, 0.27, Math.cos(a) * rr, 0.15, 0.01, 0.15) }
  S.put(G.ball, COLOR.ripe, 1.0, 0.32, 0.4, 0.09, 0.07, 0.12)
  S.put(G.ball, COLOR.ripe, 1.0, 0.41, 0.48, 0.055)
}

function starTower(S, W, draw) {
  // 一座圆石塔，塔顶一个可以转的圆顶（会动的部分单独做），门和一圈小窗
  const r = 1.0, h = 2.4
  S.put(G.cyl, HOUSE.base, 0, 0.12, 0, r + 0.1, 0.24, r + 0.1)
  S.put(G.cyl, COLOR.marble, 0, h / 2, 0, r, h, r)
  for (let k = 0; k < 4; k++) S.put(G.cyl, COLOR.marbleDark, 0, 0.5 + k * 0.55, 0, r + 0.02, 0.04, r + 0.02)
  S.put(G.cyl, COLOR.marbleDark, 0, h + 0.05, 0, r + 0.15, 0.1, r + 0.15)
  doorAt(S, W, 0, r - 0.03, 0.42, 0.75, HOUSE.door[1])
  for (let i = 0; i < 5; i++) { const a = 0.9 + i * 1.1; windowAt(S, W, Math.sin(a) * (r + 0.01), 1.6, Math.cos(a) * (r + 0.01), 0.2, 0.3, a, () => 1) }
  // 塔边一圈小星星挂饰
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; W.put(G.ball, HOUSE.glow, Math.sin(a) * (r + 0.18), h - 0.08, Math.cos(a) * (r + 0.18), 0.04) }
}

function starDeck(S, W, draw) {
  // 一块木平台，上面一架铜望远镜和两张躺椅，给 Punch 和奥兰看星星
  S.put(G.cyl, shade(COLOR.wood, 1.1), 0, 0.12, 0, 1.4, 0.12, 1.4)
  S.put(G.cyl8, HOUSE.timber, 0, 0.45, -0.5, 0.05, 0.6, 0.05)
  S.put(G.cyl, HOUSE.brass, 0, 0.85, -0.45, 0.08, 0.8, 0.08, 0.3, -0.8)
  S.put(G.cyl, shade(HOUSE.brass, 0.7), 0, 1.13, -0.13, 0.1, 0.12, 0.1, 0.3, -0.8)
  for (const sx of [-0.55, 0.55]) {
    S.put(G.box, HOUSE.awning2[0], sx, 0.3, 0.45, 0.45, 0.06, 0.8, 0, -0.25)
    S.put(G.box, HOUSE.trim, sx, 0.33, 0.45, 0.4, 0.03, 0.7, 0, -0.25)
  }
}

function fruitBarn(S, W, draw) {
  cottage(S, W, draw, { w: 2.0, d: 1.6, h: 1.25, wall: HOUSE.barn, roof: HOUSE.roofs[3], pitch: 0.75, chimney: false, door: HOUSE.trim })
  // 门边几只装满野果的篮子
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 0.36, z = 1.05
    S.put(G.cyl, HOUSE.thatch, x, 0.12, z, 0.16, 0.24, 0.16)
    for (let k = 0; k < 4; k++) S.put(G.ball, HOUSE.fruit[(i + k) % 5], x + (draw() - 0.5) * 0.15, 0.27, z + (draw() - 0.5) * 0.15, 0.06)
  }
}

function windmillTower(S) {
  // 风车的塔身（叶片是会动的部分）
  S.put(G.cyl, HOUSE.walls[0], 0, 1.2, 0, 0.55, 2.4, 0.55)
  S.put(G.cone, HOUSE.roofs[0], 0, 2.7, 0, 0.7, 0.7, 0.7)
  S.put(G.box, HOUSE.door[0], 0, 0.36, 0.53, 0.34, 0.62, 0.05)
}

function snowLodge(S, W, draw) {
  // 木头小屋：墙是一根根横着的圆木，屋顶很陡，顶上压着雪，大窗里暖黄的光，门前有火塘和长凳
  const w = 2.2, d = 1.7, h = 1.2
  S.put(G.box, HOUSE.base, 0, 0.1, 0, w + 0.1, 0.2, d + 0.1)
  for (let k = 0; k < 7; k++) {
    const y = 0.25 + k * 0.15, c = shade(HOUSE.log, 0.9 + 0.2 * draw())
    for (const sz of [-1, 1]) S.put(G.cyl8, c, 0, y, sz * d / 2, 0.08, w + 0.2, 0.08, 0, 0, Math.PI / 2)
    for (const sx of [-1, 1]) S.put(G.cyl8, c, sx * w / 2, y + 0.075, 0, 0.08, d + 0.2, 0.08, 0, Math.PI / 2)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(G.cyl8, HOUSE.logEnd, sx * (w / 2 + 0.1), y, sz * d / 2, 0.075, 0.01, 0.075, 0, 0, Math.PI / 2)
  }
  S.put(G.box, shade(HOUSE.log, 0.6), 0, h / 2 + 0.15, 0, w - 0.1, h, d - 0.1)
  doorAt(S, W, -0.5, d / 2 + 0.06, 0.45, 0.78, HOUSE.door[2])
  windowAt(S, W, 0.45, 0.75, d / 2 + 0.08, 0.6, 0.4, 0, () => 1)
  for (const sx of [-1, 1]) windowAt(S, W, sx * (w / 2 + 0.08), 0.75, 0, 0.4, 0.36, sx * Math.PI / 2, () => 1)
  const top = gableRoof(S, w, d, h + 0.2, 0.85, HOUSE.roofs[4], draw, { snow: true, gable: HOUSE.log })
  S.put(G.box, HOUSE.base, w * 0.3, top - 0.2, -d * 0.2, 0.3, 0.9, 0.3)
  S.put(G.box, HOUSE.snow, w * 0.3, top + 0.27, -d * 0.2, 0.34, 0.06, 0.34)
  // 火塘和两条长凳
  S.put(G.cyl, HOUSE.base, 0.2, 0.08, 1.9, 0.35, 0.16, 0.35)
  for (let i = 0; i < 4; i++) S.put(G.cyl8, HOUSE.log, 0.2, 0.2, 1.9, 0.04, 0.5, 0.04, i * 0.8, Math.PI / 2)
  W.put(G.cone, HOUSE.glow, 0.2, 0.32, 1.9, 0.16, 0.3, 0.16)
  for (const sx of [-0.75, 1.15]) {
    S.put(G.box, HOUSE.log, sx, 0.25, 1.9, 0.18, 0.06, 0.9, 0)
    for (const sz of [-0.35, 0.35]) S.put(G.box, shade(HOUSE.log, 0.8), sx, 0.12, 1.9 + sz, 0.14, 0.24, 0.06)
  }
}

// ---------------------------------------------------------------------------
// 每块地方摆什么
// ---------------------------------------------------------------------------

// 场地的坐标：中心 c，u 沿环路，v 朝外。返回世界坐标和朝向。
function placeFrame(p) {
  const ru = [Math.cos(p.turn), -Math.sin(p.turn)], rv = [Math.sin(p.turn), Math.cos(p.turn)]
  const y = islandY(p.x, p.z) + 0.16
  return (u, v, face) => {
    // face：房子的门朝哪个方向（场地坐标里的方向角，0 是 +v）
    const x = p.x + ru[0] * u + rv[0] * v, z = p.z + ru[1] * u + rv[1] * v
    const dirU = Math.sin(face), dirV = Math.cos(face)
    const wx = ru[0] * dirU + rv[0] * dirV, wz = ru[1] * dirU + rv[1] * dirV
    return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(wx, wz)), new T.Vector3(1, 1, 1))
  }
}

// 门朝最近的路：上半边（v > 0）的房子朝 -v，下半边的朝 +v
const toPath = v => (v > 0 ? Math.PI : 0)

const VILLAGE_SPOTS = [
  [2.7, 2.6], [5.3, 2.5], [2.6, 5.2], [-2.7, 2.6], [-5.3, 2.5], [-2.6, 5.2],
  [2.8, -2.7], [5.4, -2.5], [-2.8, -2.7], [-5.4, -2.5], [4.6, 5.3], [-4.6, 5.3],
]

export function makeHouses(grain) {
  const solid = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')
  const glowMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(HOUSE.glow), emissiveIntensity: 0.1 })
  const S = new Kit(), W = new Kit()
  const group = new T.Group()
  const movers = []      // { mesh, spin(t) }

  function moving(build, frame, spin) {
    const K = new Kit(), KW = new Kit()
    build(K, KW)
    const pivot = new T.Group()
    pivot.applyMatrix4(frame)
    const m = K.mesh(solid)
    pivot.add(m)
    if (KW.parts.length) pivot.add(KW.mesh(glowMat))
    group.add(pivot)
    movers.push({ pivot, base: pivot.quaternion.clone(), spin })
  }

  for (const p of PLACES) {
    const at = placeFrame(p)
    const draw = rng('houses-' + p.id)
    const here = (u, v, face, build) => {
      S.frame = at(u, v, face); W.frame = S.frame
      build()
      S.frame = new T.Matrix4(); W.frame = S.frame
    }

    if (p.id.startsWith('village')) {
      const kinds = [cottage, roundHut, cottage, leafHut, treeHouse, cottage, roundHut]
      VILLAGE_SPOTS.forEach(([u, v], i) => {
        if (Math.hypot(u, v) + 1.2 > p.size) return
        const kind = kinds[(i * 3 + (p.id === 'village-west' ? 2 : 0)) % kinds.length]
        here(u, v, toPath(v) + (draw() - 0.5) * 0.3, () => kind(S, W, draw))
      })
      continue
    }
    if (p.id === 'food') {
      here(3.6, 3.4, Math.PI, () => foodHall(S, W, draw))
      here(-3.4, 3.4, Math.PI, () => foodStalls(S, W, draw))
      here(-3.6, -3.4, 0, () => cottage(S, W, draw, { wall: HOUSE.walls[3], roof: HOUSE.roofs[0] }))
      here(3.6, -3.4, 0, () => foodStalls(S, W, draw))
    }
    if (p.id === 'swing') {
      here(3.4, 3.4, Math.PI, () => swingHouse(S, W, draw))
      for (const [u, v] of [[-3.4, 3.2], [-3.4, -3.4]]) {
        const ry = 0
        let hooks
        here(u, v, ry, () => { hooks = swingFrame(S, 0, 0, Math.PI / 2) })
        for (const hk of hooks) {
          const fr = at(u, v, 0).multiply(new T.Matrix4().makeTranslation(hk.x, hk.y, hk.z))
          const phase = draw() * 6
          moving((K) => {
            for (const s of [-0.22, 0.22]) K.put(G.cyl8, HOUSE.rope, s, -0.6, 0, 0.012, 1.2, 0.012)
            K.put(G.box, HOUSE.seat, 0, -1.22, 0, 0.5, 0.05, 0.22)
          }, fr, t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 0.35 * Math.sin(t * 1.8 + phase)))
        }
      }
      here(3.4, -3.4, 0, () => cottage(S, W, draw, { wall: HOUSE.walls[2], roof: HOUSE.roofs[1] }))
    }
    if (p.id === 'water') {
      here(3.5, 3.5, Math.PI, () => bathHouse(S, W, draw))
      here(-3.5, 3.4, 0, () => pool(S, W, draw))
      const fr = at(-3.5, 3.4, 0)
      moving((K) => {
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2
          for (let k = 0; k < 5; k++) {
            const t = k / 4, r = 0.15 + t * 0.55, y = 0.7 + Math.sin(t * Math.PI) * 0.5
            K.put(G.ball, 0xdff3fb, Math.sin(a) * r, y, Math.cos(a) * r, 0.05 - t * 0.015)
          }
        }
        K.put(G.ball, 0xdff3fb, 0, 0.95, 0, 0.09, 0.3, 0.09)
      }, fr, t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t * 0.4))
      here(-3.6, -3.4, 0, () => roundHut(S, W, draw, { wall: HOUSE.walls[5], roof: HOUSE.roofs[3] }))
    }
    if (p.id === 'stars') {
      here(3.0, 3.2, Math.PI, () => starTower(S, W, draw))
      const fr = at(3.0, 3.2, Math.PI).multiply(new T.Matrix4().makeTranslation(0, 2.45, 0))
      moving((K) => {
        K.put(G.dome, HOUSE.dome, 0, 0, 0, 1.05, 0.95, 1.05)
        K.put(G.box, shade(HOUSE.dome, 0.5), 0, 0.5, 0.55, 0.22, 0.75, 0.6, 0, -0.6)
        K.put(G.cyl, HOUSE.brass, 0, 0.75, 0.6, 0.07, 0.7, 0.07, 0, 0.75)
        K.put(G.ball, HOUSE.brass, 0, 1.0, 0, 0.08)
      }, fr, t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t * 0.08))
      here(-3.2, 3.2, Math.PI, () => starDeck(S, W, draw))
      here(-3.0, -3.0, 0, () => leafHut(S, W, draw))
    }
    if (p.id === 'orchard') {
      here(3.6, 3.6, Math.PI, () => fruitBarn(S, W, draw))
      here(-3.6, 3.6, Math.PI, () => windmillTower(S))
      const fr = at(-3.6, 3.6, Math.PI).multiply(new T.Matrix4().makeTranslation(0, 2.25, 0.62))
      moving((K) => {
        K.put(G.cyl8, HOUSE.timber, 0, 0, 0, 0.08, 0.2, 0.08, 0, Math.PI / 2)
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2
          K.put(G.box, HOUSE.timber, Math.sin(a) * 0.65, Math.cos(a) * 0.65, 0.08, 0.05, 1.3, 0.04, 0, 0, -a)
          K.put(G.box, HOUSE.sail, Math.sin(a) * 0.75 + Math.cos(a) * 0.14, Math.cos(a) * 0.75 - Math.sin(a) * 0.14, 0.09, 0.24, 1.0, 0.02, 0, 0, -a)
        }
      }, fr, t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -t * 0.7))
      here(-3.4, -3.4, 0, () => treeHouse(S, W, draw))
      here(3.6, -3.4, 0, () => cottage(S, W, draw, { wall: HOUSE.walls[4], roof: HOUSE.roofs[4] }))
    }
    if (p.id === 'snow') {
      here(3.4, 3.4, Math.PI, () => snowLodge(S, W, draw))
      here(-3.4, 3.4, Math.PI, () => roundHut(S, W, draw, { snow: true, roof: HOUSE.thatch }))
      here(-3.4, -3.4, 0, () => cottage(S, W, draw, { snow: true, roof: HOUSE.roofs[3] }))
      here(3.5, -3.4, 0, () => treeHouse(S, W, draw, { snow: true }))
    }
  }

  group.add(S.mesh(solid))
  const windows = W.mesh(glowMat)
  windows.castShadow = false
  group.add(windows)

  let t = 0
  function update(dt, night) {
    t += dt
    // 窗光：白天只有一点点，夜里暖暖地亮起来
    glowMat.emissiveIntensity = 0.1 + night * 0.95
    for (const m of movers) m.pivot.quaternion.copy(m.base).multiply(m.spin(t))
  }
  return { group, update }
}
