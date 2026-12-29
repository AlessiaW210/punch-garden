// 香蕉。香蕉不是真的树：「树干」是一层层叶鞘卷成的假茎，叶子从顶上螺旋着长出来，
// 果串从叶丛中间抽出、弯下来垂着，下面吊一个紫红的花苞。所以这里不用工具包的叶丛图集，
// 每片叶子都是一整张带叶脉、会被风撕成条的长叶。
import * as T from 'three'
import { rng, clamp, smooth, lerp } from '../../kit/tools.js'
import { COLOR } from '../../config/palette.js'
import { SIZE } from '../../config/scale.js'

const UP = new T.Vector3(0, 1, 0)
const col = (hex, gain = 1) => new T.Color(hex).multiplyScalar(gain)
const mix = (a, b, t) => a.clone().lerp(b, clamp(t))
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s) }

/**
 * 一片叶子。spec：
 *   base 叶柄起点，az 朝向，rise 起始仰角，droop 往下垂多少，curl 叶尖往上翘多少，
 *   length 长，width 宽，fold 两半叶片向下（正）或向上（负，成兜）折的角度，
 *   tear 被风撕开的概率，age 0 是新叶、1 是枯叶，blotch 紫红斑，sway 摆动系数，phase 相位，
 *   green 叶色，draw 随机数。
 * 返回 at(u, f, side)：叶片上 u（从叶基到叶尖 0 到 1）、f（从叶脉到叶边 0 到 1）处的点。
 */
export function leaf(W, spec) {
  const { base, az, rise, droop, curl = 0, length: L, width, fold = 0.35, tear = 0.3, age = 0,
    blotch = 0, sway = 1, phase = 0, green = COLOR.leaf, draw, petiole = 0.16, twist = 0 } = spec
  const N = 20
  const h = new T.Vector3(Math.cos(az), 0, Math.sin(az))
  const lat = new T.Vector3(-Math.sin(az), 0, Math.cos(az))
  const step = L / N

  // 叶脉的中线
  const mids = [base.clone()]
  const p = base.clone()
  for (let k = 1; k <= N; k++) {
    const t = (k - 0.5) / N
    const e = rise - droop * Math.pow(t, 1.3) + curl * smooth(0.62, 1, t)
    p.addScaledVector(h, Math.cos(e) * step).addScaledVector(UP, Math.sin(e) * step).addScaledVector(lat, twist * step * t)
    mids.push(p.clone())
  }
  const swayAt = t => sway * L * 0.16 * Math.pow(t, 1.5)

  // 叶脉和叶柄：一根渐细的五棱管
  const rib = col(COLOR.midrib, 0.9 - 0.25 * age)
  const ribDry = col(COLOR.leafDry)
  W.tube(mids, mids.map((_, k) => L * 0.017 * (1 - 0.82 * k / N) + 0.004), 5,
    (k) => mix(rib, ribDry, age * age * (k / N)), k => [swayAt(k / N), phase])

  // 叶片
  const k0 = Math.ceil(petiole * N)
  const leafCol = col(green), dry = col(COLOR.leafDry), yellow = col(COLOR.leafYellow), maroon = col(COLOR.blotch)
  const F = [0, 0.45, 0.8, 1]
  const at = (k, f, s) => {
    const u = (k - k0) / (N - k0)
    const half = width * 0.5 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * u)), 0.5) * (1 - 0.12 * u)
    const a = fold * f
    const q = mids[k].clone()
      .addScaledVector(lat, s * half * f * Math.cos(a))
      .addScaledVector(UP, -half * f * Math.sin(a) + 0.012 * L * Math.sin(u * 37 + s * 2.1) * f * f)
    return q
  }
  const paint = (k, f, s) => {
    const u = (k - k0) / (N - k0)
    let c = leafCol.clone().multiplyScalar((0.82 + 0.3 * u) * (f === 0 ? 1.08 : 1))
    // 老叶从叶边和叶尖开始黄、再枯
    const edge = smooth(0.45, 1, 0.55 * f + 0.6 * u)
    c = mix(c, yellow, smooth(0.2, 0.6, age) * edge * 0.8)
    c = mix(c, dry, smooth(0.5, 1, age) * (0.35 + 0.65 * edge))
    if (blotch > 0 && hash(k, f * 9, s) > 0.62) c = mix(c, maroon, 0.55 * blotch)
    return c
  }

  for (const s of [-1, 1]) {
    for (let k = k0; k < N; k++) {
      const u = (k - k0) / (N - k0)
      const torn = u > 0.08 && u < 0.97 && draw() < tear
      const sag = torn ? 0.04 * L * draw() : 0
      const row = []
      for (const kk of [k, k + 1]) {
        const r = []
        for (const f of F) {
          let q = at(kk, f, s)
          // 撕开的地方：这一段的外侧往后缩一点，留出一道从叶边开到叶脉附近的口子，外侧再往下耷拉一点
          if (torn && kk === k && f > 0) q = q.lerp(at(k + 1, f, s), 0.42 * f * f)
          if (sag && f > 0) q.addScaledVector(UP, -sag * f * f)
          r.push(W.vert(q, paint(kk, f, s), swayAt(kk / N) * (1 + 0.6 * f * (torn ? 1.6 : 1)), phase + 0.4 * f * s))
        }
        row.push(r)
      }
      for (let j = 0; j < F.length - 1; j++) {
        if (s > 0) W.quad(row[0][j], row[0][j + 1], row[1][j], row[1][j + 1])
        else W.quad(row[0][j + 1], row[0][j], row[1][j + 1], row[1][j])
      }
    }
  }

  const where = (u, f = 0, side = 1) => {
    const x = k0 + clamp(u) * (N - k0), k = Math.min(N - 1, Math.floor(x))
    return at(k, f, side).lerp(at(k + 1, f, side), x - k)
  }
  // 叶片上某点的摆幅，给贴在叶面上的东西（发光叶脉、露珠）用，让它们跟着叶子一起摆
  where.sway = (u, f = 0) => swayAt((k0 + clamp(u) * (N - k0)) / N) * (1 + 0.6 * f)
  where.phase = phase
  return where
}

/** 卷着的新叶：从叶丛中间直直地伸出来的一根尖卷。 */
function cigar(W, top, s, lean, phase) {
  const pts = [], radii = []
  for (let k = 0; k <= 8; k++) {
    const t = k / 8
    pts.push(top.clone().add(new T.Vector3(lean.x * t * t, t * 0.95 * s, lean.z * t * t)))
    radii.push(s * 0.07 * (1 - 0.85 * t) + 0.004)
  }
  const c = col(COLOR.cigar)
  W.tube(pts, radii, 7, (k, j) => c.clone().multiplyScalar(0.85 + 0.25 * (j % 2) + 0.1 * k / 8), k => [0.05 * k / 8 * s, phase])
}

/** 假茎：下粗上细，绿底带深色斑，下部包着干枯的叶鞘。 */
function stem(W, x, y, z, H, R, lean, draw) {
  const rows = 14, pts = [], radii = []
  for (let k = 0; k <= rows; k++) {
    const v = k / rows
    pts.push(new T.Vector3(x + lean.x * v * v * H, y - 0.06 + v * H, z + lean.z * v * v * H))
    radii.push(R * (1 - 0.36 * v + 0.28 * Math.exp(-v * 9)))
  }
  const green = col(COLOR.stem), spot = col(COLOR.stemSpot), sheath = col(COLOR.sheath)
  const seed = draw() * 10
  W.tube(pts, radii, 11, (k, j) => {
    const v = k / rows
    let c = green.clone().multiplyScalar(0.78 + 0.3 * v)
    if (hash(k + seed, j) > 0.72) c = mix(c, spot, 0.6)
    // 叶鞘的竖条纹
    c.multiplyScalar(0.92 + 0.14 * (j % 2))
    const dryness = smooth(0.42, 0.05, v) * (0.55 + 0.45 * hash(j, seed))
    return mix(c, sheath, dryness)
  }, k => [0.02 * Math.pow(k / rows, 2) * H, 0])
  return pts[rows]
}

/** 果串：果轴弯出来再垂下，上面一圈圈香蕉往上翘，末端吊一个紫红花苞。 */
function bunch(W, crown, az, s, phase, draw) {
  const h = new T.Vector3(Math.cos(az), 0, Math.sin(az))
  const ctrl = [
    [0, -0.1], [0.22, 0.3], [0.62, 0.36], [0.95, 0.0], [1.05, -0.5], [1.04, -1.0], [1.0, -1.4],
  ].map(([a, b]) => crown.clone().addScaledVector(h, a * s).addScaledVector(UP, b * s))
  const curve = new T.CatmullRomCurve3(ctrl)
  const n = 40
  const pts = curve.getSpacedPoints(n)
  const stalk = col(COLOR.peduncle)
  const swayB = k => [0.12 * s * Math.pow(k / n, 1.4), phase]
  W.tube(pts, pts.map((_, k) => s * (0.065 - 0.02 * k / n)), 7, (k, j) => stalk.clone().multiplyScalar(0.8 + 0.12 * (j % 2)), swayB)

  // 一梳一梳的香蕉
  const ripe = col(COLOR.ripe), unripe = col(COLOR.unripe), tipCol = col(COLOR.fruitTip)
  const hands = 6
  for (let m = 0; m < hands; m++) {
    const t = 0.52 + 0.055 * m
    const k = Math.round(t * n)
    const c = pts[k], tg = curve.getTangentAt(t)
    const nrm = new T.Vector3().crossVectors(tg, UP).normalize()
    if (nrm.lengthSq() < 0.01) nrm.set(1, 0, 0)
    const bin = new T.Vector3().crossVectors(tg, nrm).normalize()
    const shrink = 1 - 0.07 * m
    const tone = mix(ripe, unripe, m / (hands - 1))
    for (let row = 0; row < 2; row++) {
      const count = row === 0 ? 9 - (m >> 1) : 7 - (m >> 1)
      for (let i = 0; i < count; i++) {
        const a = m * 1.9 + row * 0.25 + (i / count) * 5.2
        const d = nrm.clone().multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a))
        const L = s * shrink * (row === 0 ? 1 : 0.82) * (0.92 + 0.16 * draw())
        const o = c.clone().addScaledVector(UP, row * 0.03 * s)
        const f = [o.clone().addScaledVector(d, 0.05 * s)]
        f.push(f[0].clone().addScaledVector(d, 0.11 * L).addScaledVector(UP, 0.02 * L))
        f.push(f[1].clone().addScaledVector(d, 0.08 * L).addScaledVector(UP, 0.09 * L))
        f.push(f[2].clone().addScaledVector(d, 0.03 * L).addScaledVector(UP, 0.11 * L))
        f.push(f[3].clone().addScaledVector(d, -0.005 * L).addScaledVector(UP, 0.07 * L))
        f.push(f[4].clone().addScaledVector(UP, 0.025 * L))
        const r = [0.022, 0.04, 0.046, 0.042, 0.028, 0.01].map(v => v * L)
        const shade = tone.clone().multiplyScalar(0.92 + 0.16 * draw())
        W.tube(f, r, 5, (kk, j) => kk === 5 ? tipCol : shade.clone().multiplyScalar(0.9 + 0.1 * (j % 2)), () => swayB(k))
      }
    }
  }

  // 花苞：一个紫红的水滴，外面一层层苞片，最上面掀开两片，露出一排小黄花
  const end = pts[n], down = new T.Vector3(0, -1, 0)
  const profile = [0.05, 0.12, 0.165, 0.17, 0.15, 0.11, 0.06, 0.006]
  const hp = profile.map((_, k) => end.clone().addScaledVector(down, (k / (profile.length - 1)) * 0.55 * s))
  const heart = col(COLOR.heart), heartLight = col(COLOR.heartLight)
  W.tube(hp, profile.map(r => r * s), 10, (k, j) => mix(heart, heartLight, 0.35 * ((j + (k >> 1)) % 3 === 0 ? 1 : 0)).multiplyScalar(0.85 + 0.2 * k / 8), () => swayB(n))
  const flower = col(COLOR.flower)
  for (let b = 0; b < 2; b++) {
    const a = az + 1.2 + b * 2.4
    const d = new T.Vector3(Math.cos(a), 0, Math.sin(a))
    const hinge = end.clone().addScaledVector(down, 0.1 * s).addScaledVector(d, 0.11 * s)
    const tipP = hinge.clone().addScaledVector(d, 0.22 * s).addScaledVector(UP, 0.03 * s)
    const side = new T.Vector3(-d.z, 0, d.x).multiplyScalar(0.1 * s)
    const v0 = W.vert(hinge.clone().sub(side), heart, 0.1 * s, phase)
    const v1 = W.vert(hinge.clone().add(side), heart, 0.1 * s, phase)
    const v2 = W.vert(tipP.clone().addScaledVector(side, -0.6), heartLight, 0.14 * s, phase)
    const v3 = W.vert(tipP.clone().addScaledVector(side, 0.6), heartLight, 0.14 * s, phase)
    W.quad(v0, v1, v2, v3)
    // 苞片下面的小花
    for (let i = 0; i < 5; i++) {
      const q = hinge.clone().addScaledVector(side, (i - 2) * 0.35).addScaledVector(d, 0.02 * s)
      W.tube([q, q.clone().addScaledVector(down, 0.09 * s).addScaledVector(d, 0.03 * s)], [0.012 * s, 0.008 * s], 4, () => flower, () => swayB(n))
    }
  }
}

/**
 * 一株香蕉。opts：x z 位置，y 地面高，scale 大小，seed，fruit 是否结果，
 * cradles 是否有两片能坐能躺的叶子，young 是否是带紫斑的小苗。
 * 返回 { seats }：能坐的叶子上的点。
 */
export function bananaPlant(W, { x, z, y, scale: sc, seed, fruit = false, magicSlots = [], young = false }) {
  const draw = rng('banana-' + seed)
  const H = SIZE.stem * sc, R = SIZE.stemR * sc
  const leanAz = draw() * Math.PI * 2, leanAmt = 0.05 + 0.04 * draw()
  const lean = new T.Vector3(Math.cos(leanAz) * leanAmt, 0, Math.sin(leanAz) * leanAmt)
  const crown = stem(W, x, y, z, H, R, lean, draw)
  const az0 = draw() * Math.PI * 2
  const magic = []

  // 叶子按螺旋排：越老的叶子越低、越平、越垂、撕得越碎
  const count = sc > 1.5 ? 16 : sc > 0.8 ? 10 : sc > 0.45 ? 7 : 5
  for (let i = 0; i < count; i++) {
    const a = i / (count - 1)
    const az = az0 + i * 2.25
    const L = SIZE.leafLength * sc * (0.72 + 0.38 * Math.sin(Math.PI * (0.25 + 0.6 * a))) * (0.92 + 0.16 * draw())
    const base = crown.clone().addScaledVector(UP, -a * 0.32 * sc)
      .add(new T.Vector3(Math.cos(az), 0, Math.sin(az)).multiplyScalar(R * 0.45))
    const phase = draw() * 6.28
    if (magicSlots.includes(i)) {
      // 神奇叶子另外做（magic.js），这里只记下它长在哪里
      magic.push({ slot: i, base, az, L, phase })
      continue
    }
    leaf(W, {
      base, az, length: L, width: L * SIZE.leafWidth,
      rise: lerp(1.3, 0.55, a) + 0.1 * (draw() - 0.5),
      droop: lerp(0.55, 2.0, a * a) * (0.85 + 0.3 * draw()),
      fold: 0.3 + 0.25 * a, tear: lerp(0.08, 0.6, a), age: a > 0.85 ? 0.55 + 0.4 * draw() : 0.15 * a,
      blotch: young ? 0.9 : 0, sway: 1, phase, draw, twist: 0.15 * (draw() - 0.5),
      green: young ? COLOR.leafYoung : (a < 0.2 ? COLOR.leafYoung : COLOR.leaf),
    })
  }

  // 卷着的新叶
  cigar(W, crown.clone().addScaledVector(UP, -0.05 * sc), sc, lean.clone().multiplyScalar(2 * sc), draw() * 6)

  // 挂在假茎上的枯叶：叶柄折断，整片垂下来贴着茎
  const dead = sc > 0.8 ? 3 : 1
  for (let i = 0; i < dead; i++) {
    const az = az0 + 1.1 + i * 2.1
    const base = crown.clone().addScaledVector(UP, -0.38 * sc - 0.12 * i * sc)
      .add(new T.Vector3(Math.cos(az), 0, Math.sin(az)).multiplyScalar(R * 0.8))
    leaf(W, {
      base, az, rise: 0.3, droop: 3.2, length: SIZE.leafLength * sc * 0.62, width: SIZE.leafLength * sc * 0.16,
      fold: 0.9, tear: 0.6, age: 1, sway: 0.25, phase: draw() * 6, draw, petiole: 0.1,
    })
  }

  if (fruit) bunch(W, crown, az0 + 0.9, sc * 1.05, draw() * 6, draw)
  return { magic, crown, R }
}
