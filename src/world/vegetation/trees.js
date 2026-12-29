// 各种树。每种树做一个模型（树干和果子一个网格，树冠一个网格），岛上同种的树都用同一个模型成批画。
// 树冠的顶点色是浅色，季节的颜色在每棵树上乘上去，所以换季只要改颜色。
// 九种：海枣（巴比伦的椰枣树）、香柏、柏树、石榴、无花果、桃树、垂柳、松树、枫树。
// 第四轮加了野果园的酸果子树；第五轮加了樱花、银杏、丹桂、竹子、玉兰、青梅、酸浆。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { COLOR, TREE } from '../../config/palette.js'
import { swayMaterial } from '../../core/weave.js'
import { sprayGeometry, sprayMaterial } from './sprays.js'

const up = new T.Vector3(0, 1, 0)
const REDS = [0xd62a1a, 0xe84a1c, 0xb81e24, 0xf0762a, 0xcf2438, 0xe23a16], GOLDS = [0xffd42a, 0xffe650, 0xfac41e]
const SUMMER = { sakura: [0xe878b4, 3], magnolia: [0x9a78e0, 3], tamarind: [0xf0562a, 4], peach: [0xf09a6a, 1], willow: [0xa8d850, 2], maple: [0x8cc84a, 2], pomegranate: [0xf0683a, 2] }
const SNOWY = new T.Color(0xf4f7fc), COLD = new T.Color(0xc6d2ea)
const EVERGREEN = { cedar: 0x2f5a42, cypress: 0x274f38, pine: 0x2c5640, osmanthus: 0x34603c, bayberry: 0x335c3e, bamboo: 0x5a8a48, palm: 0x527a3e }
const PLUM = ['peach', 'sakura', 'greenplum', 'magnolia']
const RUSSET = { maple: 0xa8482e, ginkgo: 0xc89a3a, hawthorn: 0x8a5a3a, pomegranate: 0xa06a3a, willow: 0xb8a05a, tamarind: 0x8a7a4a }

// 一根弯一点的树干：几节圆柱接起来
function trunk(K, color, x0, z0, h, r, lean, draw, segs = 4) {
  let x = x0, z = z0, y = 0
  const dir = draw() * 6.28
  for (let i = 0; i < segs; i++) {
    const t = (i + 1) / segs
    const nx = x0 + Math.cos(dir) * lean * t * t, nz = z0 + Math.sin(dir) * lean * t * t, ny = h * t
    K.beam(shade(color, 0.9 + 0.2 * draw()), [x, y, z], [nx, ny, nz], r * (1 - 0.45 * t))
    x = nx; y = ny; z = nz
  }
  return [x, y, z]
}

// 树冠表面一片片翘起来的叶子（第八轮）：走近了看，树冠不再是几个光圆球。数字是每个球上贴几片、叶子多大
const LEAFY = { maple: [64, 0.15], ginkgo: [46, 0.11], sakura: [46, 0.09], osmanthus: [34, 0.1], peach: [40, 0.09], magnolia: [34, 0.12], hawthorn: [36, 0.09], pomegranate: [36, 0.09], fig: [30, 0.14], tamarind: [34, 0.09], greenplum: [36, 0.09], roxburgh: [30, 0.08], bayberry: [34, 0.1] }
// 哪种树用哪一格叶子：0 枫叶，1 银杏，2 普通叶，3 花
const SPRAY = { maple: 0, ginkgo: 1, sakura: 3, peach: 3, magnolia: 2 }
/** 把树冠里的球都拿掉，换成一蓬蓬叶片卡片，再从树干往每一蓬伸一根枝。 */
function leafy(W, C, kind, draw) {
  const balls = C.parts.filter(p => p[0] === G.ball); C.parts = C.parts.filter(p => p[0] !== G.ball)
  const s = new T.Vector3(), c = new T.Vector3(), thick = LEAFY[kind][0] / 46
  let low = 1e9; for (const b of balls) low = Math.min(low, c.setFromMatrixPosition(b[2]).y)
  const bark = kind === 'sakura' ? TREE.cherryBark : kind === 'peach' || kind === 'greenplum' ? TREE.peachBark : TREE.bark
  const clumps = balls.map((b, i) => {
    s.setFromMatrixScale(b[2]); c.setFromMatrixPosition(b[2]); const r = Math.cbrt(s.x * s.y * s.z)
    if (kind !== 'maple' && i % 2 === 0 && Math.hypot(c.x, c.z) > 0.25) W.beam(bark, [c.x * 0.2, low * 0.7 + c.y * 0.15, c.z * 0.2], [c.x * 0.92, c.y, c.z * 0.92], 0.028)
    return { m: b[2], n: Math.max(6, Math.round(11 * thick)), size: 0.34 + r * 0.85, flat: kind === 'maple' ? 1.5 : 0.5 }
  })
  return sprayGeometry(clumps, SPRAY[kind] ?? 2, draw)
}

const BUILD = {
  palm(W, C, draw) {
    const top = trunk(W, TREE.palmTrunk, 0, 0, 3.6, 0.16, 0.5, draw, 6)
    for (let i = 0; i < 6; i++) W.put(G.cyl8, shade(TREE.palmTrunk, 0.8), top[0] * i / 6, 3.6 * i / 6 + 0.3, top[2] * i / 6, 0.15, 0.06, 0.15)
    W.top = top      // 羽状叶在 HANG 里
    // 一串串金黄的椰枣
    for (let i = 0; i < 4; i++) { const a = i * 1.6; W.put(G.ball, TREE.dates, top[0] + Math.cos(a) * 0.25, top[1] - 0.15, top[2] + Math.sin(a) * 0.25, 0.13, 0.2, 0.13) }
  },
  cedar(W, C, draw) {
    // 香柏：粗干，几层平平展开的枝盘，一层比一层小
    trunk(W, TREE.bark, 0, 0, 3.4, 0.24, 0.15, draw)
    for (let k = 0; k < 5; k++) {
      const y = 1.2 + k * 0.55, rr = 1.9 - k * 0.32
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * 6.28 + draw(), d = rr * (0.45 + 0.4 * draw())
        C.put(G.ball, 0.85 + 0.15 * draw(), Math.cos(a) * d, y + draw() * 0.1, Math.sin(a) * d, rr * 0.55, 0.16, rr * 0.45, a)
      }
    }
  },
  cypress(W, C, draw) {
    trunk(W, TREE.bark, 0, 0, 0.6, 0.1, 0, draw, 1)
    for (let i = 0; i < 9; i++) { const t = i / 8; C.put(G.ball, 0.85 + 0.15 * draw(), (draw() - 0.5) * 0.1, 0.7 + t * 2.9, (draw() - 0.5) * 0.1, 0.42 * Math.sin(0.2 + t * 2.6), 0.55, 0.42 * Math.sin(0.2 + t * 2.6)) }
  },
  pomegranate(W, C, draw) {
    const top = trunk(W, TREE.bark, 0, 0, 1.1, 0.1, 0.25, draw)
    for (let i = 0; i < 12; i++) {
      const a = draw() * 6.28, d = 0.3 + draw() * 0.5
      C.put(G.ball, 0.85 + 0.15 * draw(), top[0] + Math.cos(a) * d, top[1] + 0.35 + draw() * 0.6, top[2] + Math.sin(a) * d, 0.45 + draw() * 0.15)
    }
    for (let i = 0; i < 14; i++) {
      const a = draw() * 6.28, d = 0.6 + draw() * 0.35
      W.put(G.ball, i % 3 ? TREE.pomegranate : TREE.pomFlower, top[0] + Math.cos(a) * d, top[1] + 0.2 + draw() * 0.8, top[2] + Math.sin(a) * d, i % 3 ? 0.08 : 0.05)
    }
  },
  fig(W, C, draw) {
    // 无花果：几根分叉的枝，宽宽的树冠，大叶子一团团
    for (let b = 0; b < 3; b++) trunk(W, TREE.figBark, (draw() - 0.5) * 0.2, (draw() - 0.5) * 0.2, 1.4, 0.09, 0.6, draw)
    for (let i = 0; i < 16; i++) {
      const a = draw() * 6.28, d = draw() * 1.1
      C.put(G.ball, 0.85 + 0.15 * draw(), Math.cos(a) * d, 1.5 + draw() * 0.7 - d * 0.2, Math.sin(a) * d, 0.5, 0.35, 0.5)
    }
    for (let i = 0; i < 10; i++) { const a = draw() * 6.28, d = 0.9 + draw() * 0.5; W.put(G.ball, TREE.fig, Math.cos(a) * d, 1.3 + draw() * 0.6, Math.sin(a) * d, 0.07, 0.09, 0.07) }
  },
  peach(W, C, draw) {
    // 桃树：歪歪扭扭的干，分成三四枝，枝头一团团花
    const base = trunk(W, TREE.peachBark, 0, 0, 0.8, 0.13, 0.15, draw, 2)
    for (let b = 0; b < 4; b++) {
      const a = b * 1.57 + draw() * 0.8, L = 0.9 + draw() * 0.4
      const end = [base[0] + Math.cos(a) * L * 0.7, base[1] + L, base[2] + Math.sin(a) * L * 0.7]
      W.beam(TREE.peachBark, base, end, 0.06)
      for (let i = 0; i < 4; i++) C.put(G.ball, 0.88 + 0.12 * draw(), end[0] + (draw() - 0.5) * 0.7, end[1] + (draw() - 0.3) * 0.5, end[2] + (draw() - 0.5) * 0.7, 0.32 + draw() * 0.14)
    }
  },
  willow(W, C, draw) {
    // 第十轮重做：粗短的老干，几根往上再往外弯的大枝；柳条在 HANG 里
    const top = trunk(W, TREE.bark, 0, 0, 1.75, 0.24, 0.35, draw, 5); W.put(G.ball, TREE.bark, 0, 0.05, 0, 0.32, 0.16, 0.32)
    W.boughs = []
    for (let b = 0; b < 8; b++) {
      const a = b / 8 * 6.28 + draw() * 0.4, R = 0.75 + draw() * 0.55, H = 1.2 + draw() * 0.75, pts = []
      for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push([top[0] + Math.cos(a) * R * t ** 1.3, top[1] - 0.15 + H * Math.sin(t * 1.9) / Math.sin(1.57), top[2] + Math.sin(a) * R * t ** 1.3]) }
      for (let k = 0; k < 5; k++) W.beam(shade(TREE.bark, 0.95 + 0.04 * k), pts[k], pts[k + 1], 0.062 * (1 - k * 0.17))
      W.boughs.push(pts)
    }
  },
  pine(W, C, draw) {
    trunk(W, TREE.bark, 0, 0, 2.8, 0.15, 0.1, draw)
    for (let k = 0; k < 5; k++) { const y = 0.9 + k * 0.48, r = 1.1 - k * 0.18; C.put(G.cone, 0.85 + 0.15 * draw(), 0, y, 0, r, 0.8, r, draw() * 6) }
  },
  // 野果园的酸果子树（第四轮）：山楂、杨梅、沙棘、酸角、刺梨
  hawthorn(W, C, draw) {
    // 山楂：矮矮的小树，枝头挂满一簇簇亮红的小果
    const top = trunk(W, TREE.bark, 0, 0, 1.0, 0.09, 0.3, draw)
    for (let i = 0; i < 11; i++) {
      const a = draw() * 6.28, d = draw() * 0.7
      C.put(G.ball, 0.85 + 0.15 * draw(), top[0] + Math.cos(a) * d, top[1] + 0.2 + draw() * 0.6, top[2] + Math.sin(a) * d, 0.38 + draw() * 0.12)
    }
    for (let i = 0; i < 16; i++) {
      const a = draw() * 6.28, d = 0.55 + draw() * 0.3, y = top[1] + 0.05 + draw() * 0.7
      for (let k = 0; k < 4; k++) W.put(G.ball, shade(TREE.hawthorn, 0.9 + 0.2 * draw()), Math.cos(a) * d + (draw() - 0.5) * 0.12, y - draw() * 0.1, Math.sin(a) * d + (draw() - 0.5) * 0.12, 0.065)
    }
  },
  bayberry(W, C, draw) {
    // 杨梅：圆圆密密的树冠，紫红色疙疙瘩瘩的果子
    const top = trunk(W, TREE.bark, 0, 0, 0.9, 0.12, 0.1, draw)
    for (let i = 0; i < 14; i++) {
      const a = draw() * 6.28, d = draw() * 0.8
      C.put(G.ball, 0.8 + 0.15 * draw(), Math.cos(a) * d, top[1] + 0.5 + draw() * 0.8 - d * 0.3, Math.sin(a) * d, 0.5, 0.45, 0.5)
    }
    for (let i = 0; i < 26; i++) {
      const a = draw() * 6.28, d = 0.75 + draw() * 0.35
      W.put(G.cyl8 ? G.ball : G.ball, shade(TREE.bayberry, 0.85 + 0.25 * draw()), Math.cos(a) * d, top[1] + 0.4 + draw() * 0.8, Math.sin(a) * d, 0.085)
    }
  },
  buckthorn(W, C, draw) {
    // 沙棘：一丛细枝的灌木，银绿的窄叶，橙黄的小果紧紧挤在枝上
    for (let b = 0; b < 6; b++) {
      const a = b / 6 * 6.28 + draw() * 0.5, L = 0.9 + draw() * 0.5
      const end = [Math.cos(a) * L * 0.45, L, Math.sin(a) * L * 0.45]
      W.beam(TREE.bark, [0, 0, 0], end, 0.035)
      for (let k = 0; k < 3; k++) { const t = 0.45 + k * 0.22; C.put(G.ball, 0.9 + 0.1 * draw(), end[0] * t, end[1] * t + 0.1, end[2] * t, 0.18, 0.28, 0.18) }
      for (let k = 0; k < 9; k++) { const t = 0.3 + k * 0.075; W.put(G.ball, shade(TREE.buckthorn, 0.9 + 0.2 * draw()), end[0] * t + (draw() - 0.5) * 0.06, end[1] * t, end[2] * t + (draw() - 0.5) * 0.06, 0.055) }
    }
  },
  tamarind(W, C, draw) {
    // 酸角：宽宽的伞形树冠，挂着一根根弯弯的棕色豆荚
    const top = trunk(W, TREE.figBark, 0, 0, 1.6, 0.14, 0.3, draw)
    for (let i = 0; i < 15; i++) {
      const a = draw() * 6.28, d = draw() * 1.3
      C.put(G.ball, 0.85 + 0.15 * draw(), top[0] + Math.cos(a) * d, top[1] + 0.3 + draw() * 0.3 - d * 0.15, top[2] + Math.sin(a) * d, 0.55, 0.25, 0.55)
    }
    for (let i = 0; i < 18; i++) {
      const a = draw() * 6.28, d = 0.5 + draw() * 1.1
      W.put(G.cyl8, shade(TREE.tamarind, 0.85 + 0.25 * draw()), top[0] + Math.cos(a) * d, top[1] - 0.05, top[2] + Math.sin(a) * d, 0.035, 0.32, 0.035, a, 0.3, 0.2)
    }
  },
  roxburgh(W, C, draw) {
    // 刺梨：带刺的野蔷薇灌木，粉色小花，黄绿色长满小刺的圆果
    for (let i = 0; i < 9; i++) {
      const a = draw() * 6.28, d = draw() * 0.5
      C.put(G.ball, 0.85 + 0.15 * draw(), Math.cos(a) * d, 0.35 + draw() * 0.45, Math.sin(a) * d, 0.38, 0.32, 0.38)
    }
    for (let i = 0; i < 14; i++) {
      const a = draw() * 6.28, d = 0.4 + draw() * 0.2, y = 0.3 + draw() * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d
      W.put(G.ball, i % 4 ? TREE.roxburgh : TREE.roseFlower, x, y, z, i % 4 ? 0.07 : 0.06)
      if (i % 4) for (let k = 0; k < 5; k++) { const b = k * 1.26; W.put(G.cone, shade(TREE.roxburgh, 0.8), x + Math.cos(b) * 0.06, y + Math.sin(b) * 0.06, z, 0.012, 0.035, 0.012, 0, 0, -b + Math.PI / 2) }
    }
  },
  maple(W, C, draw) {
    // 第九轮重做：干低低地分成几股，斜着往外伸，每股又分两三叉；叶子一层一层平平地铺在枝头，层和层之间透着光
    const base = trunk(W, TREE.bark, 0, 0, 0.75, 0.13, 0.12, draw, 3)
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * 6.28 + draw() * 0.7, high = k % 3, L = 0.95 - high * 0.22 + draw() * 0.25, y = base[1] + 0.45 + high * 0.48 + draw() * 0.15
      const knee = [base[0] + Math.cos(a) * L * 0.42, base[1] + (y - base[1]) * 0.62, base[2] + Math.sin(a) * L * 0.42], end = [base[0] + Math.cos(a) * L, y, base[2] + Math.sin(a) * L]
      W.beam(TREE.bark, base, knee, 0.062 - high * 0.008); W.beam(TREE.bark, knee, end, 0.04)
      for (let j = 0; j < 3; j++) {
        const b = a + (j - 1) * 0.75 + (draw() - 0.5) * 0.4, l = 0.34 + draw() * 0.2, p = [end[0] + Math.cos(b) * l, end[1] + (draw() - 0.35) * 0.2, end[2] + Math.sin(b) * l]
        W.beam(TREE.bark, end, p, 0.02); C.put(G.ball, 1, p[0], p[1] + 0.05, p[2], 0.44 + draw() * 0.12, 0.13, 0.44 + draw() * 0.12)
      }
      C.put(G.ball, 1, knee[0], knee[1] + 0.4, knee[2], 0.36, 0.12, 0.36)
    }
    W.beam(TREE.bark, base, [base[0], base[1] + 1.35, base[2]], 0.045)
    for (let j = 0; j < 4; j++) { const b = j * 1.57 + draw(); C.put(G.ball, 1, base[0] + Math.cos(b) * 0.28, base[1] + 1.4 + draw() * 0.28, base[2] + Math.sin(b) * 0.28, 0.4, 0.14, 0.4) }
  },
  // 第五轮：山间的新树种
  sakura(W, C, draw) {
    // 樱花：矮壮的干分出几根横着伸的枝，树冠又宽又扁，一层层的花云
    const base = trunk(W, TREE.cherryBark, 0, 0, 0.9, 0.15, 0.12, draw, 2)
    for (let b = 0; b < 5; b++) {
      const a = b / 5 * 6.28 + draw() * 0.6, L = 1.1 + draw() * 0.5
      const end = [base[0] + Math.cos(a) * L, base[1] + 0.45 + draw() * 0.3, base[2] + Math.sin(a) * L]
      W.beam(TREE.cherryBark, base, end, 0.07)
      for (let i = 0; i < 4; i++) C.put(G.ball, 0.9 + 0.1 * draw(), end[0] + (draw() - 0.5) * 0.8, end[1] + 0.15 + draw() * 0.35, end[2] + (draw() - 0.5) * 0.8, 0.45 + draw() * 0.15, 0.3, 0.45 + draw() * 0.15)
    }
    C.put(G.ball, 0.95, base[0], base[1] + 0.8, base[2], 0.8, 0.45, 0.8)
  },
  ginkgo(W, C, draw) {
    // 银杏：笔直的干，树冠像一把收起来的大扇子，上窄下宽，秋天一整棵金黄
    const top = trunk(W, TREE.bark, 0, 0, 2.6, 0.14, 0.05, draw, 3)
    for (let k = 0; k < 9; k++) {
      const y = 0.9 + k * 0.24, r = 0.85 - k * 0.07
      for (let i = 0; i < 3; i++) { const a = draw() * 6.28; C.put(G.ball, 0.88 + 0.12 * draw(), Math.cos(a) * r * 0.4, y, Math.sin(a) * r * 0.4, r * 0.75, 0.32, r * 0.75) }
    }
  },
  osmanthus(W, C, draw) {
    // 丹桂：一团又圆又密的深绿，叶缝里藏着一簇簇橙红的小花
    trunk(W, TREE.bark, 0, 0, 0.55, 0.11, 0.05, draw, 2)
    for (let i = 0; i < 16; i++) {
      const a = draw() * 6.28, e = draw() * 1.4 - 0.2, d = 0.55
      C.put(G.ball, 0.78 + 0.14 * draw(), Math.cos(a) * Math.cos(e) * d, 1.15 + Math.sin(e) * d * 0.9, Math.sin(a) * Math.cos(e) * d, 0.42)
    }
    for (let i = 0; i < 130; i++) {
      const a = draw() * 6.28, e = draw() * 1.6 - 0.35, d = 0.95
      W.put(G.ball, shade(TREE.osmanthus, 0.85 + 0.3 * draw()), Math.cos(a) * Math.cos(e) * d, 1.15 + Math.sin(e) * d * 0.85, Math.sin(a) * Math.cos(e) * d, 0.04)
    }
  },
  bamboo(W, C, draw) {
    // 竹子：一丛细高的竹竿，一节一节，顶上和节上散着一撮撮竹叶
    for (let k = 0; k < 9; k++) {
      const a = draw() * 6.28, d = draw() * 0.45, h = 2.6 + draw() * 1.6
      const x = Math.cos(a) * d, z = Math.sin(a) * d, lean = (draw() - 0.5) * 0.3
      const nodes = 7
      for (let j = 0; j < nodes; j++) {
        const t0 = j / nodes, t1 = (j + 1) / nodes
        W.beam(shade(TREE.bambooCane, 0.9 + 0.2 * draw()), [x + lean * t0 * t0, h * t0, z], [x + lean * t1 * t1, h * t1 - 0.02, z], 0.035)
        W.put(G.cyl8, shade(TREE.bambooCane, 0.75), x + lean * t1 * t1, h * t1, z, 0.04, 0.03, 0.04)
        if (j > 2) C.put(G.ball, 0.85 + 0.15 * draw(), x + lean * t1 * t1 + (draw() - 0.5) * 0.35, h * t1 + 0.05, z + (draw() - 0.5) * 0.35, 0.26, 0.09, 0.14, draw() * 6)
      }
      C.put(G.ball, 0.9, x + lean, h + 0.15, z, 0.3, 0.2, 0.3)
    }
  },
  magnolia(W, C, draw) {
    // 玉兰：几根往上斜伸的枝，枝头一朵朵大花（春天紫白，夏天换成绿叶）
    const base = trunk(W, TREE.bark, 0, 0, 0.8, 0.12, 0.1, draw, 2)
    for (let b = 0; b < 5; b++) {
      const a = b / 5 * 6.28 + draw() * 0.5, L = 1.0 + draw() * 0.6
      const end = [base[0] + Math.cos(a) * L * 0.5, base[1] + L, base[2] + Math.sin(a) * L * 0.5]
      W.beam(TREE.bark, base, end, 0.05)
      for (let i = 0; i < 5; i++) C.put(G.cone, 0.9 + 0.1 * draw(), end[0] + (draw() - 0.5) * 0.6, end[1] + (draw() - 0.3) * 0.5, end[2] + (draw() - 0.5) * 0.6, 0.16, 0.26, 0.16, draw() * 6)
      C.put(G.ball, 0.85, end[0], end[1] + 0.1, end[2], 0.34, 0.3, 0.34)
    }
  },
  greenplum(W, C, draw) {
    // 青梅：小树，枝条细密，挂着一颗颗圆圆的青绿梅子
    const top = trunk(W, TREE.peachBark, 0, 0, 0.9, 0.1, 0.25, draw)
    for (let i = 0; i < 10; i++) {
      const a = draw() * 6.28, d = draw() * 0.6
      C.put(G.ball, 0.85 + 0.15 * draw(), top[0] + Math.cos(a) * d, top[1] + 0.2 + draw() * 0.55, top[2] + Math.sin(a) * d, 0.36)
    }
    for (let i = 0; i < 26; i++) {
      const a = draw() * 6.28, d = 0.55 + draw() * 0.3
      W.put(G.ball, shade(TREE.greenplum, 0.85 + 0.3 * draw()), top[0] + Math.cos(a) * d, top[1] + 0.1 + draw() * 0.65, top[2] + Math.sin(a) * d, 0.07)
    }
  },
  physalis(W, C, draw) {
    // 酸浆：膝盖高的一丛，叶子下面吊着一个个橙红的小灯笼
    for (let b = 0; b < 7; b++) {
      const a = b / 7 * 6.28 + draw(), L = 0.35 + draw() * 0.2
      const end = [Math.cos(a) * L * 0.6, L, Math.sin(a) * L * 0.6]
      W.beam(TREE.physalisStem, [0, 0, 0], end, 0.02)
      C.put(G.ball, 0.85 + 0.15 * draw(), end[0], end[1] + 0.05, end[2], 0.18, 0.1, 0.18, a)
      for (let k = 0; k < 2; k++) {
        const x = end[0] * (0.6 + k * 0.3), z = end[2] * (0.6 + k * 0.3), y = end[1] * (0.55 + k * 0.25)
        W.put(G.cone, shade(TREE.physalis, 0.9 + 0.2 * draw()), x, y - 0.06, z, 0.065, 0.12, 0.065, 0, Math.PI)
      }
    }
  },
}

// 会随风摆的长枝条（第十轮）：柳条一根根垂到快挨着地，上面一对对细叶；椰子树的羽状叶，中间一根梗，两边排着长小叶。
// sway 是 [摆多大, 从什么时候摆起]，越往梢上摆得越大。
const HANG = {
  willow(W, draw) {
    const B = ribbons()
    for (let i = 0; i < 168; i++) {
      // 外面的柳条垂得长；靠里的一层短短地盖在大枝上，从上面看也是一团绿
      const cap = i >= 112, pts = W.boughs[i % W.boughs.length], f = cap ? 0.7 + draw() * 3.6 : 1.6 + draw() * 3.39, k = Math.floor(f), u = f - k, p = [0, 1, 2].map(j => pts[k][j] + (pts[k + 1][j] - pts[k][j]) * u), a = draw() * 6.28, out = 0.12 + 0.42 * draw(), ph = draw() * 6.28
      const low = 0.28 + 0.75 * draw() ** 1.5, L = cap ? 0.5 + 0.5 * draw() : Math.max(0.6, p[1] - low), n = Math.max(6, Math.round(L / 0.12)), tone = 0.8 + 0.32 * draw()
      let q = p
      for (let j = 1; j <= n; j++) {
        const t = j / n, e = 1 - (1 - Math.min(1, t * 2.4)) ** 2, c = [p[0] + Math.cos(a) * out * e, p[1] + (cap ? 0.24 : 0.1) * Math.sin(Math.min(1, t * (cap ? 1.6 : 3)) * 3.14) - L * t, p[2] + Math.sin(a) * out * e], w = 4.2 * t * t
        B.strip(q, c, 0.006, 0.62 * tone, w, ph + t * 0.9)
        // 一左一右两片细长的叶子，尖朝下
        for (const s of [-1, 1]) { const b = a + j * 2.4 + (s > 0 ? 0 : 3.14), l = (0.15 + 0.05 * draw()) * (1 - 0.35 * t); B.leaf(c, [Math.cos(b) * 0.5, -1, Math.sin(b) * 0.5], l, 0.021, tone * (0.88 + 0.2 * draw()), w, ph + t * 0.9) }
        q = c
      }
    }
    // 大枝上面盖一层新叶：从枝上冒出来，拱一下再垂下去
    for (let i = 0; i < 520; i++) {
      const pts = W.boughs[i % W.boughs.length], f = 0.9 + draw() * 4.09, k = Math.floor(f), u = f - k, a = draw() * 6.28, ph = draw() * 6.28, o = 0.1 + 0.16 * draw(), p = [0, 1, 2].map(j => pts[k][j] + (pts[k + 1][j] - pts[k][j]) * u), c = [p[0] + Math.cos(a) * o * 0.6, p[1] + 0.06 + 0.14 * draw(), p[2] + Math.sin(a) * o * 0.6], tone = 0.86 + 0.34 * draw()
      B.strip(p, c, 0.006, 0.6 * tone, 0.4, ph); for (const b of [a, a + 1.3, a - 1.3]) B.leaf(c, [Math.cos(b), -0.55, Math.sin(b)], 0.17 + 0.07 * draw(), 0.028, tone, 0.7, ph)
    }
    return B.geo()
  },
  palm(W, draw) {
    const B = ribbons(), T0 = W.top
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39996, rise = i < 5 ? 0.95 : 0.45 - 0.05 * (i - 5), len = 1.75 + draw() * 0.35, ph = draw() * 6.28, dir = [Math.cos(a), Math.sin(a)], side = [-Math.sin(a), Math.cos(a)], at = t => [T0[0] + dir[0] * len * (t - 0.12 * t * t), T0[1] + 0.12 + rise * Math.sin(t * 2.2) - 1.15 * t * t, T0[2] + dir[1] * len * (t - 0.12 * t * t)]
      let q = at(0); const n = 22, tone = 0.82 + 0.25 * draw()
      for (let j = 1; j <= n; j++) { const t = j / n, c = at(t), w = 1.3 * t * t; B.strip(q, c, 0.028 * (1 - 0.8 * t), 0.95, w, ph); if (j > 2) for (const s of [-1, 1]) { const l = 0.62 * Math.sin(Math.min(1, t * 1.02 + 0.08) * 3.0) ** 0.7 + 0.05; B.leaf(c, [side[0] * s + dir[0] * 0.55, -0.42 - 0.35 * t, side[1] * s + dir[1] * 0.55], l, 0.034, tone * (0.86 + 0.22 * draw()), w + 0.5, ph + t) } q = c }
    }
    return B.geo()
  },
}
function ribbons() {
  const P = [], N = [], K = [], S = [], I = [], d = new T.Vector3(), e = new T.Vector3(), n = new T.Vector3(), UP = new T.Vector3(0, 1, 0)
  const v = (x, y, z, k, w, p) => { P.push(x, y, z); n.set(x, 0.9, z).normalize(); N.push(n.x, n.y, n.z); K.push(k, k, k); S.push(w, p); return P.length / 3 - 1 }
  return {
    strip(a, b, r, k, w, p) { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e.crossVectors(d, Math.abs(d.y) > 0.9 * d.length() ? new T.Vector3(1, 0, 0.3) : UP).normalize().multiplyScalar(r); const i = v(a[0] - e.x, a[1] - e.y, a[2] - e.z, k, w, p); v(a[0] + e.x, a[1] + e.y, a[2] + e.z, k, w, p); v(b[0] - e.x, b[1] - e.y, b[2] - e.z, k, w, p); v(b[0] + e.x, b[1] + e.y, b[2] + e.z, k, w, p); I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2) },
    leaf(c, dir, l, wd, k, w, p) { d.set(...dir).normalize(); e.crossVectors(d, UP); if (e.lengthSq() < 0.01) e.set(1, 0, 0); e.normalize().multiplyScalar(wd); const m = [c[0] + d.x * l * 0.4, c[1] + d.y * l * 0.4 + 0.01, c[2] + d.z * l * 0.4], i = v(...c, k * 0.86, w, p); v(m[0] - e.x, m[1] - e.y, m[2] - e.z, k, w, p); v(m[0] + e.x, m[1] + e.y, m[2] + e.z, k, w, p); v(c[0] + d.x * l, c[1] + d.y * l, c[2] + d.z * l, k * 1.1, w, p); I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2) },
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(S, 2)); g.setIndex(I); return g },
  }
}

const cache = {}
function model(kind) {
  if (cache[kind]) return cache[kind]
  const draw = rng('tree-' + kind), W = new Kit(), C = new Kit()
  BUILD[kind](W, C, draw)
  const cards = LEAFY[kind] ? leafy(W, C, kind, rng('leafy-' + kind)) : null
  const wood = W.mesh(null).geometry, crown = C.parts.length ? C.mesh(null).geometry : null
  const hang = HANG[kind] ? HANG[kind](W, rng('hang-' + kind)) : null
  return (cache[kind] = { wood, crown, cards, hang })
}

/**
 * spots: [{ kind, x, y, z, s, turn }]。返回 { group, setSeason(key) }。
 */
export function makeTrees(grain, spots) {
  const group = new T.Group()
  const woodMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'bark')
  const crownMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'leaf')
  const sprayMat = sprayMaterial(grain), hangMat = swayMaterial(grain, 'leaf')
  const byKind = {}
  // 按 40 见方的区块拆开（第八轮）：镜头和影子看不到的区块整块不画，省一大半
  const count = {}
  for (const s of spots) { s.k = count[s.kind] = (count[s.kind] ?? -1) + 1; (byKind[s.kind + '|' + Math.floor((s.x + 120) / 40) + '|' + Math.floor((s.z + 120) / 40)] ||= []).push(s) }
  const crowns = []
  const m = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), at = new T.Vector3()
  for (const [key, list] of Object.entries(byKind)) {
    const kind = key.split('|')[0]
    const { wood, crown, cards, hang } = model(kind)
    const W = new T.InstancedMesh(wood, woodMat, list.length)
    const tops = [[crown, crownMat], [cards, sprayMat], [hang, hangMat]].filter(x => x[0]).map(([g, mat]) => new T.InstancedMesh(g, mat, list.length))
    list.forEach((s, i) => {
      m.compose(at.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.turn ?? 0), sc.setScalar(s.s ?? 1))
      W.setMatrixAt(i, m)
      for (const C of tops) { C.setMatrixAt(i, m); C.setColorAt(i, new T.Color(0xffffff)) }
    })
    for (const mesh of [W, ...tops]) { mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh) }
    for (const mesh of tops) crowns.push({ kind, mesh, list })
  }
  const tint = new T.Color()
  // 樱、桃只有春天（和冬天的梅）是花，别的季节换成叶子那一格
  function blossom(kind, on) {
    const M = cache[kind]; if (!M || !M.cards) return
    const U = M.cards.attributes.uv; M.bloom ??= true; if (M.bloom === on) return
    for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) + (on ? 0.5 : -0.5)); U.needsUpdate = true; M.bloom = on
  }
  function setSeason(key) {
    for (const k of ['sakura', 'peach']) blossom(k, key === 'spring' || key === 'winter' || (key === 'summer' && !!SUMMER[k]))
    for (const { kind, mesh, list } of crowns) {
      const base = TREE.tint[kind][key]
      list.forEach((s, n) => {
        const i = s.k
        // 每棵树颜色差一点点
        const j = ((i * 7919) % 97) / 97
        tint.set(base).multiplyScalar(0.9 + 0.2 * j)
        // 冬天：玉树琼枝，每棵树冠都压上一层雪，白里透一点原来的颜色
        // 第七轮：不再一片白。松柏这些常青树留着深绿，雪只压在枝头（grain.js 里朝天的面才白）；
        // 桃、樱、青梅有一部分开成红梅和粉梅；枫、银杏挂着几棵没落尽的赭红和暗金；别的才是玉树琼枝，白得也有冷有暖
        if (key === 'winter') {
          const g = EVERGREEN[kind]
          if (g) tint.set(g).multiplyScalar(0.85 + 0.35 * j)
          else if (PLUM.includes(kind) && i % 3 !== 1) tint.set(i % 3 ? 0xf09ab0 : 0xcf2f4c).multiplyScalar(0.92 + 0.16 * j)
          else if (RUSSET[kind] && i % 2) tint.set(RUSSET[kind]).multiplyScalar(0.85 + 0.3 * j)
          else tint.lerp(i % 2 ? SNOWY : COLD, 0.55)
        }
        // 第八轮：秋天的枫有朱红、绯红、橙红，银杏有深有浅的金；夏天不再一片绿，
        // 樱树开成粉紫的紫薇，玉兰那一片开成蓝紫的蓝花楹，酸角开成火红的凤凰木
        if (key === 'autumn' && kind === 'maple') tint.set(REDS[i % REDS.length]).multiplyScalar(0.92 + 0.2 * j)
        else if (key === 'autumn' && kind === 'ginkgo') tint.set(GOLDS[i % GOLDS.length]).multiplyScalar(1.12 + 0.14 * j)
        else if (key === 'autumn' && kind === 'sakura' && i % 2) tint.set(0xe0643a)
        else if (key === 'summer' && SUMMER[kind] && i % 5 < SUMMER[kind][1]) tint.set(SUMMER[kind][0]).multiplyScalar(0.88 + 0.22 * j)
        mesh.setColorAt(n, tint)
      })
      mesh.instanceColor.needsUpdate = true
    }
  }
  // 秋天的阳光透过叶子，背光的一面也是亮的红（emissive 跟着树的颜色走不了，给一点暖光就够）
  return { group, setSeason, setNight: n => { sprayMat.userData.thru.value = 0.24 * (1 - n) + 0.02 }, glow: (c, k) => { crownMat.emissive.set(c).multiplyScalar(k); sprayMat.emissive.copy(crownMat.emissive) } }
}

/** 鸟能停的地方：这种树树冠上面几个点（树自己的坐标）。 */
const perches = {}
export function perchAt(spot, n) {
  const list = perches[spot.kind] ||= (() => { const M = model(spot.kind), P = (M.cards || M.crown || M.hang).attributes.position, best = Array(8).fill(null); for (let i = 0; i < P.count; i += 3) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.floor((Math.atan2(x, z) / 6.2832 + 1) * 8) % 8; if (!best[k] || y > best[k][1]) best[k] = [x, y, z] } return best.filter(Boolean) })()
  const p = list[n % list.length], s = spot.s ?? 1, c = Math.cos(spot.turn ?? 0), q = Math.sin(spot.turn ?? 0)
  return { x: spot.x + (p[0] * c + p[2] * q) * s, y: spot.y + p[1] * s - 0.02, z: spot.z + (p[2] * c - p[0] * q) * s }
}

/** 这种树的树冠有多大：r 是能遮雨的半径，low 是叶子最低多高（树自己的坐标）。 */
const spread = {}
export function crownOf(kind) {
  return spread[kind] ||= (() => { const M = model(kind), P = (M.cards || M.crown || M.hang).attributes.position, R = []; let top = 0; for (let i = 0; i < P.count; i += 5) { R.push(Math.hypot(P.getX(i), P.getZ(i))); top = Math.max(top, P.getY(i)) } R.sort((a, b) => a - b); return { r: R[Math.floor(R.length * 0.78)] || 0.5, top } })()
}

/** 这种树的树干网格（知了趴在上面）。 */
export const woodOf = kind => model(kind).wood
export const TREE_KINDS = Object.keys(BUILD)
