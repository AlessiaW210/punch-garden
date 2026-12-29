// 第四轮（2026-12-18）几块地方的新东西：
//   美食天地：彩虹果市（几十种水果按颜色一格格摆在三层木台上）、中间的水果塔、冒香气的灶屋。
//   戏水乐园：超大滑梯塔（五条彩色滑道绕下来落进溅水池）、人工造浪池（浪一排排推到沙滩上）。
//   观星台：两张带纱帐的豪华大躺椅、黄铜大望远镜、地上的二十八宿观星环、夜里头顶浮着的二十八宿星图。
//   野果园：Punch 偷果子留下的梯子、翻倒的篮子和啃了一半的果子。
//   抱抱雪坡：猴子形状的雪人（抱在一起的一对、背着小猴的妈妈、抱着奥兰的小 Punch……）。
// 每个部件都在自己的坐标里画：地面 y = 0，正面朝 +z。S 是实心的，W 是夜里会亮的。
// 这个文件是自己新写的。
import * as T from 'three'
import { glowTexture } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { COLOR, HOUSE, GARDEN } from '../../config/palette.js'

// ---------------------------------------------------------------------------
// 水果：每种一个小函数，大小按真水果比 Punch（站着 0.55 高）
// ---------------------------------------------------------------------------
const F = {
  strawberry: 0xe8303e, apple: 0xd8323a, cherry: 0xc01830, lychee: 0xe85a6a, dragon: 0xe8407a,
  orange: 0xf59a2a, mango: 0xf2b23a, persimmon: 0xf07a28, peach: 0xf8b4a0,
  banana: 0xf6d23a, lemon: 0xf6e04a, pineapple: 0xe0a83a,
  pear: 0xd8d05a, kiwi: 0x8a6a3a, durian: 0x9aa83a, melon: 0x3f8a3a,
  grape: 0x7a3a9a, blueberry: 0x3a4a9a, plum: 0x6a2a5a, coconut: 0x7a5434,
  leaf: 0x4f9a3a, stem: 0x5a3a22,
}
/** 一个水果，底部在 y，大小倍数 s。 */
export function fruit(S, kind, x, y, z, s = 1, turn = 0) {
  const r = 0.07 * s
  switch (kind) {
    case 'banana':
      // 一把香蕉：五根弯弯的往上翘
      for (let i = 0; i < 5; i++) {
        const a = turn + (i - 2) * 0.28
        S.put(G.cyl8, F.banana, x + Math.sin(a) * r * 0.9, y + r * 0.6, z + Math.cos(a) * r * 0.9, r * 0.32, r * 2.6, r * 0.32, a, 1.1)
        S.put(G.ball, 0x5a4a2a, x + Math.sin(a) * r * 2.1, y + r * 1.05, z + Math.cos(a) * r * 2.1, r * 0.16)
      }
      S.put(G.cyl8, 0x8a7a3a, x, y + r * 0.6, z, r * 0.22, r * 0.5, r * 0.22)
      break
    case 'strawberry':
      S.put(G.cone, F.strawberry, x, y + r * 0.6, z, r * 0.7, r * 1.2, r * 0.7, 0, Math.PI)
      S.put(G.ball, F.leaf, x, y + r * 1.2, z, r * 0.55, r * 0.15, r * 0.55)
      break
    case 'durian':
      S.put(G.ball, F.durian, x, y + r * 1.4, z, r * 1.5, r * 1.35, r * 1.4)
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, b = (i % 5 - 2) * 0.5, nx = Math.cos(b) * Math.sin(a), ny = Math.sin(b), nz = Math.cos(b) * Math.cos(a)
        S.put(G.cone, 0x7a8a2a, x + nx * r * 1.45, y + r * 1.4 + ny * r * 1.3, z + nz * r * 1.4, r * 0.18, r * 0.4, r * 0.18, a, Math.PI / 2 - b)
      }
      break
    case 'mango':
      S.put(G.ball, F.mango, x, y + r * 0.8, z, r * 1.3, r * 0.85, r * 0.95, turn)
      S.put(G.ball, 0xf07a3a, x + Math.sin(turn) * r * 0.4, y + r * 1.1, z + Math.cos(turn) * r * 0.4, r * 0.8, r * 0.55, r * 0.6, turn)
      break
    case 'melon':
      S.put(G.ball, F.melon, x, y + r * 1.9, z, r * 2.4, r * 1.9, r * 2.1, turn)
      for (let i = 0; i < 6; i++) S.put(G.ball, 0x2a5a2a, x, y + r * 1.9, z, r * 2.42, r * 1.92, r * 0.25, turn + i / 6 * Math.PI)
      break
    case 'grape':
      for (let k = 0; k < 4; k++) for (let i = 0; i <= 3 - k; i++) {
        const a = i * 2.1 + k, d = (3 - k) * r * 0.25
        S.put(G.ball, shade(F.grape, 0.9 + 0.2 * ((i + k) % 2)), x + Math.sin(a) * d, y + r * (0.4 + k * 0.5), z + Math.cos(a) * d, r * 0.42)
      }
      S.put(G.ball, F.leaf, x, y + r * 2.3, z, r * 0.6, r * 0.12, r * 0.5)
      break
    case 'pineapple':
      S.put(G.ball, F.pineapple, x, y + r * 1.3, z, r * 0.95, r * 1.35, r * 0.95)
      for (let i = 0; i < 6; i++) { const a = i * 1.05; S.put(G.cone, 0x4f8a3a, x + Math.sin(a) * r * 0.2, y + r * 2.9, z + Math.cos(a) * r * 0.2, r * 0.18, r * 1.1, r * 0.18, a, 0.35) }
      break
    case 'pear':
      S.put(G.ball, F.pear, x, y + r * 0.75, z, r * 0.95)
      S.put(G.ball, F.pear, x, y + r * 1.55, z, r * 0.6)
      S.put(G.cyl8, F.stem, x, y + r * 2.15, z, r * 0.07, r * 0.4, r * 0.07)
      break
    case 'kiwi':
      S.put(G.ball, F.kiwi, x, y + r * 0.7, z, r * 0.9, r * 0.7, r * 1.1, turn)
      S.put(G.cyl, 0x8ac83a, x, y + r * 1.15, z, r * 0.55, r * 0.06, r * 0.55)
      S.put(G.cyl, 0xf6f0c8, x, y + r * 1.19, z, r * 0.16, r * 0.04, r * 0.16)
      break
    case 'dragon':
      S.put(G.ball, F.dragon, x, y + r * 1.0, z, r * 1.0, r * 1.15, r * 1.0)
      for (let i = 0; i < 8; i++) { const a = i * 0.8; S.put(G.cone, i % 2 ? 0x8ac84a : 0xf06a9a, x + Math.sin(a) * r * 0.95, y + r * (0.6 + (i % 3) * 0.4), z + Math.cos(a) * r * 0.95, r * 0.15, r * 0.45, r * 0.15, a, 1.0) }
      break
    case 'coconut':
      S.put(G.ball, F.coconut, x, y + r * 1.3, z, r * 1.35, r * 1.25, r * 1.35)
      break
    case 'cherry': case 'blueberry': case 'lychee': {
      // 一小捧小果
      const c = F[kind], rr = kind === 'blueberry' ? r * 0.35 : r * 0.5
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + turn; S.put(G.ball, shade(c, 0.9 + 0.15 * (i % 2)), x + Math.sin(a) * rr * 1.1, y + rr, z + Math.cos(a) * rr * 1.1, rr) }
      if (kind === 'cherry') S.beam(F.stem, [x, y + rr * 2, z], [x, y + rr * 4, z + rr], 0.006)
      break
    }
    default: {
      // 苹果、橘子、柿子、桃子、柠檬、李子：圆的，顶上一点梗和一片叶
      const squash = kind === 'persimmon' ? 0.75 : kind === 'lemon' ? 0.85 : 1
      const sx = kind === 'lemon' ? 1.25 : 1
      S.put(G.ball, F[kind], x, y + r * squash, z, r * sx, r * squash, r, turn)
      if (kind === 'peach') S.put(G.ball, 0xf0806a, x + Math.sin(turn) * r * 0.35, y + r * 1.05, z + Math.cos(turn) * r * 0.35, r * 0.7)
      if (kind === 'persimmon') S.put(G.ball, F.leaf, x, y + r * 1.5, z, r * 0.5, r * 0.12, r * 0.5)
      else {
        S.put(G.cyl8, F.stem, x, y + r * squash * 2, z, r * 0.07, r * 0.4, r * 0.07)
        S.put(G.ball, F.leaf, x + r * 0.2, y + r * squash * 2.1, z, r * 0.3, r * 0.06, r * 0.15)
      }
    }
  }
}

// 彩虹的顺序：红、橙、黄、绿、紫，每格一种
const RAINBOW = ['strawberry', 'cherry', 'apple', 'lychee', 'dragon', 'peach', 'persimmon', 'orange', 'mango', 'pineapple', 'banana', 'lemon',
  'pear', 'kiwi', 'durian', 'melon', 'grape', 'plum', 'blueberry', 'coconut']
export const FRUIT_NAMES = '草莓 樱桃 苹果 荔枝 火龙果 桃子 柿子 橘子 芒果 菠萝 香蕉 柠檬 梨 猕猴桃 榴莲 西瓜 葡萄 李子 蓝莓 椰子'.split(' ')

/** 一个木格子装满一种水果，排得整整齐齐。 */
function crate(S, kind, x, y, z, w, d, ry) {
  const wood = shade(COLOR.wood, 1.15)
  S.put(G.box, wood, x, y + 0.06, z, w, 0.12, d, ry)
  S.put(G.box, shade(COLOR.wood, 0.75), x, y + 0.125, z, w - 0.04, 0.01, d - 0.04, ry)
  const big = kind === 'melon' || kind === 'durian' || kind === 'pineapple' || kind === 'coconut'
  const step = big ? 0.26 : 0.15, nu = Math.max(1, Math.floor((w - 0.04) / step)), nv = Math.max(1, Math.floor((d - 0.04) / step))
  const cx = Math.cos(ry), cz = -Math.sin(ry), sx = Math.sin(ry), sz = Math.cos(ry)
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u = (i - (nu - 1) / 2) * step, v = (j - (nv - 1) / 2) * step
    fruit(S, kind, x + cx * u + sx * v, y + 0.1, z + cz * u + sz * v, big ? 0.8 : 1, ry + i * 0.7)
  }
}

/** 彩虹果市：三层弧形的木台，每层一排木格，二十种水果按彩虹的颜色从左到右，顶上一道条纹遮阳篷。 */
export function rainbowMarket(S, W, R = 6.4, a0 = -0.95, a1 = 0.55) {
  const wood = shade(COLOR.wood, 1.1)
  const n = 10, span = a1 - a0
  for (let tier = 0; tier < 3; tier++) {
    const r = R + tier * 0.45, y = tier * 0.32
    // 台子
    for (let i = 0; i < n * 2; i++) {
      const a = a0 + span * (i + 0.5) / (n * 2)
      S.put(G.box, shade(COLOR.wood, 0.85 + 0.1 * (i % 2)), Math.sin(a) * r, y / 2 + 0.16, Math.cos(a) * r, r * span / (n * 2) + 0.02, y + 0.32, 0.46, a)
    }
    for (let i = 0; i < n; i++) {
      // 每层错开半格，三层合起来 30 格，按彩虹顺序取
      const a = a0 + span * (i + 0.5) / n, k = Math.floor((i * 3 + tier) * RAINBOW.length / (n * 3))
      crate(S, RAINBOW[k], Math.sin(a) * r, y + 0.32, Math.cos(a) * r, r * span / n - 0.08, 0.4, a)
    }
  }
  // 遮阳篷：柱子和一道彩条的篷布
  const rr = R + 1.3
  for (let i = 0; i <= 6; i++) {
    const a = a0 + span * i / 6
    S.put(G.cyl8, wood, Math.sin(a) * rr, 1.2, Math.cos(a) * rr, 0.05, 2.4, 0.05)
    W.put(G.ball, HOUSE.glow, Math.sin(a) * rr, 2.25, Math.cos(a) * rr, 0.07)
  }
  const stripes = [0xf2a0a8, 0xfff2df, 0xf6c87a, 0xfff2df, 0xa8d8a0, 0xfff2df, 0xb8a8e8, 0xfff2df]
  for (let i = 0; i < 24; i++) {
    const a = a0 + span * (i + 0.5) / 24
    S.put(G.box, stripes[i % stripes.length], Math.sin(a) * (rr - 0.65), 2.2, Math.cos(a) * (rr - 0.65), rr * span / 24 + 0.02, 0.03, 1.5, a, -0.32)
    // 篷边一排小三角旗
    S.put(G.cone, stripes[(i + 2) % stripes.length], Math.sin(a) * (rr - 1.38), 1.92, Math.cos(a) * (rr - 1.38), 0.08, 0.16, 0.02, a, Math.PI)
  }
}

/** 水果塔：五层的白瓷托盘一层比一层小，每层摆一圈一种水果，顶上一大把香蕉。 */
export function fruitTower(S) {
  const tiers = [['melon', 0.95], ['orange', 0.78], ['apple', 0.62], ['grape', 0.46], ['strawberry', 0.32]]
  S.put(G.cyl, shade(COLOR.marble, 1.05), 0, 0.12, 0, 1.15, 0.24, 1.15)
  let y = 0.24
  tiers.forEach(([kind, r], k) => {
    S.put(G.cyl8, GARDEN.gold, 0, y + 0.2, 0, 0.04, 0.4, 0.04)
    y += 0.4
    S.put(G.cyl, 0xfffaf0, 0, y, 0, r, 0.04, r)
    S.put(G.cyl, GARDEN.gold, 0, y + 0.02, 0, r + 0.02, 0.015, r + 0.02)
    const n = Math.round(r * (kind === 'melon' ? 7 : 13))
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k; fruit(S, kind, Math.sin(a) * (r - 0.13), y + 0.02, Math.cos(a) * (r - 0.13), kind === 'melon' ? 0.75 : 1, a) }
  })
  fruit(S, 'banana', 0, y + 0.02, 0, 1.6)
  fruit(S, 'pineapple', 0, y + 0.12, 0, 1.0)
}

/** 灶屋：开敞的木棚，三口灶上炖着锅、炒着菜，一面墙挂着锅勺。返回冒香气的几个点（本地坐标）。 */
export function kitchen(S, W, draw) {
  const wood = COLOR.wood, roof = 0xc9805a
  S.put(G.box, shade(COLOR.stone, 1.15), 0, 0.06, 0, 3.0, 0.12, 1.8)
  for (const sx of [-1.4, 1.4]) for (const sz of [-0.8, 0.8]) S.put(G.cyl8, wood, sx, 0.95, sz, 0.06, 1.9, 0.06)
  for (const side of [-1, 1]) S.put(G.box, shade(roof, 0.9 + 0.1 * side), 0, 2.05, side * 0.5, 3.3, 0.06, 1.2, 0, side * 0.45)
  S.put(G.box, shade(roof, 0.7), 0, 2.3, 0, 3.4, 0.08, 0.08)
  // 灶台：砖砌的长台，三个灶眼，里面透着火光
  S.put(G.box, 0xc87a5a, 0, 0.4, -0.35, 2.6, 0.6, 0.7)
  S.put(G.box, shade(0xc87a5a, 1.1), 0, 0.72, -0.35, 2.7, 0.05, 0.78)
  const spots = []
  ;[-0.85, 0, 0.85].forEach((x, i) => {
    W.put(G.box, 0xff8a3a, x, 0.3, 0.01, 0.3, 0.2, 0.02)
    if (i === 1) {
      // 炒锅
      S.put(G.dome, 0x3a3a3a, x, 0.92, -0.35, 0.32, -0.16, 0.32)
      for (let k = 0; k < 6; k++) S.put(G.ball, [0xf2c84a, 0x6ac04a, 0xe8603a][k % 3], x + Math.sin(k) * 0.15, 0.86, -0.35 + Math.cos(k) * 0.12, 0.05)
      S.beam(COLOR.woodDark, [x + 0.3, 0.9, -0.35], [x + 0.62, 0.98, -0.35], 0.018)
    } else {
      // 炖锅
      S.put(G.cyl, i ? 0xb8b0a0 : 0x8a5a3a, x, 0.92, -0.35, 0.26, 0.36, 0.26)
      S.put(G.cyl, 0xf2c870, x, 1.08, -0.35, 0.23, 0.02, 0.23)
      S.put(G.ball, 0x3a3a3a, x, 1.12, -0.35, 0.03)
    }
    spots.push([x, 1.2, -0.35])
  })
  // 烟囱
  S.put(G.box, 0xb86a4a, 1.1, 2.0, -0.65, 0.3, 1.6, 0.3)
  spots.push([1.1, 2.9, -0.65])
  // 后墙挂着锅勺，台面上蔬菜和面团
  for (let i = 0; i < 5; i++) S.put(G.cyl, i % 2 ? 0x8a8a8a : 0xb87a3a, -1.0 + i * 0.45, 1.45, -0.78, 0.13, 0.02, 0.13, 0, Math.PI / 2)
  S.put(G.box, shade(COLOR.wood, 1.2), 0, 0.55, 0.55, 2.2, 0.06, 0.5)
  for (const sx of [-1, 1]) S.put(G.box, COLOR.woodDark, sx * 1.0, 0.27, 0.55, 0.06, 0.54, 0.45)
  for (let i = 0; i < 8; i++) {
    const kind = ['banana', 'orange', 'apple', 'mango', 'pineapple', 'peach', 'kiwi', 'lemon'][i]
    fruit(S, kind, -0.9 + i * 0.26, 0.58, 0.55 + (i % 2 ? 0.1 : -0.1), 1, i)
  }
  // 屋檐下一串灯笼
  for (let i = 0; i < 5; i++) W.put(G.ball, 0xff9a5a, -1.2 + i * 0.6, 1.75, 0.95, 0.09, 0.12, 0.09)
  return spots
}

/**
 * 明档灶台（第五轮）：开敞的小摊，客人站在台前就能看见火。四种：
 *   grill 炭烤架（一排串在烤，炭火透红），oven 圆顶的砖烤炉（炉口里火光，铲子上一张饼），
 *   wok 大炒锅灶（锅里翻着菜，锅铲搭在边上），steamer 蒸笼灶（三层竹蒸笼冒白气）。
 * 每个都有一根高高的铁皮烟囱，顶上一个小尖帽；台后一张条纹布篷。
 * 原点在台前的地上，台子朝 +z。返回往外飘香气的点（本地坐标）。
 */
export function openStall(S, W, draw, kind) {
  const brick = 0xc87a5a, brickL = shade(brick, 1.12), stone = shade(COLOR.stone, 1.1), wood = COLOR.wood
  const stripe = { grill: 0xe8604a, oven: 0xf2a83a, wok: 0x4f9fe0, steamer: 0x6ac06a }[kind]
  const spots = []
  // 台子：砖砌的灶身，石板台面，前面一道木台给客人放碗
  S.put(G.box, brick, 0, 0.38, -0.55, 1.9, 0.76, 0.9)
  for (let i = 0; i < 6; i++) S.put(G.box, shade(brick, 0.85 + 0.25 * draw()), -0.8 + i * 0.32, 0.2 + (i % 2) * 0.25, -0.09, 0.26, 0.1, 0.02)
  S.put(G.box, stone, 0, 0.79, -0.55, 2.0, 0.06, 1.0)
  S.put(G.box, shade(wood, 1.15), 0, 0.72, 0.15, 2.0, 0.05, 0.36)
  for (const sx of [-0.9, 0.9]) S.put(G.box, COLOR.woodDark, sx, 0.36, 0.22, 0.06, 0.72, 0.06)
  // 小凳
  for (const sx of [-0.6, 0, 0.6]) { S.put(G.cyl, shade(wood, 1.1), sx, 0.42, 0.62, 0.14, 0.05, 0.14); S.put(G.cyl8, COLOR.woodDark, sx, 0.2, 0.62, 0.03, 0.4, 0.03) }
  if (kind === 'grill') {
    // 炭槽：黑铁的长槽，里面一层透红的炭，上面一排烤串
    S.put(G.box, 0x3a3634, 0, 0.88, -0.55, 1.5, 0.14, 0.5)
    for (let i = 0; i < 14; i++) W.put(G.ball, i % 3 ? 0xff6a2a : 0xffb040, -0.65 + i * 0.1, 0.93, -0.55 + (draw() - 0.5) * 0.25, 0.06, 0.035, 0.06)
    for (let i = 0; i < 8; i++) {
      const x = -0.6 + i * 0.17
      S.beam(0xd8c8a0, [x, 1.0, -0.85], [x, 1.0, -0.2], 0.008)
      for (let k = 0; k < 4; k++) S.put(G.box, [0xb8582e, 0xd8a040, 0x8ac04a, 0xc8402e][(i + k) % 4], x, 1.0, -0.72 + k * 0.13, 0.07, 0.07, 0.09)
    }
    spots.push([0, 1.15, -0.55])
  } else if (kind === 'oven') {
    // 圆顶砖炉：半个球，前面一个拱形的炉口，火光透出来；台上一张刚出炉的饼
    S.put(G.dome, brickL, 0, 0.82, -0.6, 0.72, 0.62, 0.6)
    S.put(G.box, 0x2a2018, 0, 1.02, -0.02, 0.4, 0.3, 0.04)
    W.put(G.box, 0xff8a3a, 0, 0.98, -0.01, 0.32, 0.2, 0.02)
    S.put(G.cyl, 0xe8b860, 0.7, 0.84, -0.2, 0.2, 0.03, 0.2)
    S.beam(COLOR.woodDark, [-0.9, 0.85, 0.0], [-0.3, 1.0, -0.2], 0.02)
    S.put(G.cyl, 0xd8a050, -0.25, 1.0, -0.22, 0.13, 0.015, 0.13)
    spots.push([0, 1.1, 0.05])
  } else if (kind === 'wok') {
    // 两个灶眼：一口大黑锅里翻着菜，一口汤锅；锅下面火苗
    S.put(G.dome, 0x2e2e2e, -0.45, 0.98, -0.55, 0.42, -0.2, 0.42)
    for (let k = 0; k < 9; k++) S.put(G.ball, [0xf2c84a, 0x6ac04a, 0xe8603a][k % 3], -0.45 + Math.sin(k * 2) * 0.2, 0.93, -0.55 + Math.cos(k * 2) * 0.16, 0.06)
    S.beam(COLOR.woodDark, [-0.1, 0.98, -0.55], [0.25, 1.08, -0.45], 0.02)
    S.put(G.cyl, 0xb8b0a0, 0.5, 1.02, -0.55, 0.3, 0.38, 0.3)
    S.put(G.cyl, 0xf2c870, 0.5, 1.2, -0.55, 0.27, 0.02, 0.27)
    W.put(G.cone, 0xff7a2a, -0.45, 0.86, -0.55, 0.22, 0.14, 0.22)
    W.put(G.box, 0xff8a3a, -0.45, 0.42, -0.09, 0.3, 0.18, 0.02)
    spots.push([-0.45, 1.1, -0.55], [0.5, 1.3, -0.55])
  } else {
    // 蒸笼：竹编的圆笼，三层叠着，最上面一个盖子
    for (const x of [-0.45, 0.45]) {
      for (let k = 0; k < 3; k++) {
        S.put(G.cyl, shade(0xd8b878, 0.92 + 0.08 * k), x, 0.92 + k * 0.17, -0.55, 0.34, 0.15, 0.34)
        S.put(G.cyl, shade(0xb8945a, 1), x, 0.85 + k * 0.17 + 0.07, -0.55, 0.35, 0.02, 0.35)
      }
      S.put(G.dome, 0xd8b878, x, 1.3, -0.55, 0.34, 0.16, 0.34)
      spots.push([x, 1.5, -0.55])
    }
    W.put(G.box, 0xff8a3a, 0, 0.42, -0.09, 0.5, 0.18, 0.02)
  }
  // 铁皮烟囱：从灶后面伸上去，比布篷高，顶上一顶小尖帽
  S.put(G.cyl8, 0x8a8480, 0.75, 1.9, -0.95, 0.12, 2.3, 0.12)
  S.put(G.cyl8, 0x6a6460, 0.75, 1.2, -0.95, 0.14, 0.06, 0.14)
  S.put(G.cyl8, 0x6a6460, 0.75, 2.4, -0.95, 0.14, 0.06, 0.14)
  S.put(G.cone, 0x5a5450, 0.75, 3.18, -0.95, 0.24, 0.18, 0.24)
  for (const sx of [0.6, 0.9]) S.beam(0x5a5450, [sx, 3.02, -0.95], [sx, 3.1, -0.95], 0.012)
  spots.push([0.75, 3.15, -0.95])
  // 布篷：台后两根柱子，条纹布斜着往前伸
  for (const sx of [-1.0, 1.0]) S.put(G.cyl8, wood, sx, 1.1, -1.05, 0.05, 2.2, 0.05)
  for (let i = 0; i < 6; i++) S.put(G.box, i % 2 ? 0xfff6e8 : stripe, -0.83 + i * 0.333, 2.05, -0.55, 0.333, 0.04, 1.1, 0, -0.3)
  for (let i = 0; i < 12; i++) S.put(G.cone, i % 2 ? 0xfff6e8 : stripe, -0.92 + i * 0.167, 1.84, 0.0, 0.08, 0.12, 0.02, 0, Math.PI)
  // 篷下挂一串小灯
  for (let i = 0; i < 6; i++) W.put(G.ball, 0xffd08a, -0.85 + i * 0.34, 1.68, 0.02, 0.05)
  return spots
}

/**
 * 分区网格 + 错落篮筐的水果陈列（第五轮）：围着水果塔一圈六个区，按色相一路过渡：
 * 草莓（深红）→ 苹果（红）→ 橘子（橙）→ 芒果（橙黄）→ 香蕉（黄）→ 榴莲（黄绿）。
 * 每个区一块矮木台，上面三列两排篮子，越往里越高（前低后高，像台阶），篮子大小也不一样；
 * 区和区之间留出走道，Punch 和小猴子能从中间穿过去。
 * 原点在水果塔中心。r0 是木台内边的半径。
 */
export function fruitGrid(S, draw, r0 = 2.0) {
  const ZONES = ['strawberry', 'apple', 'orange', 'mango', 'banana', 'durian']
  const basket = 0xc89a5a, basketD = 0x9a7040
  ZONES.forEach((kind, z) => {
    const a = z / ZONES.length * Math.PI * 2 + Math.PI / ZONES.length
    const ca = Math.sin(a), cb = Math.cos(a)
    // 木台
    const mid = r0 + 0.75
    S.put(G.box, shade(COLOR.wood, 1.18), ca * mid, 0.08, cb * mid, 1.45, 0.16, 1.3, a)
    S.put(G.box, COLOR.woodDark, ca * (r0 + 0.08), 0.1, cb * (r0 + 0.08), 1.5, 0.2, 0.08, a)
    // 3 列 × 2 排篮子：外排低、内排高；中间那列再高一点，错落着
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      const u = (col - 1) * 0.45, d = r0 + 0.35 + (1 - row) * 0.0 + row * 0.75
      const x = ca * d + cb * u, zz = cb * d - ca * u
      const lift = 0.16 + (1 - row) * 0.22 + (col === 1 ? 0.1 : 0) + draw() * 0.04
      const r = 0.19 + (col === 1 ? 0.04 : 0) + draw() * 0.02
      if (lift > 0.2) S.put(G.cyl8, shade(COLOR.wood, 1.05), x, lift / 2 + 0.08, zz, r * 0.7, lift - 0.16, r * 0.7)
      // 篮子：编织的圆筐，口沿一道深色边
      S.put(G.cyl, shade(basket, 0.92 + 0.12 * draw()), x, lift + 0.08, zz, r, 0.16, r)
      S.put(G.cyl, basketD, x, lift + 0.16, zz, r * 1.04, 0.025, r * 1.04)
      // 水果堆成小山
      const n = kind === 'durian' ? 3 : kind === 'banana' ? 2 : 7
      for (let k = 0; k < n; k++) {
        const ka = k / n * 6.28 + draw(), kd = k === 0 ? 0 : r * 0.5
        fruit(S, kind, x + Math.cos(ka) * kd, lift + 0.16 + (k === 0 ? 0.06 : 0), zz + Math.sin(ka) * kd, kind === 'durian' ? 1.4 : kind === 'banana' ? 1.2 : 1.05, ka)
      }
    }
  })
}

// ---------------------------------------------------------------------------
// 戏水乐园
// ---------------------------------------------------------------------------
const SLIDE = [0xf2c84a, 0xe8604a, 0x4f9fe0, 0x6ac06a, 0xb07ae0]

/** 超大滑梯塔：塔在原点，三层平台，顶上条纹大伞；五条滑道落进 land（塔的本地坐标）旁边的溅水池。 */
export function slideTower(S, W, land) {
  const H = 6.2, wood = shade(COLOR.wood, 1.15), white = 0xf6f2ea
  for (const sx of [-0.9, 0.9]) for (const sz of [-0.9, 0.9]) S.put(G.cyl8, white, sx, H / 2, sz, 0.1, H, 0.1)
  for (const y of [2.2, 4.2, H]) {
    S.put(G.box, wood, 0, y, 0, 2.1, 0.12, 2.1)
    for (const side of [0, 1, 2, 3]) {
      const a = side * Math.PI / 2
      S.put(G.box, SLIDE[side], Math.sin(a) * 1.0, y + 0.35, Math.cos(a) * 1.0, 2.0, 0.06, 0.05, a)
    }
  }
  // 绕塔的楼梯
  const steps = 96
  let rail = null
  for (let k = 0; k < steps; k++) {
    const a = k * 0.2, y = k / steps * H, r = 1.3
    S.put(G.box, wood, Math.sin(a) * r, y + 0.05, Math.cos(a) * r, 0.5, 0.05, 0.27, a + Math.PI / 2)
    const q = [Math.sin(a) * (r + 0.27), y + 0.45, Math.cos(a) * (r + 0.27)]
    if (k % 4 === 0) S.put(G.cyl8, white, q[0], y + 0.25, q[2], 0.02, 0.4, 0.02)
    if (rail) S.beam(white, rail, q, 0.018)
    rail = q
  }
  // 顶上的大伞
  S.put(G.cyl8, white, 0, H + 0.9, 0, 0.06, 1.8, 0.06)
  const n = 16
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2
    S.put(G.box, SLIDE[i % SLIDE.length], Math.sin(a) * 0.8, H + 1.45, Math.cos(a) * 0.8, 0.34, 0.03, 1.75, a, 0.42)
    W.put(G.ball, HOUSE.glow, Math.sin(a) * 1.55, H + 1.12, Math.cos(a) * 1.55, 0.05)
  }
  S.put(G.ball, GARDEN.gold, 0, H + 1.9, 0, 0.12)
  // 五条滑道：都从塔上出发，绕着、拐着、冲下来，最后在溅水池边上并排出口
  const lx = land[0], lz = land[1], L = Math.hypot(lx, lz), ux = lx / L, uz = lz / L, px = -uz, pz = ux
  const out = (k, back) => new T.Vector3(lx - ux * back + px * (k - 2) * 0.55, 0.45, lz - uz * back + pz * (k - 2) * 0.55)
  const v = (x, y, z) => new T.Vector3(x, y, z)
  const curves = []
  // 1 螺旋：从顶层绕塔三圈
  { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = Math.atan2(ux, uz) + Math.PI + t * Math.PI * 5.5, r = 2.1 + t * 0.4; pts.push(v(Math.sin(a) * r, H - 0.1 - t * (H - 1.4), Math.cos(a) * r)) } pts.push(out(0, 1.0), out(0, 0)); curves.push(pts) }
  // 2 高速直冲：一道长长的坡，中间一个驼峰
  curves.push([v(ux * 1.1 + px * 0.3, H, uz * 1.1 + pz * 0.3), v(ux * 2.2, H - 1.8, uz * 2.2), v(lx * 0.55, 1.9, lz * 0.55), v(lx * 0.7, 2.3, lz * 0.7), out(1, 1.0), out(1, 0)])
  // 3 大 S 弯：从中层甩到一边再甩回来
  curves.push([v(px * 1.1, 4.25, pz * 1.1), v(px * 3.2 + ux * 0.5, 3.6, pz * 3.2 + uz * 0.5), v(px * 3.4 + ux * 2.2, 2.6, pz * 3.4 + uz * 2.2), v(lx * 0.6 + px * 0.6, 1.5, lz * 0.6 + pz * 0.6), out(2, 1.0), out(2, 0)])
  // 4 另一边的大 S 弯
  curves.push([v(-px * 1.1, 4.25, -pz * 1.1), v(-px * 3.0 - ux * 0.6, 3.5, -pz * 3.0 - uz * 0.6), v(-px * 3.6 + ux * 1.2, 2.5, -pz * 3.6 + uz * 1.2), v(lx * 0.55 - px * 1.2, 1.3, lz * 0.55 - pz * 1.2), out(3, 1.0), out(3, 0)])
  // 5 小朋友的缓坡：从低层慢慢绕下来
  curves.push([v(-ux * 1.1 - px * 0.4, 2.25, -uz * 1.1 - pz * 0.4), v(-px * 2.2 - ux * 1.8, 1.8, -pz * 2.2 - uz * 1.8), v(-px * 3.6, 1.2, -pz * 3.6), v(lx * 0.5 - px * 2.4, 0.8, lz * 0.5 - pz * 2.4), out(4, 1.0), out(4, 0)])
  curves.forEach((pts, k) => {
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal')
    const tube = new T.TubeGeometry(curve, 140, 0.19, 10, false)
    S.put(tube, SLIDE[k], 0, 0, 0, 1)
    // 撑着滑道的白柱子
    for (let i = 1; i < 12; i++) {
      const p = curve.getPoint(i / 12)
      if (p.y > 0.6 && Math.hypot(p.x, p.z) > 1.6) S.put(G.cyl8, white, p.x, p.y / 2 - 0.1, p.z, 0.05, p.y - 0.2, 0.05)
    }
    W.put(G.ball, HOUSE.glow, pts[0].x, pts[0].y + 0.4, pts[0].z, 0.06)
  })
  // 溅水池
  S.put(G.cyl, 0xf6f2ea, lx, 0.1, lz, 1.9, 0.2, 1.6, Math.atan2(ux, uz))
  S.put(G.cyl, 0x6ac8e0, lx, 0.15, lz, 1.75, 0.2, 1.45, Math.atan2(ux, uz))
}

// ---------- 池水和池底（第九轮）：水是透的，看得见底下一格格的瓷砖和晃动的光网 ----------
let tileMap = null
function poolTiles() {
  if (tileMap) return tileMap
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')
  g.fillStyle = '#e4f6fa'; g.fillRect(0, 0, 256, 256)
  const tone = ['#9fe2ee', '#86d6e8', '#aeeaf2', '#74cae2', '#94dcec']
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = tone[(i * 7 + j * 3 + (i * j) % 5) % 5]; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 5) }
  tileMap = new T.CanvasTexture(c); tileMap.wrapS = tileMap.wrapT = T.RepeatWrapping; tileMap.colorSpace = T.SRGBColorSpace; tileMap.anisotropy = 4; return tileMap
}
const poolTime = { value: 0 }, poolDay = { value: 1 }
export const poolClock = (t, day) => { poolTime.value = t; poolDay.value = day }
const CAUSTIC = `float caustic(vec2 p, float t){ vec2 q = p; float c = 0.0; for (int i = 0; i < 3; i++) { float a = float(i) * 2.1; q = p + vec2(cos(t * 0.9 - q.x * 1.7 + a), sin(t * 0.8 + q.y * 1.6 - a)) * 0.42; c += 1.0 / (0.6 + 9.0 * abs(sin(q.x * 2.3 + t * 0.5) + cos(q.y * 2.1 - t * 0.4))); } return clamp(c * 0.5, 0.0, 1.4); }`
export function poolBedMaterial() {
  const m = new T.MeshLambertMaterial({ map: poolTiles(), vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = s => { s.uniforms.pt = poolTime; s.uniforms.pd = poolDay; s.vertexShader = 'varying vec3 pAt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n pAt = (modelMatrix * vec4(transformed, 1.0)).xyz;'); s.fragmentShader = 'uniform float pt, pd; varying vec3 pAt; ' + CAUSTIC + '\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(0.75, 1.0, 1.0) * caustic(pAt.xz * 1.5, pt * 1.5) * 0.2 * vColor.b * pd;') }
  return m
}
/** 水面：wave 是 [浪高, 池长]，长是 0 就是平静的小池子。 */
export function poolWaterMaterial(amp, d) {
  return new T.ShaderMaterial({ uniforms: { t: poolTime, day: poolDay, amp: { value: amp }, d: { value: d } }, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false,
    vertexShader: `uniform float t, amp, d; varying vec3 wAt; varying vec2 at; varying float crest;
      float h(vec3 p){ float k = clamp(p.z / d + 0.5, 0.0, 1.0), s = sin(p.z * 1.7 + t * 2.0 + 0.25 * sin(p.x * 0.9)); return amp * (0.3 + 0.7 * smoothstep(0.0, 0.35, k)) * (pow(max(0.0, s), 3.0) - 0.2); }
      void main(){ vec3 p = position; at = p.xz; crest = d > 0.0 ? pow(max(0.0, sin(p.z * 1.7 + t * 2.0 + 0.25 * sin(p.x * 0.9))), 6.0) : 0.0; if (d > 0.0) p.y += h(p); p.y += 0.006 * sin(p.x * 5.0 + t * 2.3) * cos(p.z * 4.0 - t * 1.7); vec4 w = modelMatrix * vec4(p, 1.0); wAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float t, day, d, amp; varying vec3 wAt; varying vec2 at; varying float crest; ${CAUSTIC}
      float n(vec2 p){ return sin(p.x * 3.1 + t * 1.3) * cos(p.y * 2.7 - t) + 0.5 * sin(p.x * 7.3 - t * 1.9 + p.y * 4.0) + 0.35 * cos(p.y * 11.0 + t * 2.4 - p.x * 5.0); }
      void main(){
        vec3 V = normalize(cameraPosition - wAt); float e = 0.05; vec2 q = wAt.xz;
        vec3 N = normalize(vec3((n(q) - n(q + vec2(e, 0.0))) * 0.9, 1.0, (n(q) - n(q + vec2(0.0, e))) * 0.9)); if (isOrthographic) V = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
        float fres = 0.04 + 0.6 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
        float k = d > 0.0 ? clamp(at.y / d + 0.5, 0.0, 1.0) : 0.45;
        vec3 body = mix(vec3(0.42, 0.9, 0.92), vec3(0.06, 0.5, 0.74), k);
        vec3 col = mix(body, vec3(0.78, 0.92, 1.0), fres);
        float a = mix(0.28, 0.6, k) + fres * 0.5;
        // 太阳打在水面上的碎光
        float g = pow(max(0.0, dot(reflect(-V, N), normalize(vec3(0.45, 0.75, 0.3)))), 90.0); col += vec3(1.0, 0.97, 0.88) * g * 1.3 * day; a += g;
        // 浪尖和池边的白沫，一小团一小团的
        float b = 0.5 + 0.5 * sin(q.x * 13.0 + 3.0 * sin(q.y * 7.0 + t)) * cos(q.y * 15.0 - 2.0 * sin(q.x * 6.0));
        float foam = crest * smoothstep(0.15, 0.8, b + crest * 0.5) * 0.85; if (d > 0.0) foam = max(foam, smoothstep(0.13, 0.0, k + 0.025 * sin(q.x * 4.0 + t * 1.6) + 0.02 * sin(t * 1.1)) * smoothstep(0.2, 0.75, b));
        col = mix(col, vec3(1.0), foam); a = max(a, foam * 0.92);
        gl_FragColor = vec4(col * mix(0.25, 1.0, day), clamp(a, 0.0, 0.96)); }` })
}

/**
 * 造浪池（第九轮重做）：原来是贴在地上的一张蓝面，看着像蓝色的地。现在是一个真的池子：
 * 四周白瓷砖的池壁高出地面，一头深一头浅，池底铺着一格格浅蓝瓷砖，水是透明的，光网在池底晃；
 * 浅的那头是缓缓的沙坡，走上坡、再走进水里。浪从深的那头一排排推过来，泳圈、皮球和小黄鸭跟着一起一伏。
 * 返回 { group, update(t), bed(x,z), level }：池底和水面的高度给 Punch 踩水用（池子自己的坐标）。
 */
export const POOL = { w: 7.5, d: 5.4, level: 0.56, wall: 0.68, ramp: 5.2 }
export function wavePool(S, W, grain) {
  const { w, d, level, wall } = POOL, white = 0xf8f5ee, blue = 0x4ab4d8
  // 池壁：外面一圈蓝白瓷砖，上面一圈圆润的白压顶
  const side = (x, z, sx, sz) => { S.put(G.box, white, x, wall / 2, z, sx, wall, sz); S.put(G.box, blue, x, wall * 0.62, z, sx + 0.02, 0.09, sz + 0.02); S.put(G.box, 0xffffff, x, wall + 0.02, z, sx + 0.1, 0.07, sz + 0.1) }
  for (const s of [-1, 1]) side(s * (w / 2 + 0.13), 0.1, 0.26, d + 0.2)
  side(0, d / 2 + 0.13, w + 0.52, 0.26)
  for (const s of [-1, 1]) side(s * (POOL.ramp / 2 + (w - POOL.ramp) / 4 + 0.06), -d / 2 + 0.0, (w - POOL.ramp) / 2 + 0.1, 0.26)
  // 不锈钢扶梯
  for (const s of [-1, 1]) for (const q of [-0.16, 0.16]) { const x = s * (w / 2 + 0.02), z = 0.9 + q; S.beam(0xc8d4dc, [x - s * 0.14, 0.2, z], [x - s * 0.14, 0.95, z], 0.018); S.beam(0xc8d4dc, [x - s * 0.14, 0.95, z], [x + s * 0.26, 0.95, z], 0.018); S.beam(0xc8d4dc, [x + s * 0.26, 0.95, z], [x + s * 0.26, 0.7, z], 0.018) }
  // 躺椅和条纹伞：沙坡两边
  for (const [i, x] of [[0, -3.35], [1, 3.35]]) { const c = SLIDE[i]; S.put(G.box, white, x, 0.2, -d / 2 - 0.95, 0.42, 0.06, 0.95, 0, -0.15); S.put(G.box, c, x, 0.235, -d / 2 - 0.9, 0.36, 0.03, 0.7, 0, -0.15); S.put(G.cyl8, white, x + (i ? 0.45 : -0.45), 0.8, -d / 2 - 0.75, 0.03, 1.6, 0.03); S.put(stripedUmbrella(c), 0xffffff, x + (i ? 0.45 : -0.45), 1.6, -d / 2 - 0.75, 0.75, 0.32, 0.75) }
  // 造浪机房：深的那头，蓝白相间，开着一排百叶
  S.put(G.box, 0xfaf4e6, 0, 0.75, d / 2 + 0.8, w * 0.5, 1.3, 0.9); S.put(G.box, 0x5cc4e4, 0, 1.44, d / 2 + 0.8, w * 0.53, 0.12, 1.04); for (const q of [-1, 1]) S.put(new T.TorusGeometry(0.24, 0.07, 8, 24), q < 0 ? 0xff7a3a : 0xffd23a, q * w * 0.18, 1.75, d / 2 + 0.8)
  for (let i = 0; i < 7; i++) S.put(G.box, i % 2 ? 0x8ad4ea : 0xbfe8f4, (i - 3) * w * 0.065, 1.0, d / 2 + 0.34, 0.34, 0.5, 0.03)
  // 救生员高椅，椅背上挂一个救生圈
  S.put(G.box, white, w / 2 + 0.75, 1.3, -0.6, 0.4, 0.06, 0.4)
  for (const s of [-1, 1]) for (const z of [-0.85, -0.35]) S.beam(white, [w / 2 + 0.75 + s * 0.24, 0, z], [w / 2 + 0.75 + s * 0.16, 1.3, -0.6 + (z + 0.6) * 0.6], 0.03)
  S.put(G.box, 0xe8604a, w / 2 + 0.75, 1.6, -0.43, 0.4, 0.5, 0.05)
  S.put(new T.TorusGeometry(0.16, 0.05, 8, 20), 0xff7a3a, w / 2 + 0.75, 0.8, -0.95, 1)

  const group = new T.Group()
  // 池底和里壁、沙坡：一张会拐弯的面。z 从沙坡外沿一直到深处
  const bed = z => { const a = -d / 2 - 1.5, b = -d / 2 - 0.1, c = -d / 2 + 2.5; if (z < b) return 0.02 + (level + 0.05) * Math.max(0, Math.min(1, (z - a) / (b - a))); const k = Math.min(1, (z - b) / (c - b)), s = k * k * (3 - 2 * k); return level + 0.07 - (level + 0.03) * s }
  {
    const P = [], U = [], C = [], I = [], row = [], put = (x, y, z, u, v, c) => { P.push(x, y, z); U.push(u, v); C.push(...c); return P.length / 3 - 1 }
    const IS = [], n = 40, z0 = -d / 2 - 1.5, sand = [0.95, 0.8, 0.56], tile = [0.8, 0.95, 1]
    for (let i = 0; i <= n; i++) { const z = z0 + (d + 1.5) * i / n, y = bed(z), hw = z < -d / 2 ? POOL.ramp / 2 : w / 2, k = z < -d / 2 + 0.4 ? 0 : 1, dark = 1 - 0.2 * Math.min(1, Math.max(0, (level - y) / level)), c = sand.map((v, q) => (v + (tile[q] - v) * k) * dark); row.push([-1, -0.5, 0, 0.5, 1].map(s => put(s * hw, y, z, s * hw * 0.8, z * 0.8, c))) }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) (z0 + (d + 1.5) * (i + 0.5) / n < -d / 2 + 0.35 ? IS : I).push(row[i][j], row[i + 1][j], row[i + 1][j + 1], row[i][j], row[i + 1][j + 1], row[i][j + 1])
    const wallStrip = (x0, zA, x1, zB) => { const L = Math.hypot(x1 - x0, zB - zA), c = [0.86, 0.98, 1], a = put(x0, 0, zA, 0, 0, c), b = put(x1, 0, zB, L * 0.8, 0, c), e = put(x1, wall, zB, L * 0.8, wall * 0.8, c), f = put(x0, wall, zA, 0, wall * 0.8, c); I.push(a, b, e, a, e, f) }
    wallStrip(-w / 2, -d / 2, -w / 2, d / 2); wallStrip(w / 2, -d / 2, w / 2, d / 2); wallStrip(-w / 2, d / 2, w / 2, d / 2)
    // 沙坡两侧的小挡墙
    for (const s of [-1, 1]) { const x = s * POOL.ramp / 2, c = [1.0, 0.96, 0.9]; for (let i = 0; i < 8; i++) { const za = z0 + 1.5 * i / 8, zb = z0 + 1.5 * (i + 1) / 8, a = put(x, 0, za, 0, 0, c), b = put(x, 0, zb, 0.1, 0, c), e = put(x, bed(zb), zb, 0.1, 0.1, c), f = put(x, bed(za), za, 0, 0.1, c); IS.push(a, b, e, a, e, f) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals()
    const m = new T.Mesh(g, poolBedMaterial()); m.receiveShadow = true; group.add(m)
    const gs = g.clone(); gs.setIndex(IS); gs.computeVertexNormals(); const beach = new T.Mesh(gs, (grain || { apply: x => x }).apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'walls')); beach.receiveShadow = true; group.add(beach)
  }
  { const g = new T.PlaneGeometry(w, d, 44, 64); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, poolWaterMaterial(0.15, d)); m.position.y = level; m.renderOrder = 3; group.add(m) }
  // 漂着的东西：泳圈、西瓜皮球、小黄鸭、粉红火烈鸟
  const floats = [], mat = new T.MeshLambertMaterial({ vertexColors: true })
  const float = (x, z, build) => { const K = new Kit(); build(K); const m = K.mesh(mat); m.castShadow = true; group.add(m); floats.push({ m, x, z, ph: x * 2 + z }) }
  const ring = (K, a, b) => { for (let i = 0; i < 8; i++) K.put(new T.TorusGeometry(0.26, 0.09, 12, 10, Math.PI / 4), i % 2 ? a : b, 0, 0.03, 0, 1, 1, 1, i * Math.PI / 4, Math.PI / 2) }
  float(-2.5, 1.0, K => ring(K, 0xffffff, 0xf2604a)); float(2.1, -0.3, K => ring(K, 0xffe04a, 0x3ab0e0)); float(0.7, 1.7, K => ring(K, 0xffb0cc, 0xffffff))
  float(-0.8, 0.2, K => { for (let i = 0; i < 6; i++) K.put(new T.SphereGeometry(0.2, 4, 10, i * Math.PI / 3, Math.PI / 3), [0xf2503a, 0xffffff, 0x3a9ae0, 0xffffff, 0xf8c83a, 0xffffff][i], 0, 0.1, 0) })
  float(2.7, 1.5, K => { K.put(G.ball, 0xffd23a, 0, 0.08, 0, 0.2, 0.14, 0.26); K.put(G.ball, 0xffd23a, 0, 0.28, 0.14, 0.12); K.put(G.cone, 0xf08a2a, 0, 0.27, 0.28, 0.05, 0.1, 0.03, 0, Math.PI / 2); K.put(G.cone, 0xffd23a, 0, 0.16, -0.28, 0.08, 0.16, 0.05, 0, -1.1); for (const s of [-1, 1]) K.put(G.ball, 0x1a1512, s * 0.055, 0.32, 0.235, 0.018) })
  float(-1.7, 2.0, K => { for (let i = 0; i < 12; i++) K.put(new T.TorusGeometry(0.3, 0.11, 8, 4, Math.PI / 6), i % 2 ? 0xff8fb8 : 0xff9fc4, 0, 0.04, 0, 1, 1, 1, i * Math.PI / 6, Math.PI / 2); let p = [0, 0.1, 0.3]; for (let i = 1; i <= 9; i++) { const t = i / 9, q = [0, 0.1 + 0.62 * t, 0.34 + 0.13 * Math.sin(t * 5.2)]; K.beam(0xff8fb8, p, q, 0.05); p = q } K.put(G.ball, 0xff8fb8, 0, 0.74, 0.28, 0.075, 0.07, 0.09); K.put(G.cone, 0x2a2220, 0, 0.7, 0.42, 0.03, 0.12, 0.03, 0, 2.2); for (const s of [-1, 1]) K.put(G.ball, 0x1a1512, s * 0.06, 0.76, 0.31, 0.014) })
  const height = (x, z, t) => { const k = Math.min(1, Math.max(0, z / d + 0.5)), s = Math.sin(z * 1.7 + t * 2 + 0.25 * Math.sin(x * 0.9)); return 0.15 * (0.3 + 0.7 * Math.min(1, k / 0.35)) * (Math.max(0, s) ** 3 - 0.2) }
  function update(t) {
    for (const f of floats) { const x = f.x + 0.35 * Math.sin(t * 0.17 + f.ph), z = f.z + 0.3 * Math.sin(t * 0.13 + f.ph * 2), y = height(x, z, t); f.m.position.set(x, level + y, z); f.m.rotation.set((height(x, z + 0.2, t) - y) * -3.4, f.ph + 0.25 * Math.sin(t * 0.2 + f.ph), 0.05 * Math.sin(t * 1.6 + f.ph)) }
  }
  update(0)
  const inPool = (x, z) => Math.abs(x) < w / 2 && z > -d / 2 && z < d / 2
  return { group, update, bed: (x, z) => inPool(x, z) || (Math.abs(x) < POOL.ramp / 2 && z > -d / 2 - 1.5 && z <= -d / 2) ? bed(z) : null, level: (x, z) => inPool(x, z) ? level : null }
}

function stripedUmbrella(c) {
  const g = new T.ConeGeometry(1, 1, 12, 1, true).toNonIndexed()
  const p = g.attributes.position, colors = []
  const a = new T.Color(c), b = new T.Color(0xfff6ea)
  for (let i = 0; i < p.count; i++) { const f = Math.floor(i / 3) % 2 ? a : b; colors.push(f.r, f.g, f.b) }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

// ---------------------------------------------------------------------------
// 观星台
// ---------------------------------------------------------------------------
/** 一张豪华大躺椅：金色弯腿的框、丝绒软垫、靠背斜起来、两个大枕头、一条毯子，四根细柱撑着纱帐，帐顶一圈小灯。头朝 +z。 */
export function lounger(S, W, velvet, blanket) {
  const gold = GARDEN.gold, cream = 0xfff4e4
  // 底座：一块厚厚的软垫，金边
  S.put(G.box, shade(gold, 0.9), 0, 0.2, 0, 1.0, 0.12, 2.0)
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.9, 0.9]) S.put(G.cyl8, gold, sx, 0.1, sz, 0.04, 0.22, 0.04)
  S.put(G.box, velvet, 0, 0.33, -0.25, 0.94, 0.16, 1.45)
  // 靠背斜着起来，像一张贵妃榻
  S.put(G.box, velvet, 0, 0.62, 0.72, 0.94, 0.16, 0.8, 0, -0.85)
  S.put(G.box, shade(gold, 0.9), 0, 0.88, 0.98, 1.0, 0.06, 0.12, 0, -0.85)
  // 扶手卷边
  for (const sx of [-0.5, 0.5]) S.put(G.cyl, shade(velvet, 0.9), sx, 0.45, 0.1, 0.09, 1.5, 0.09, 0, Math.PI / 2)
  // 枕头和毯子
  S.put(G.ball, cream, -0.2, 0.62, 0.48, 0.22, 0.1, 0.16, 0, -0.85)
  S.put(G.ball, shade(cream, 0.95), 0.2, 0.62, 0.48, 0.22, 0.1, 0.16, 0, -0.85)
  S.put(G.box, blanket, 0, 0.43, -0.6, 0.96, 0.04, 0.7)
  S.put(G.box, shade(blanket, 0.8), 0, 0.36, -0.96, 0.98, 0.18, 0.04)
  // 纱帐：四根细金柱，顶上一圈弧顶，纱是半透明的奶白（这里用细条代替）
  for (const sx of [-0.55, 0.55]) for (const sz of [-1.0, 1.0]) S.put(G.cyl8, gold, sx, 1.1, sz, 0.025, 2.2, 0.025)
  // 帐顶只留一圈金框和两道垂下来的纱，从上面也能看到躺椅
  for (const sx of [-0.55, 0.55]) S.beam(gold, [sx, 2.2, -1.0], [sx, 2.2, 1.0], 0.02)
  for (const sz of [-1.0, 1.0]) S.beam(gold, [-0.55, 2.2, sz], [0.55, 2.2, sz], 0.02)
  S.beam(gold, [0, 2.45, -1.0], [0, 2.45, 1.0], 0.02)
  for (const sz of [-1.0, 1.0]) for (const sx of [-1, 1]) S.beam(gold, [sx * 0.55, 2.2, sz], [0, 2.45, sz], 0.02)
  for (const sx of [-0.6, 0.6]) for (const sz of [-0.95, 0.95]) S.put(G.box, shade(cream, 0.97), sx, 1.7, sz, 0.03, 1.0, 0.22, 0, 0, sx * 0.1)
  for (let i = 0; i < 12; i++) { const t = i / 11; W.put(G.ball, 0xfff0c0, -0.58 + (i % 2) * 1.16, 2.15, -1.0 + t * 2.0, 0.035) }
}

/** 黄铜大望远镜：三脚架，长长的镜筒斜指天空（朝 +z），一个小目镜，一张小凳子。 */
export function telescope(S) {
  const brass = HOUSE.brass, dark = 0x3a3a48
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; S.beam(COLOR.woodDark, [Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55], [0, 1.25, 0], 0.035) }
  S.put(G.ball, brass, 0, 1.3, 0, 0.1)
  const tilt = 0.95
  const dir = [0, Math.sin(tilt), Math.cos(tilt)]
  const p = (k) => [dir[0] * k, 1.3 + dir[1] * k, dir[2] * k]
  S.beam(brass, p(-0.7), p(1.3), 0.14)
  S.beam(shade(brass, 1.15), p(1.35), p(1.6), 0.15)
  S.beam(dark, p(1.58), p(1.62), 0.13)
  for (const k of [-0.3, 0.6]) S.beam(shade(brass, 0.8), p(k - 0.03), p(k + 0.03), 0.135)
  S.beam(brass, p(0.2), [0.18, 1.3 + dir[1] * 0.2 + 0.18, dir[2] * 0.2], 0.03)   // 小寻星镜
  S.beam(dark, p(-0.95), [0, 1.3 + dir[1] * -0.95 - 0.12, dir[2] * -0.95 - 0.05], 0.035)
  S.put(G.cyl, shade(COLOR.wood, 1.1), 0.1, 0.35, -1.0, 0.2, 0.06, 0.2)
  S.put(G.cyl8, COLOR.woodDark, 0.1, 0.17, -1.0, 0.04, 0.34, 0.04)
}

// 二十八宿：东方青龙、北方玄武、西方白虎、南方朱雀，各七宿。星的个数大致照古书，位置是画出来的，不是真星图。
export const MANSIONS = [
  ['角', 2], ['亢', 4], ['氐', 4], ['房', 4], ['心', 3], ['尾', 9], ['箕', 4],
  ['斗', 6], ['牛', 6], ['女', 4], ['虚', 2], ['危', 3], ['室', 2], ['壁', 2],
  ['奎', 16], ['娄', 3], ['胃', 3], ['昴', 7], ['毕', 8], ['觜', 3], ['参', 7],
  ['井', 8], ['鬼', 4], ['柳', 8], ['星', 7], ['张', 6], ['翼', 22], ['轸', 4],
]
export const SYMBOLS = [['东方青龙', 0x7fd0c0], ['北方玄武', 0x9a9ae8], ['西方白虎', 0xf4f4ff], ['南方朱雀', 0xff9a7a]]

/** 二十八宿观星环：地上一圈金线，二十八根小石柱，柱顶的小灯按四象着色（这里先用暖光），每七根之间一块大石刻着四象。 */
export function mansionRing(S, W, R) {
  S.put(new T.TorusGeometry(R, 0.04, 4, 96), GARDEN.gold, 0, 0.03, 0, 1, 1, 1, 0, Math.PI / 2)
  S.put(new T.TorusGeometry(R - 0.5, 0.025, 4, 96), shade(GARDEN.gold, 0.85), 0, 0.03, 0, 1, 1, 1, 0, Math.PI / 2)
  for (let i = 0; i < 28; i++) {
    const a = (i + 0.5) / 28 * Math.PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R
    const q = SYMBOLS[Math.floor(i / 7)][1]
    S.put(G.cyl8, shade(COLOR.marble, 0.95), x, 0.22, z, 0.1, 0.44, 0.1)
    S.put(G.cyl8, shade(q, 0.8), x, 0.46, z, 0.13, 0.04, 0.13)
    W.put(G.ball, q, x, 0.54, z, 0.06)
  }
}

/** 头顶的二十八宿星图（世界坐标）：二十八组星，一组几颗，用淡金线连起来，绕着观星台排成一圈；外面撒满小星星。夜里才亮。 */
export function mansionSky(cx, cy, cz, seed = 7) {
  // 第六轮：星宿搬到高高的天穹上。一个大半球罩在观星台上空，球心比台子高 8，半径 34；
  // 二十八宿绕着天穹排一圈，高低错开（仰角 18° 到 72°），每宿的星排在天穹的切面上，星距拉开；
  // 满天的小星星撒满整个穹顶。离台子远了，抬头看才开阔。
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const group = new T.Group()
  const starPos = [], starCol = [], starSize = [], linePos = [], lineCol = [], labelsAt = []
  const RD = 62, C = new T.Vector3(cx, cy + 15, cz)
  const onDome = (az, el) => new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
  MANSIONS.forEach(([name, n], i) => {
    const az = (i + 0.5) / 28 * Math.PI * 2
    const el = (15 + [0, 22, 42][i % 3] + 5 * Math.sin(i * 2.1)) * Math.PI / 180     // 第八轮：三层错开，互不叠在一起
    const color = new T.Color(SYMBOLS[Math.floor(i / 7)][1])
    const nrm = onDome(az, el)
    // 切面上的两个方向：沿着纬线、沿着经线
    const east = new T.Vector3(Math.cos(az), 0, -Math.sin(az))
    const north = new T.Vector3().crossVectors(nrm, east).normalize()
    const centre = C.clone().addScaledVector(nrm, RD)
    const count = Math.min(n, 9), pts = [], big = [2.2, 2, 1.55][i % 3]
    let x = -3.2, y = 0, dir = rnd() * 6.28
    for (let k = 0; k < count; k++) {
      dir += (rnd() - 0.5) * 1.4
      x += Math.cos(dir) * 2.5; y += Math.sin(dir) * 2.1; x = Math.max(-6.4, Math.min(6.4, x)); y = Math.max(-4.2, Math.min(4.2, y))
      pts.push([x, y])
    }
    // 摆正：图形的中间对着这一宿的位置，名字就贴在图形下面
    const mx = (Math.min(...pts.map(p => p[0])) + Math.max(...pts.map(p => p[0]))) / 2, my = (Math.min(...pts.map(p => p[1])) + Math.max(...pts.map(p => p[1]))) / 2, low = Math.min(...pts.map(p => p[1])) - my
    pts.forEach((p, k) => { pts[k] = centre.clone().addScaledVector(east, (p[0] - mx) * big).addScaledVector(north, (p[1] - my) * big) })
    pts.forEach((p, k) => { starPos.push(p.x, p.y, p.z); starCol.push(color.r, color.g, color.b); starSize.push(k === 0 ? 1.4 : 0.8 + rnd() * 0.5) })
    for (let k = 1; k < pts.length; k++) {
      // 连线是一条有宽度的光带（第八轮）：细线在大屏幕上只有一个像素，看不清
      const a = pts[k - 1], b = pts[k], w = new T.Vector3().subVectors(b, a).normalize().cross(nrm).multiplyScalar(0.2)
      for (const [p, s] of [[a, 1], [a, -1], [b, 1], [b, 1], [a, -1], [b, -1]]) { linePos.push(p.x + w.x * s, p.y + w.y * s, p.z + w.z * s); lineCol.push(color.r, color.g, color.b) }
    }
    labelsAt.push({ name: name + '宿', at: centre.clone().addScaledVector(north, low * big - 4) })
  })
  SYMBOLS.forEach(([name], i) => labelsAt.push({ name, big: true, at: C.clone().addScaledVector(onDome((i * 7 + 3.5) / 28 * Math.PI * 2, 1.25), RD * 0.98) }))
  const sg = new T.BufferGeometry()
  sg.setAttribute('position', new T.Float32BufferAttribute(starPos, 3))
  sg.setAttribute('color', new T.Float32BufferAttribute(starCol, 3))
  const starMat = new T.PointsMaterial({ size: 16, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: false, blending: T.AdditiveBlending, map: glowTexture() })
  const lg = new T.BufferGeometry()
  lg.setAttribute('position', new T.Float32BufferAttribute(linePos, 3))
  lg.setAttribute('color', new T.Float32BufferAttribute(lineCol, 3))
  const lineMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })
  starMat.fog = false
  // 满天的小星星：铺满整个天穹，越往天顶越密一点；一小部分亮一些
  const dust = [], bright = []
  for (let i = 0; i < 2600; i++) {
    const az = rnd() * 6.28, el = Math.asin(0.15 + 0.85 * Math.sqrt(rnd()))
    const p = C.clone().addScaledVector(onDome(az, el), RD * (0.96 + rnd() * 0.08))
    ;(rnd() < 0.12 ? bright : dust).push(p.x, p.y, p.z)
  }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bright, 3))
  const dustMat = new T.PointsMaterial({ size: 2.2, color: 0xfff6e0, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: false, blending: T.AdditiveBlending })
  const brightMat = new T.PointsMaterial({ size: 4.5, color: 0xe8f0ff, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: false, blending: T.AdditiveBlending, map: glowTexture() })
  const stars = new T.Points(sg, starMat), lines = new T.Mesh(lg, lineMat), dustPts = new T.Points(dg, dustMat), brightPts = new T.Points(bg, brightMat)
  for (const o of [stars, lines, dustPts, brightPts]) { o.frustumCulled = false; o.renderOrder = 5; group.add(o) }
  let layer = 'names', boost = 1, near = false
  function update(t, night) {
    const k = Math.max(0, (night - 0.35) / 0.65)
    starMat.opacity = layer === 'off' ? 0 : k
    lineMat.opacity = layer === 'off' ? 0 : 0.62 * k
    // 第十六轮：关掉星图时满天的小星星也收起来（俯看全岛时它们浮在地面上方，像萤火虫，不像天上）
    const on = layer === 'off' ? 0 : 1
    dustMat.opacity = on * Math.min(1, k * (0.34 + 0.15 * Math.sin(t * 1.3)) * boost)
    brightMat.opacity = on * Math.min(1, k * (0.42 + 0.16 * Math.sin(t * 2.3)) * boost)
    starMat.size = (near ? 170 : 15) * (1 + 0.1 * Math.sin(t * 2.1)) * (0.85 + 0.15 * boost)
    brightMat.size = 4.5 * boost
    group.visible = k > 0.01
  }
  update(0, 0)
  // boost：冬天的夜里星星更亮更多（1 到 1.5）
  return { group, update, labelsAt, setLayer: k => { layer = k }, setBoost: b => { boost = b }, setNear: v => { near = v } }
}

// ---------------------------------------------------------------------------
// 野果园：Punch 偷果子的现场
// ---------------------------------------------------------------------------
export function stolenFruit(S, draw) {
  // 靠在树上的小木梯
  for (const s of [-0.18, 0.18]) S.beam(COLOR.wood, [s, 0, 0.55], [s, 1.6, 0.05], 0.025)
  for (let k = 1; k < 6; k++) { const t = k / 6; S.put(G.cyl8, COLOR.wood, 0, t * 1.6, 0.55 - t * 0.5, 0.018, 0.36, 0.018, 0, 0, Math.PI / 2) }
  // 翻倒的篮子，果子滚了一地
  S.put(G.cyl, 0xc89a5a, 0.9, 0.18, 0.9, 0.24, 0.36, 0.24, 0.4, Math.PI / 2 - 0.2)
  for (let i = 0; i < 4; i++) S.put(G.cyl, shade(0xa87a3a, 0.9 + 0.1 * (i % 2)), 0.9, 0.18, 0.9, 0.245, 0.03, 0.245, 0.4, Math.PI / 2 - 0.2)
  const sour = [0xd8202a, 0x8a1e3e, 0xf28a1a, 0xc8c84a]
  for (let i = 0; i < 12; i++) {
    const a = 0.2 + draw() * 1.2, d = 0.2 + draw() * 0.8
    S.put(G.ball, sour[i % sour.length], 1.1 + Math.sin(a) * d, 0.05, 1.1 + Math.cos(a) * d, 0.05)
  }
  // 啃了一半的果子和果核，还有一张香蕉皮
  S.put(G.ball, 0xd8202a, 0.3, 0.06, 1.3, 0.07)
  S.put(G.ball, 0xfff0d0, 0.34, 0.07, 1.35, 0.045)
  for (const [x, z] of [[-0.3, 1.1], [-0.5, 1.4], [0.0, 1.6]]) S.put(G.ball, 0x8a5a3a, x, 0.02, z, 0.025, 0.02, 0.03)
  for (let i = 0; i < 3; i++) { const a = i * 2.1; S.put(G.box, F.banana, -0.7 + Math.sin(a) * 0.07, 0.02, 0.9 + Math.cos(a) * 0.07, 0.04, 0.01, 0.14, a) }
  // 一块歪歪的小木牌
  S.put(G.cyl8, COLOR.woodDark, -1.0, 0.35, 0.2, 0.025, 0.7, 0.025)
  S.put(G.box, shade(COLOR.wood, 1.2), -1.0, 0.68, 0.2, 0.5, 0.26, 0.03, 0.3, 0, 0.12)
}

// ---------------------------------------------------------------------------
// 抱抱雪坡：猴子雪人。日本猕猴的样子：灰白的毛，粉红的脸，两只小圆耳朵，短短的尾巴。
// ---------------------------------------------------------------------------
const SNOW = 0xfafcff, FACE = 0xf2a6a0, SCARF = [0xe86a6a, 0x6a9ae0, 0xf2c84a, 0x8ac87a, 0xc88ae0]

const MUFF = [0xf28aa8, 0x8ac0f0, 0xf2c84a, 0xb08ae0]
function snowMonkey(S, o = {}) {
  const s = o.s ?? 1, x = o.x ?? 0, z = o.z ?? 0, ry = o.ry ?? 0, lean = o.lean ?? 0
  const cx = Math.cos(ry), cz = -Math.sin(ry), fx = Math.sin(ry), fz = Math.cos(ry)
  // 本地 (u 横, y, w 朝前) 转到部件坐标
  const P = (u, y, w) => [x + cx * u + fx * w + fx * lean * y * 0.3, y, z + cz * u + fz * w + fz * lean * y * 0.3]
  const put = (g, c, u, y, w, a, b = a, d = a, rx = 0, rz = 0) => S.put(g, c, ...P(u * s, y * s, w * s), a * s, b * s, d * s, ry, rx, rz)
  // 屁股、身子（蹲着的猴子是梨形）、头
  put(G.ball, SNOW, 0, 0.32, 0, 0.36, 0.32, 0.34)
  put(G.ball, SNOW, 0, 0.68, 0.02, 0.27, 0.3, 0.25)
  put(G.ball, shade(SNOW, 0.97), 0, 1.05, 0.04, 0.22)
  // 粉红的脸：一个扁扁的心形
  put(G.ball, FACE, -0.05, 1.04, 0.2, 0.09, 0.11, 0.05)
  put(G.ball, FACE, 0.05, 1.04, 0.2, 0.09, 0.11, 0.05)
  put(G.ball, FACE, 0, 0.98, 0.21, 0.08, 0.07, 0.05)
  for (const u of [-0.045, 0.045]) put(G.ball, 0x2a1e1a, u, 1.07, 0.245, 0.022)
  for (const u of [-0.015, 0.015]) put(G.ball, 0x8a4a4a, u, 1.0, 0.255, 0.01)
  put(G.box, 0x8a4a4a, 0, 0.965, 0.25, 0.04, 0.008, 0.01)
  // 圆圆的耳朵（第五轮加大）；一半的雪猴戴着毛茸茸的耳罩，一道弯弯的发箍压在头顶
  const muff = (o.k ?? 0) % 2 === 1
  for (const u of [-1, 1]) {
    put(G.ball, SNOW, u * 0.215, 1.08, 0.02, 0.085, 0.09, 0.06)
    if (muff) put(G.ball, MUFF[(o.k ?? 0) % MUFF.length], u * 0.235, 1.08, 0.02, 0.085, 0.09, 0.075)
    else put(G.ball, FACE, u * 0.225, 1.08, 0.05, 0.05, 0.055, 0.025)
  }
  if (muff) for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; put(G.ball, 0xf6f2ea, Math.cos(a) * 0.235, 1.08 + Math.sin(a) * 0.2, 0.01, 0.028) }
  // 头顶一撮毛（细树枝）
  for (const u of [-0.03, 0, 0.03]) S.beam(COLOR.woodDark, P(u * s, 1.24 * s, 0.03 * s), P(u * 2 * s, 1.34 * s, 0.0), 0.008 * s)
  // 尾巴：一串圆滚滚的雪球，从屁股后面绕到身边，末端翘起来
  for (let i = 0; i < 6; i++) { const t = i / 5, a = -Math.PI / 2 + t * 1.8; put(G.ball, shade(SNOW, 0.98), Math.cos(a) * 0.42, 0.12 + t * 0.12 + (i === 5 ? 0.05 : 0), Math.sin(a) * 0.42, 0.085 - t * 0.02) }
  // 围巾
  const sc = SCARF[(o.k ?? 0) % SCARF.length]
  put(G.cyl, sc, 0, 0.88, 0.02, 0.2, 0.06, 0.19)
  put(G.box, sc, 0.08, 0.76, 0.2, 0.06, 0.18, 0.03, 0.1)
  // 手：雪做的胳膊，按姿势放
  const arms = o.arms ?? 'down'
  for (const side of [-1, 1]) {
    let end
    if (arms === 'hug') end = [side * 0.05, 0.8, 0.42]
    else if (arms === 'wave' && side > 0) end = [0.42, 1.25, 0.05]
    else if (arms === 'hold') end = [side * 0.08, 0.6, 0.32]
    else end = [side * 0.3, 0.45, 0.15]
    const a = P(side * 0.2 * s, 0.78 * s, 0.05 * s), b = P(end[0] * s, end[1] * s, end[2] * s)
    S.beam(SNOW, a, b, 0.065 * s)
    S.put(G.ball, SNOW, ...b, 0.07 * s)
  }
  // 脚
  for (const u of [-0.15, 0.15]) put(G.ball, SNOW, u, 0.06, 0.24, 0.1, 0.07, 0.13)
}

/** 几组猴子雪人，返回它们在场地里的位置（本地坐标）以便避开路。 */
/**
 * 偷吃躲藏点（第五轮）：一圈密密的灌木围出一个小窝，前面留一个开口（朝 +z）；
 * 窝里铺着落叶，一小堆偷来的酸果子（山楂、青梅、刺梨），一个啃了一半的果核。
 * k 换一下灌木的样子：0 是山楂丛（挂着红果），1 是青梅树下的矮灌木，2 是一片高高的酸浆草。
 */
export function hideout(S, draw, k = 0) {
  const leaf = [0x3f7a3a, 0x4f8a40, 0x5a9a48][k]
  S.put(G.cyl, 0x9a7a4a, 0, 0.02, 0, 0.62, 0.03, 0.62)
  for (let i = 0; i < 14; i++) { const a = draw() * 6.28, d = draw() * 0.5; S.put(G.box, [0xc89a4a, 0xb8703a, 0xd8b060][i % 3], Math.cos(a) * d, 0.04, Math.sin(a) * d, 0.08, 0.01, 0.05, draw() * 6) }
  const n = 11
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 0.32 + i / (n - 1) * Math.PI * 1.36 + Math.PI / 2   // 开口朝 +z
    const r = 0.72 + draw() * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r
    if (k === 2) {
      for (let j = 0; j < 5; j++) S.put(G.cone, shade(leaf, 0.85 + 0.3 * draw()), x + (draw() - 0.5) * 0.25, 0.4, z + (draw() - 0.5) * 0.25, 0.06, 0.8 + draw() * 0.3, 0.06, draw(), (draw() - 0.5) * 0.3)
      for (let j = 0; j < 2; j++) S.put(G.cone, 0xf2622a, x + (draw() - 0.5) * 0.3, 0.45 + draw() * 0.3, z + (draw() - 0.5) * 0.3, 0.06, 0.11, 0.06, 0, Math.PI)
    } else {
      S.put(G.ball, shade(leaf, 0.85 + 0.25 * draw()), x, 0.32 + draw() * 0.1, z, 0.34, 0.36 + draw() * 0.1, 0.32)
      S.put(G.ball, shade(leaf, 1.1), x, 0.6, z, 0.22)
      for (let j = 0; j < 3; j++) S.put(G.ball, k === 0 ? 0xd8202a : 0xa8c860, x + (draw() - 0.5) * 0.5, 0.35 + draw() * 0.35, z + (draw() - 0.5) * 0.5, 0.045)
    }
  }
  // 偷来的果子堆
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, d = i ? 0.1 + 0.03 * i : 0
    S.put(G.ball, [0xd8202a, 0xa8c860, 0xc8c84a][i % 3], -0.2 + Math.cos(a) * d * 0.6, 0.08 + (i < 3 ? 0.06 : 0), -0.25 + Math.sin(a) * d * 0.6, 0.06)
  }
  S.put(G.ball, 0xe8d8a8, 0.25, 0.06, -0.1, 0.04, 0.05, 0.04)
}

export function snowMonkeys(S) {
  // 抱在一起的一对：脸朝前，身子歪向对方，手臂环着
  snowMonkey(S, { x: -0.3, z: 0, ry: 0.5, s: 1.1, arms: 'hug', k: 0, lean: 0.2 })
  snowMonkey(S, { x: 0.3, z: 0, ry: -0.5, s: 1.0, arms: 'hug', k: 1, lean: 0.2 })
}
export function snowMum(S) {
  // 背着小猴的妈妈
  snowMonkey(S, { s: 1.15, k: 2 })
  snowMonkey(S, { z: -0.35, s: 0.5, k: 3, arms: 'hug' })
}
export function snowPunch(S) {
  // 抱着奥兰的小 Punch：小小的雪猴，怀里一只橙色的毛绒猩猩
  snowMonkey(S, { s: 0.75, k: 4, arms: 'hold' })
  const o = 0xe07a30
  S.put(G.ball, o, 0, 0.5, 0.26, 0.13, 0.15, 0.1)
  S.put(G.ball, o, 0, 0.7, 0.27, 0.1)
  S.put(G.ball, 0xf2c8a0, 0, 0.68, 0.36, 0.06, 0.05, 0.03)
  for (const u of [-1, 1]) S.beam(o, [u * 0.1, 0.55, 0.28], [u * 0.2, 0.4, 0.33], 0.035)
}
export function snowWaver(S, k = 0) { snowMonkey(S, { s: 1.0, k, arms: 'wave' }) }
export function snowSitter(S, k = 0) {
  snowMonkey(S, { s: 0.95, k, arms: 'hold' })
  fruit(S, 'banana', 0, 0.55, 0.3, 1.6)
}
