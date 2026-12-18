// 各种树。每种树做一个模型（树干和果子一个网格，树冠一个网格），岛上同种的树都用同一个模型成批画。
// 树冠的顶点色是浅色，季节的颜色在每棵树上乘上去，所以换季只要改颜色。
// 九种：海枣（巴比伦的椰枣树）、香柏、柏树、石榴、无花果、桃树、垂柳、松树、枫树。
// 第四轮加了野果园的酸果子树；第五轮加了樱花、银杏、丹桂、竹子、玉兰、青梅、酸浆。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from './kit/tools.js'
import { Kit, G, shade } from './houses.js'
import { COLOR, TREE } from './palette.js'

const up = new T.Vector3(0, 1, 0)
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

const BUILD = {
  palm(W, C, draw) {
    const top = trunk(W, TREE.palmTrunk, 0, 0, 3.6, 0.16, 0.5, draw, 6)
    for (let i = 0; i < 6; i++) W.put(G.cyl8, shade(TREE.palmTrunk, 0.8), top[0] * i / 6, 3.6 * i / 6 + 0.3, top[2] * i / 6, 0.15, 0.06, 0.15)
    // 一圈长长的羽状叶，往外拱起再垂下
    for (let i = 0; i < 13; i++) {
      const a = i / 13 * Math.PI * 2 + draw() * 0.3, droop = 0.2 + draw() * 0.5
      for (let k = 0; k < 7; k++) {
        const t = (k + 0.5) / 7, rr = 0.3 + t * 1.7
        const y = top[1] + 0.25 + Math.sin(t * Math.PI * 0.8) * 0.45 - t * t * droop * 1.6
        C.put(G.ball, 0.92 + 0.1 * draw(), top[0] + Math.cos(a) * rr, y, top[2] + Math.sin(a) * rr, 0.06 + 0.22 * Math.sin(t * Math.PI), 0.025, 0.16, -a + Math.PI / 2)
      }
    }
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
    const top = trunk(W, TREE.bark, 0, 0, 2.0, 0.17, 0.3, draw)
    C.put(G.ball, 0.9, top[0], top[1] + 0.3, top[2], 1.0, 0.5, 1.0)
    // 一条条垂下来的柳枝
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * 6.28 + draw() * 0.2, d = 0.7 + draw() * 0.4, L = 1.2 + draw() * 0.8
      C.put(G.box, 0.8 + 0.2 * draw(), top[0] + Math.cos(a) * d, top[1] + 0.2 - L / 2, top[2] + Math.sin(a) * d, 0.09, L, 0.05, -a)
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
    const top = trunk(W, TREE.bark, 0, 0, 1.6, 0.13, 0.25, draw)
    for (let i = 0; i < 14; i++) {
      const a = draw() * 6.28, d = draw() * 0.8
      C.put(G.ball, 0.82 + 0.18 * draw(), top[0] + Math.cos(a) * d, top[1] + 0.3 + draw() * 1.0, top[2] + Math.sin(a) * d, 0.5 + draw() * 0.15)
    }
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
    for (let i = 0; i < 40; i++) {
      const a = draw() * 6.28, e = draw() * 1.3 - 0.2, d = 0.9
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

const cache = {}
function model(kind) {
  if (cache[kind]) return cache[kind]
  const draw = rng('tree-' + kind), W = new Kit(), C = new Kit()
  BUILD[kind](W, C, draw)
  const wood = W.mesh(null).geometry, crown = C.mesh(null).geometry
  return (cache[kind] = { wood, crown })
}

/**
 * spots: [{ kind, x, y, z, s, turn }]。返回 { group, setSeason(key) }。
 */
export function makeTrees(grain, spots) {
  const group = new T.Group()
  const woodMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')
  const crownMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'leaf')
  const byKind = {}
  for (const s of spots) (byKind[s.kind] ||= []).push(s)
  const crowns = []
  const m = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), at = new T.Vector3()
  for (const [kind, list] of Object.entries(byKind)) {
    const { wood, crown } = model(kind)
    const W = new T.InstancedMesh(wood, woodMat, list.length)
    const C = new T.InstancedMesh(crown, crownMat, list.length)
    list.forEach((s, i) => {
      m.compose(at.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.turn ?? 0), sc.setScalar(s.s ?? 1))
      W.setMatrixAt(i, m)
      C.setMatrixAt(i, m)
      C.setColorAt(i, new T.Color(0xffffff))
    })
    for (const mesh of [W, C]) { mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh) }
    crowns.push({ kind, mesh: C, list })
  }
  const tint = new T.Color()
  function setSeason(key) {
    for (const { kind, mesh, list } of crowns) {
      const base = TREE.tint[kind][key]
      list.forEach((s, i) => {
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
        mesh.setColorAt(i, tint)
      })
      mesh.instanceColor.needsUpdate = true
    }
  }
  return { group, setSeason }
}

export const TREE_KINDS = Object.keys(BUILD)
