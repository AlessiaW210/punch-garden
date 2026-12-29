// 八块地方，各有各的样子，像一个小小的人间社会：
//   猴子村·朝阳：木梁灰泥、坡屋顶的山村。村公所（带钟楼）、学堂（屋顶挂铃）、面包坊（圆砖炉）、小诊所、图书屋（圆塔）、邮局，还有大大小小的住家。
//   猴子村·晚霞：巴比伦式的土坯平顶房，屋顶是小露台和蓝圆顶，拱门蓝窗。茶馆、木匠坊、音乐屋、裁缝铺，和一排高低不同的住家。
//   美食天地：长长的餐亭和长桌、水果大铺、一圈小吃车、顶着大橙子的果汁亭。
//   秋千乐园：会转的旋转木马、挂着秋千的大树、跷跷板、攀爬网，还有带滑梯的游戏屋。
//   戏水乐园：蓝顶的圆亭、喷泉大池、螺旋水滑梯、小鸭子戏水池。
//   观星台：会转圆顶的白石塔，木平台上一架望远镜和两张躺椅（给 Punch 和奥兰），还有一座会转的星球仪。
//   野果园：红果仓、风车、果酱作坊，场地四角种满果树。
//   抱抱雪坡：雪地、圆木小屋、冰屋、三个雪人、冒热气的温泉，长凳上搭着毯子。
// 第四轮（2026-12-18）：猴子村换成莫兰迪色、屋顶更陡、窗边加百叶；美食天地换成彩虹果市、水果塔和灶屋；
// 戏水乐园换成超大滑梯塔和造浪池；观星台换成两张豪华躺椅、大望远镜、二十八宿观星环和星图；
// 野果园种满酸果子树，有猴子，还有 Punch 偷果子的现场；抱抱雪坡的雪人改成猴子。新部件在 wonders.js。
// 每块场地的地面颜色也不一样。房子摆在四个角上，中间横穿的路和歇脚的地方空着。
// 这个文件是自己新写的。
import * as T from 'three'
import { loadModel } from '../../core/models.js'
import { rng, glowTexture } from '../../kit/tools.js'
import {
  Kit, G, shade, stripedCone, cottage, roundHut, leafHut, gableRoof, windowAt, doorAt,
  foodHall, swingHouse, swingFrame, bathHouse, pool, starTower, starDeck, fruitBarn, windmillTower, snowLodge, placeFrame, STYLE,
} from '../architecture/houses.js'
import { HOUSE, COLOR, PLACE_STYLE as PS, GARDEN, MORANDI } from '../../config/palette.js'
import { rainbowMarket, fruitTower, openStall, fruitGrid, slideTower as bigSlides, wavePool, poolClock, poolBedMaterial, poolWaterMaterial, lounger, telescope, mansionRing, mansionSky, MANSIONS, SYMBOLS,
  stolenFruit, hideout, snowMonkeys, snowMum, snowPunch, snowWaver, snowSitter } from './wonders.js'
import { PLACES } from '../../config/layout.js'
import { islandY } from '../terrain/island.js'

const pick = (list, d) => list[Math.floor(d() * list.length) % list.length]

// ---------------------------------------------------------------------------
// 朝阳村的房子：木梁灰泥、坡屋顶
// ---------------------------------------------------------------------------

/** 两层的住家：楼上一圈小阳台。 */
function twoStorey(S, W, draw, o = {}) {
  const w = o.w ?? 1.7, d = o.d ?? 1.4, h1 = 1.0, h2 = 0.85
  const wall = o.wall ?? pick(HOUSE.walls, draw), roof = o.roof ?? pick(HOUSE.roofs, draw)
  S.put(G.box, HOUSE.base, 0, 0.09, 0, w + 0.08, 0.18, d + 0.08)
  S.put(G.box, wall, 0, (h1 + h2) / 2 + 0.05, 0, w, h1 + h2 - 0.1, d)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(G.box, HOUSE.timber, sx * w / 2, (h1 + h2) / 2, sz * d / 2, 0.08, h1 + h2, 0.08)
  S.put(G.box, HOUSE.timber, 0, h1, d / 2 + 0.02, w + 0.04, 0.08, 0.04)
  doorAt(S, W, -w * 0.2, d / 2 + 0.01, 0.42, 0.72, o.door ?? pick(HOUSE.door, draw))
  windowAt(S, W, w * 0.25, 0.6, d / 2 + 0.02, 0.36, 0.32, 0, draw)
  for (const x of [-0.3, 0.3]) windowAt(S, W, x * w, h1 + 0.4, d / 2 + 0.02, 0.32, 0.3, 0, draw)
  for (const sx of [-1, 1]) for (const y of [0.6, h1 + 0.4]) windowAt(S, W, sx * (w / 2 + 0.02), y, 0, 0.28, 0.28, sx * Math.PI / 2, draw)
  // 阳台
  S.put(G.box, shade(COLOR.wood, 1.1), 0, h1 + 0.06, d / 2 + 0.25, w * 0.7, 0.05, 0.45)
  for (let i = 0; i <= 8; i++) S.put(G.cyl8, HOUSE.timber, (i / 8 - 0.5) * w * 0.7, h1 + 0.2, d / 2 + 0.46, 0.012, 0.28, 0.012)
  S.put(G.box, HOUSE.timber, 0, h1 + 0.34, d / 2 + 0.46, w * 0.7, 0.03, 0.03)
  const top = gableRoof(S, w, d, h1 + h2, o.pitch ?? STYLE.pitch, roof, draw)
  S.put(G.box, HOUSE.base, w * 0.3, top - 0.05, -d * 0.2, 0.2, 0.6, 0.2)
}

/** 村公所：宽宽的两层楼，正中一座钟楼，钟楼顶上一面小旗。 */
function townHall(S, W, draw) {
  twoStorey(S, W, draw, { w: 2.6, d: 1.6, wall: HOUSE.walls[0], roof: HOUSE.roofs[0], door: HOUSE.door[0] })
  const y0 = 2.3
  S.put(G.box, HOUSE.walls[0], 0, y0 + 0.5, 0.1, 0.7, 1.2, 0.7)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(G.box, HOUSE.timber, sx * 0.35, y0 + 0.5, 0.1 + sz * 0.35, 0.06, 1.2, 0.06)
  S.put(G.cyl, PS.clock, 0, y0 + 0.75, 0.46, 0.22, 0.03, 0.22, 0, Math.PI / 2)
  S.put(G.box, HOUSE.timber, 0, y0 + 0.8, 0.48, 0.02, 0.14, 0.01)
  S.put(G.box, HOUSE.timber, 0.04, y0 + 0.75, 0.48, 0.1, 0.02, 0.01)
  S.put(G.cone, HOUSE.roofs[0], 0, y0 + 1.4, 0.1, 0.62, 0.6, 0.62, Math.PI / 4)
  S.put(G.cyl8, HOUSE.timber, 0, y0 + 1.95, 0.1, 0.012, 0.5, 0.012)
  S.put(G.box, HOUSE.awning[0], 0.12, y0 + 2.1, 0.1, 0.22, 0.13, 0.01)
  // 门口两边的台阶和花坛
  for (const sx of [-1, 1]) S.put(G.box, shade(GARDEN.hedge, 1.1), sx * 0.9, 0.15, 1.0, 0.5, 0.3, 0.3)
}

/** 学堂：长长的一排教室，屋脊上挂一口铃，门前一块小黑板。 */
function school(S, W, draw) {
  cottage(S, W, draw, { w: 2.8, d: 1.4, h: 1.05, wall: HOUSE.walls[3], roof: HOUSE.roofs[1], chimney: false, doorX: -0.9 })
  for (const x of [0.15, 0.9]) windowAt(S, W, x, 0.6, 0.72, 0.4, 0.34, 0, draw)
  // 铃架
  const y = 1.75
  for (const sx of [-1, 1]) S.put(G.box, HOUSE.timber, sx * 0.14, y + 0.2, 0, 0.05, 0.45, 0.05)
  S.put(G.box, HOUSE.roofs[1], 0, y + 0.45, 0, 0.42, 0.05, 0.25)
  S.put(G.cone, PS.bell, 0, y + 0.25, 0, 0.09, 0.16, 0.09)
  // 小黑板
  S.put(G.box, COLOR.woodDark, 1.3, 0.35, 1.0, 0.04, 0.7, 0.04)
  S.put(G.box, COLOR.woodDark, 1.7, 0.35, 1.0, 0.04, 0.7, 0.04)
  S.put(G.box, 0x2f4a3a, 1.5, 0.55, 1.0, 0.5, 0.35, 0.03)
}

/** 面包坊：小屋旁边一座圆砖炉，炉顶冒烟的烟囱，门口挂一块面包招牌。 */
function bakery(S, W, draw) {
  cottage(S, W, draw, { w: 1.6, d: 1.3, wall: HOUSE.walls[1], roof: HOUSE.roofs[4], chimney: false })
  S.put(G.dome, HOUSE.barn, 1.15, 0.05, 0, 0.55, 0.55, 0.55)
  S.put(G.box, HOUSE.base, 1.15, 0.65, -0.1, 0.16, 0.5, 0.16)
  W.put(G.box, GARDEN.glow, 1.15, 0.2, 0.52, 0.22, 0.2, 0.03)
  S.put(G.box, HOUSE.trim, 0.75, 1.0, 0.75, 0.36, 0.22, 0.03)
  S.put(G.ball, 0xd89a4a, 0.75, 1.0, 0.77, 0.13, 0.06, 0.02)
  for (let i = 0; i < 3; i++) S.put(G.ball, 0xd89a4a, -0.4 + i * 0.2, 0.3, 0.8, 0.08, 0.05, 0.05)
}

/** 小诊所：白墙绿顶，门上一块白牌子画着绿十字。 */
function clinic(S, W, draw) {
  cottage(S, W, draw, { w: 1.7, d: 1.3, wall: 0xfafaf2, roof: 0x5a9a6a, chimney: false, door: 0x5a9a6a })
  S.put(G.box, 0xffffff, 0, 1.25, 0.72, 0.36, 0.36, 0.03)
  S.put(G.box, PS.cross, 0, 1.25, 0.74, 0.26, 0.08, 0.02)
  S.put(G.box, PS.cross, 0, 1.25, 0.74, 0.08, 0.26, 0.02)
  S.put(G.box, COLOR.wood, 0.95, 0.25, 0.9, 0.7, 0.05, 0.25)
}

/** 图书屋：两层的圆塔，尖顶，门口一摞摞彩色的书。 */
function library(S, W, draw) {
  roundHut(S, W, draw, { r: 0.85, h: 1.8, wall: HOUSE.walls[5], roof: HOUSE.roofs[3] })
  for (const a of [0.5, -0.5, 2.2]) windowAt(S, W, Math.sin(a) * 0.86, 1.4, Math.cos(a) * 0.86, 0.24, 0.3, a, () => 1)
  for (let i = 0; i < 9; i++) {
    const x = 0.55 + (i % 3) * 0.08, y = 0.05 + Math.floor(i / 3) * 0.07
    S.put(G.box, PS.books[i % 4], x, y, 1.0, 0.22, 0.06, 0.16, (draw() - 0.5) * 0.3)
  }
}

/** 邮局：小屋门口一个红邮筒，屋顶上一个鸽子笼。 */
function postOffice(S, W, draw) {
  cottage(S, W, draw, { w: 1.4, d: 1.2, wall: HOUSE.walls[0], roof: HOUSE.roofs[3], chimney: false })
  S.put(G.cyl8, COLOR.woodDark, 0.85, 0.3, 0.8, 0.03, 0.6, 0.03)
  S.put(G.box, PS.mail, 0.85, 0.7, 0.8, 0.26, 0.3, 0.2)
  S.put(G.cyl, PS.mail, 0.85, 0.85, 0.8, 0.13, 0.2, 0.1, Math.PI / 2, 0, Math.PI / 2)
  S.put(G.box, HOUSE.trim, -0.3, 1.75, 0, 0.3, 0.25, 0.25)
  S.put(G.cone, HOUSE.roofs[0], -0.3, 2.0, 0, 0.25, 0.2, 0.25, Math.PI / 4)
  for (const x of [-0.42, -0.18]) S.put(G.ball, 0xf6f6f6, x, 1.92, 0.2, 0.05, 0.05, 0.08)
}

// ---------------------------------------------------------------------------
// 晚霞村的房子：巴比伦式的土坯平顶房
// ---------------------------------------------------------------------------

function archDoor(S, W, x, z, w, h, color, ry = 0) {
  doorAt(S, W, x, z, w, h, color, ry)
}

function archWindow(S, W, x, y, z, w, h, ry, shutter) {
  const fx = Math.sin(ry), fz = Math.cos(ry)
  W.put(G.box, HOUSE.glass, x + fx * 0.01, y, z + fz * 0.01, w, h, 0.03, ry)
  W.put(G.cyl, HOUSE.glass, x + fx * 0.01, y + h / 2, z + fz * 0.01, w / 2, 0.03, w / 2, ry, Math.PI / 2)
  for (const s of [-1, 1]) S.put(G.box, shutter, x + fx * 0.03 + fz * s * (w / 2 + 0.07), y, z + fz * 0.03 - fx * s * (w / 2 + 0.07), 0.12, h + 0.05, 0.02, ry)
}

/** 土坯房：平顶加女儿墙，屋顶露台上摆花盆；可以两层（第二层小一点往后退），可以顶一个圆顶，有外楼梯上屋顶。 */
function adobe(S, W, draw, o = {}) {
  const w = o.w ?? 1.5, d = o.d ?? 1.3, h = o.h ?? 1.05
  const wall = o.wall ?? pick(PS.adobe, draw), shutter = pick(PS.shutter, draw)
  S.put(G.box, wall, 0, h / 2, 0, w, h, d)
  S.put(G.box, PS.adobeTrim, 0, h + 0.06, 0, w + 0.06, 0.12, d + 0.06)
  S.put(G.box, shade(wall, 1.03), 0, h + 0.13, 0, w - 0.1, 0.04, d - 0.1)
  // 女儿墙上一排小雉堞
  for (let i = 0; i < 6; i++) S.put(G.box, wall, (i / 5 - 0.5) * (w - 0.1), h + 0.2, d / 2, 0.1, 0.14, 0.06)
  archDoor(S, W, o.doorX ?? 0, d / 2 + 0.01, 0.42, 0.72, shutter)
  for (const sx of [-1, 1]) archWindow(S, W, sx * (w / 2 + 0.01), h * 0.55, 0, 0.22, 0.28, sx * Math.PI / 2, shutter)
  if (w > 1.3) archWindow(S, W, w * 0.3, h * 0.55, d / 2 + 0.01, 0.22, 0.28, 0, shutter)
  // 木梁头伸出墙外，是土坯房的样子
  for (let i = 0; i < 4; i++) S.put(G.cyl8, COLOR.woodDark, (i / 3 - 0.5) * (w - 0.3), h - 0.12, d / 2 + 0.06, 0.03, 0.14, 0.03, 0, Math.PI / 2)
  let top = h + 0.15
  if (o.upper) {
    const w2 = w * 0.6, d2 = d * 0.6, h2 = 0.8
    S.put(G.box, shade(wall, 0.97), -w * 0.15, top + h2 / 2, -d * 0.15, w2, h2, d2)
    S.put(G.box, PS.adobeTrim, -w * 0.15, top + h2 + 0.05, -d * 0.15, w2 + 0.05, 0.1, d2 + 0.05)
    archWindow(S, W, -w * 0.15, top + h2 * 0.5, -d * 0.15 + d2 / 2 + 0.01, 0.2, 0.26, 0, shutter)
    // 外楼梯
    for (let k = 0; k < 6; k++) S.put(G.box, shade(wall, 0.9), w / 2 + 0.18, (k + 0.5) * top / 6, -d / 2 + 0.15 + k * 0.17, 0.3, top / 6, 0.17)
    top += h2 + 0.1
  }
  if (o.dome) {
    S.put(G.cyl, shade(wall, 0.95), o.upper ? -w * 0.15 : 0, top + 0.08, o.upper ? -d * 0.15 : 0, 0.42, 0.16, 0.42)
    S.put(G.dome, o.domeColor ?? pick(PS.dome, draw), o.upper ? -w * 0.15 : 0, top + 0.16, o.upper ? -d * 0.15 : 0, 0.42, 0.45, 0.42)
    S.put(G.ball, GARDEN.gold, o.upper ? -w * 0.15 : 0, top + 0.64, o.upper ? -d * 0.15 : 0, 0.05)
  }
  // 屋顶露台上的花盆和一棵小树
  for (let i = 0; i < 3; i++) {
    const x = w * 0.3 - i * 0.25, z = d * 0.3
    S.put(G.cyl8, GARDEN.terracotta, x, h + 0.25, z, 0.07, 0.12, 0.07)
    S.put(G.ball, shade(GARDEN.emerald, 1.2), x, h + 0.38, z, 0.1)
    if (draw() < 0.5) S.put(G.ball, pick(GARDEN.beds, draw), x, h + 0.45, z, 0.04)
  }
}

function teahouse(S, W, draw) {
  adobe(S, W, draw, { w: 2.2, d: 1.5, dome: true, domeColor: PS.dome[0], wall: PS.adobe[1] })
  // 门前低矮的茶桌、坐垫和一串灯笼
  for (const x of [-0.6, 0.6]) {
    S.put(G.cyl, COLOR.wood, x, 0.18, 1.35, 0.3, 0.04, 0.3)
    S.put(G.cyl8, COLOR.woodDark, x, 0.08, 1.35, 0.04, 0.16, 0.04)
    for (const a of [0, 2.1, 4.2]) S.put(G.cyl, pick(PS.cushion, draw), x + Math.sin(a) * 0.45, 0.05, 1.35 + Math.cos(a) * 0.45, 0.14, 0.08, 0.14)
    S.put(G.cyl8, PS.clock, x, 0.23, 1.35, 0.04, 0.06, 0.04)
  }
  for (let i = 0; i < 6; i++) W.put(G.ball, GARDEN.glow, (i / 5 - 0.5) * 2.0, 1.05, 0.85, 0.05, 0.07, 0.05)
}

function carpenter(S, W, draw) {
  adobe(S, W, draw, { w: 1.4, d: 1.2, wall: PS.adobe[2] })
  // 旁边一个敞开的棚子：木堆和工作台
  for (const sx of [0, 1]) for (const sz of [-1, 1]) S.put(G.cyl8, COLOR.woodDark, 1.0 + sx * 1.0, 0.45, sz * 0.5, 0.04, 0.9, 0.04)
  S.put(G.box, GARDEN.terracotta, 1.5, 0.95, 0, 1.2, 0.05, 1.2, 0, 0, 0.12)
  S.put(G.box, COLOR.wood, 1.5, 0.35, 0.2, 0.7, 0.06, 0.35)
  for (let i = 0; i < 6; i++) S.put(G.cyl8, shade(COLOR.wood, 0.9 + 0.2 * draw()), 1.5, 0.06 + (i % 3) * 0.1, -0.35 + Math.floor(i / 3) * 0.1, 0.05, 0.8, 0.05, 0, 0, Math.PI / 2)
}

function musicHouse(S, W, draw) {
  roundHut(S, W, draw, { r: 0.75, h: 1.0, wall: PS.adobe[3], roof: PS.dome[2] })
  // 门口一面大鼓和一把竖琴样子的木架
  S.put(G.cyl, HOUSE.barn, 0.8, 0.22, 0.75, 0.2, 0.3, 0.2)
  S.put(G.cyl, PS.clock, 0.8, 0.38, 0.75, 0.2, 0.02, 0.2)
  S.beam(COLOR.woodDark, [-0.8, 0, 0.8], [-0.8, 0.7, 0.8], 0.03)
  S.beam(COLOR.woodDark, [-0.8, 0.7, 0.8], [-0.5, 0.2, 0.8], 0.03)
  for (let i = 1; i < 5; i++) S.beam(GARDEN.gold, [-0.8, 0.1 + i * 0.12, 0.8], [-0.8 + i * 0.06, 0.1 + i * 0.12, 0.8], 0.005)
}

function tailor(S, W, draw) {
  adobe(S, W, draw, { w: 1.6, d: 1.3, upper: true, wall: PS.adobe[4] })
  // 一根晾衣绳挂着几块彩色的布
  S.beam(COLOR.woodDark, [-1.3, 0, 0.9], [-1.3, 1.1, 0.9], 0.03)
  S.beam(COLOR.woodDark, [1.3, 0, 0.9], [1.3, 1.1, 0.9], 0.03)
  S.beam(HOUSE.rope, [-1.3, 1.05, 0.9], [1.3, 1.05, 0.9], 0.008)
  for (let i = 0; i < 5; i++) S.put(G.box, PS.fabric[i], -1.0 + i * 0.5, 0.82, 0.9, 0.36, 0.42, 0.01)
}

// ---------------------------------------------------------------------------
// 美食天地
// ---------------------------------------------------------------------------

function diningPavilion(S, W, draw) {
  // 四角立柱、布棚顶，下面一张长桌和两条长凳，棚边挂一串小灯
  const w = 3.2, d = 1.8, h = 1.5
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(G.cyl8, GARDEN.column, sx * w / 2, h / 2, sz * d / 2, 0.06, h, 0.06)
  for (let i = 0; i < 10; i++) S.put(G.box, HOUSE.awning2[i % 2], ((i + 0.5) / 10 - 0.5) * (w + 0.3), h + 0.12, 0, (w + 0.3) / 10, 0.04, d + 0.3, 0, 0, (i % 2 ? 1 : -1) * 0.06)
  S.put(G.box, COLOR.wood, 0, 0.45, 0, w - 0.6, 0.06, 0.6)
  for (const sx of [-1, 1]) S.put(G.box, COLOR.woodDark, sx * (w / 2 - 0.5), 0.22, 0, 0.08, 0.44, 0.4)
  for (const sz of [-1, 1]) S.put(G.box, COLOR.wood, 0, 0.25, sz * 0.55, w - 0.8, 0.05, 0.2)
  for (let i = 0; i < 12; i++) {
    const x = (i / 11 - 0.5) * (w - 0.9), z = (i % 2 ? 0.15 : -0.15)
    S.put(G.cyl, 0xffffff, x, 0.49, z, 0.09, 0.02, 0.09)
    S.put(G.ball, pick(HOUSE.fruit, draw), x, 0.53, z, 0.045)
  }
  for (let i = 0; i < 14; i++) W.put(G.ball, GARDEN.glow, ((i + 0.5) / 14 - 0.5) * w, h - 0.05 - 0.08 * Math.sin(Math.PI * (i + 0.5) / 14), d / 2 + 0.05, 0.04)
}

function snackCart(S, W, draw, k) {
  // 一辆小推车：两个大轮子、车斗、条纹小棚，上面摆着这家卖的东西
  const c = k % 2 ? HOUSE.awning2 : HOUSE.awning
  S.put(G.box, shade(COLOR.wood, 1.1), 0, 0.45, 0, 0.9, 0.35, 0.5)
  for (const sx of [-1, 1]) S.put(G.cyl, COLOR.woodDark, sx * 0.3, 0.2, 0.27, 0.2, 0.04, 0.2, 0, Math.PI / 2)
  for (const sx of [-1, 1]) S.put(G.cyl8, COLOR.woodDark, sx * 0.42, 0.95, 0, 0.02, 0.7, 0.02)
  for (let i = 0; i < 6; i++) S.put(G.box, c[i % 2], ((i + 0.5) / 6 - 0.5) * 1.0, 1.32, 0, 1.0 / 6, 0.04, 0.7, 0, 0.15)
  const goods = [[COLOR.ripe, 'banana'], [0xe5533c, 'apple'], [0xf2a83a, 'juice'], [0xf6e2b0, 'cake'], [0x9a6a3a, 'nut'], [0xe8b0d0, 'ice']]
  const [col, kind] = goods[k % goods.length]
  for (let i = 0; i < 8; i++) {
    const x = (i % 4 - 1.5) * 0.18, z = (Math.floor(i / 4) - 0.5) * 0.18
    if (kind === 'banana') S.put(G.cyl8, col, x, 0.7, z, 0.03, 0.2, 0.03, 0, 0, 1.2)
    else if (kind === 'juice') { S.put(G.cyl, 0xffffff, x, 0.7, z, 0.05, 0.14, 0.05); S.put(G.cyl, col, x, 0.73, z, 0.045, 0.1, 0.045) }
    else if (kind === 'ice') { S.put(G.cone, 0xd8a868, x, 0.7, z, 0.04, 0.14, 0.04, 0, Math.PI); S.put(G.ball, col, x, 0.8, z, 0.05) }
    else S.put(G.ball, col, x, 0.7, z, kind === 'cake' ? 0.08 : 0.06, kind === 'cake' ? 0.05 : 0.06, kind === 'cake' ? 0.08 : 0.06)
  }
}

function juiceKiosk(S, W, draw) {
  roundHut(S, W, draw, { r: 0.7, h: 1.0, wall: HOUSE.walls[3], roof: HOUSE.roofs[0] })
  // 屋顶上顶着一个大橙子，插一根吸管
  S.put(G.ball, 0xf2902a, 0, 2.35, 0, 0.42)
  S.put(G.ball, 0x5f9a3a, 0.1, 2.78, 0, 0.1, 0.04, 0.06)
  S.beam(0xffffff, [0.15, 2.6, 0.1], [0.35, 3.1, 0.2], 0.03)
}

// ---------------------------------------------------------------------------
// 秋千乐园、戏水乐园、观星台、野果园、抱抱雪坡的新东西
// ---------------------------------------------------------------------------

function seesaw(S) {
  S.put(G.box, COLOR.woodDark, 0, 0.18, 0, 0.12, 0.36, 0.2)
  S.put(G.box, PS.rubber, 0, 0.38, 0, 2.0, 0.06, 0.24, 0, 0, 0.18)
  for (const sx of [-1, 1]) S.put(G.cyl8, COLOR.woodDark, sx * 0.85, 0.48 - sx * 0.15, 0, 0.02, 0.25, 0.02)
}

function climbingDome(S) {
  // 一个半球形的攀爬网：经线和纬线
  const r = 0.9
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2
    let prev = null
    for (let k = 0; k <= 6; k++) {
      const t = k / 6 * Math.PI / 2, p = [Math.cos(a) * Math.cos(t) * r, Math.sin(t) * r, Math.sin(a) * Math.cos(t) * r]
      if (prev) S.beam(PS.rubber, prev, p, 0.02)
      prev = p
    }
  }
  for (const t of [0.35, 0.75, 1.15]) {
    let prev = null
    for (let i = 0; i <= 20; i++) {
      const a = i / 20 * Math.PI * 2, p = [Math.cos(a) * Math.cos(t) * r, Math.sin(t) * r, Math.sin(a) * Math.cos(t) * r]
      if (prev) S.beam(HOUSE.awning[0], prev, p, 0.018)
      prev = p
    }
  }
}

function slideTower(S, W) {
  // 螺旋水滑梯：一座高台，一条蓝色的槽绕着往下转到水里
  const h = 2.2
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.put(G.cyl8, 0xffffff, sx * 0.4, h / 2, sz * 0.4, 0.05, h, 0.05)
  S.put(G.box, PS.rubber, 0, h, 0, 1.0, 0.08, 1.0)
  S.put(G.cone, HOUSE.awning2[0], 0, h + 0.6, 0, 0.75, 0.5, 0.75, Math.PI / 4)
  for (let k = 0; k < 9; k++) S.put(G.box, 0xffffff, 0.65, (k + 0.5) * h / 9, -0.4 + k * 0.1, 0.3, 0.05, 0.12)
  const pts = []
  for (let k = 0; k <= 60; k++) { const t = k / 60, a = t * Math.PI * 3.2; pts.push(new T.Vector3(Math.cos(a) * 1.0, h - t * (h - 0.25), Math.sin(a) * 1.0)) }
  S.parts.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, 0.16, 6), new T.Color(HOUSE.awning2[0]), S.frame.clone()])
  S.put(G.cyl, HOUSE.water, Math.cos(Math.PI * 3.2), 0.12, Math.sin(Math.PI * 3.2), 0.5, 0.1, 0.5)
}

function splashPad(S, W) {
  S.put(G.cyl, 0xffffff, 0, 0.02, 0, 1.5, 0.04, 1.5)
  for (let i = 0; i < 24; i++) S.put(new T.TorusGeometry(1.43, 0.085, 8, 3, Math.PI / 12), i % 2 ? 0xffffff : 0x5cc4e4, 0, 0.1, 0, 1, 1, 1, i * Math.PI / 12, Math.PI / 2)
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1
    S.put(G.ball, PS.rubber, Math.sin(a) * 0.7, 0.13, Math.cos(a) * 0.7, 0.12, 0.09, 0.15, a)
    S.put(G.ball, PS.rubber, Math.sin(a) * 0.7, 0.24, Math.cos(a) * 0.7 + 0.07, 0.07)
    S.put(G.cone, PS.carrot, Math.sin(a) * 0.7, 0.24, Math.cos(a) * 0.7 + 0.14, 0.025, 0.05, 0.02, a, Math.PI / 2)
  }
}

function jamWorkshop(S, W, draw) {
  cottage(S, W, draw, { w: 1.6, d: 1.3, wall: HOUSE.walls[2], roof: HOUSE.roofs[0], chimney: true })
  // 门口一张桌子摆满果酱罐
  S.put(G.box, COLOR.wood, 0, 0.4, 1.05, 1.1, 0.05, 0.4)
  for (const sx of [-1, 1]) S.put(G.box, COLOR.woodDark, sx * 0.45, 0.2, 1.05, 0.05, 0.4, 0.3)
  for (let i = 0; i < 8; i++) {
    const x = (i % 4 - 1.5) * 0.22, z = 1.0 + Math.floor(i / 4) * 0.15
    S.put(G.cyl, pick([0xc8323c, 0x9a4ad0, 0xf2a83a, 0xe85a7a], draw), x, 0.5, z, 0.05, 0.12, 0.05)
    S.put(G.cyl, 0xf2e6d0, x, 0.57, z, 0.055, 0.02, 0.055)
  }
}

function igloo(S) {
  // 一圈圈雪砖垒成的圆顶，前面一个拱形的门洞
  const r = 1.0
  for (let k = 0; k < 6; k++) {
    const t = k / 6 * Math.PI / 2, n = Math.max(4, Math.round(14 * Math.cos(t)))
    for (let i = 0; i < n; i++) {
      const a = (i + (k % 2) * 0.5) / n * Math.PI * 2
      if (Math.abs(a - Math.PI / 2) < 0.4 && k < 2) continue
      S.put(G.box, shade(PS.igloo, 0.95 + 0.06 * ((i + k) % 2)), Math.cos(a) * Math.cos(t) * r, Math.sin(t) * r + 0.1, Math.sin(a) * Math.cos(t) * r,
        r * Math.PI * 2 * Math.cos(t) / n * 0.95, 0.24, 0.16, -a + Math.PI / 2, -t)
    }
  }
  S.put(G.ball, PS.igloo, 0, 1.0, 0, 0.18)
  S.put(G.box, PS.igloo, 0, 0.25, 1.0, 0.55, 0.5, 0.4)
  S.put(G.box, 0x6a7a90, 0, 0.22, 1.21, 0.34, 0.42, 0.02)
}

function snowman(S, k) {
  S.put(G.ball, PS.snowman, 0, 0.25, 0, 0.3)
  S.put(G.ball, PS.snowman, 0, 0.62, 0, 0.21)
  S.put(G.ball, PS.snowman, 0, 0.9, 0, 0.15)
  S.put(G.cone, PS.carrot, 0, 0.9, 0.2, 0.025, 0.14, 0.025, 0, Math.PI / 2)
  for (const x of [-0.05, 0.05]) S.put(G.ball, 0x222222, x, 0.95, 0.13, 0.018)
  S.put(G.cyl, PS.scarf[k % 3], 0, 0.76, 0, 0.17, 0.06, 0.17)
  S.put(G.box, PS.scarf[k % 3], 0.1, 0.66, 0.12, 0.07, 0.2, 0.03)
  S.put(G.cyl, 0x2a2a2a, 0, 1.05, 0, 0.1, 0.12, 0.1)
  for (const s of [-1, 1]) S.beam(COLOR.woodDark, [s * 0.18, 0.62, 0], [s * 0.45, 0.82, 0], 0.012)
}

function hotSpring(S, W, draw) {
  // 一圈石头围着的温泉，水是暖暖的蓝绿，旁边长凳上搭着毯子
  S.put(G.cyl, 0x8fc8c0, 0, 0.08, 0, 1.2, 0.1, 1.2)
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; S.put(G.ball, shade(COLOR.stone, 0.8 + 0.3 * draw()), Math.sin(a) * 1.3, 0.12, Math.cos(a) * 1.3, 0.22, 0.16, 0.2, a) }
  W.put(G.cyl, 0x9fe0d8, 0, 0.135, 0, 0.6, 0.01, 0.6)
  S.put(G.box, COLOR.wood, 0, 0.25, 1.9, 1.4, 0.06, 0.35)
  for (const sx of [-0.55, 0.55]) S.put(G.box, COLOR.woodDark, sx, 0.12, 1.9, 0.06, 0.24, 0.3)
  S.put(G.box, PS.scarf[0], -0.3, 0.3, 1.9, 0.5, 0.05, 0.36)
  S.put(G.box, PS.scarf[1], 0.3, 0.3, 1.9, 0.45, 0.05, 0.36)
}

// ---------------------------------------------------------------------------

export function makePlaces(grain, labels) {
  const solid = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')
  const glowMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(HOUSE.glow), emissiveIntensity: 0.1 })
  const S = new Kit(), W = new Kit()
  const group = new T.Group()
  const movers = [], treeSpots = [], steams = [], aromas = [], ticks = [], monkeySpots = []
  const pools = []
  const swings = []        // 秋千的转轴，Punch 荡秋千时坐在上面
  let sky = null

  // 猴子村换一套莫兰迪色：先存下原来的颜色，造完再换回去
  function morandi(on, saved) {
    if (on) {
      const keep = { walls: HOUSE.walls, roofs: HOUSE.roofs, door: HOUSE.door, trim: HOUSE.trim, timber: HOUSE.timber, base: HOUSE.base, flowerBox: HOUSE.flowerBox,
        adobe: PS.adobe, shutter: PS.shutter, dome: PS.dome, adobeTrim: PS.adobeTrim, pitch: STYLE.pitch }
      Object.assign(HOUSE, { walls: MORANDI.walls, roofs: MORANDI.roofs, door: MORANDI.door, trim: MORANDI.trim, timber: MORANDI.timber, base: MORANDI.base, flowerBox: MORANDI.flowerBox })
      Object.assign(PS, { adobe: MORANDI.walls, shutter: MORANDI.shutter, dome: [0x9fb4c4, 0xe9dfcf, 0xa9b8a0, 0xc9b0b4], adobeTrim: MORANDI.trim })
      STYLE.pitch = 0.86
      return keep
    }
    const { adobe, shutter, dome, adobeTrim, pitch, ...house } = saved
    Object.assign(HOUSE, house); Object.assign(PS, { adobe, shutter, dome, adobeTrim }); STYLE.pitch = pitch
  }

  function moving(build, frame, spin) {
    const K = new Kit(), KW = new Kit()
    build(K, KW)
    const pivot = new T.Group()
    pivot.applyMatrix4(frame)
    pivot.add(K.mesh(solid))
    if (KW.parts.length) pivot.add(KW.mesh(glowMat))
    group.add(pivot)
    movers.push({ pivot, base: pivot.quaternion.clone(), spin })
    return pivot
  }

  for (const p of PLACES) {
    const at = placeFrame(p)
    const draw = rng('places-' + p.id)
    const y0 = islandY(p.x, p.z) + 0.16
    const world = (u, v) => new T.Vector3(0, 0, 0).applyMatrix4(at(u, v, 0))
    const village = p.id.startsWith('village')
    const saved = village ? morandi(true) : null
    const here = (u, v, face, build, label, high = 2.6) => {
      S.frame = at(u, v, face); W.frame = S.frame
      if (p.id === 'village-east') STYLE.shutter = MORANDI.shutter[Math.floor(draw() * MORANDI.shutter.length)]
      build()
      STYLE.shutter = null
      S.frame = new T.Matrix4(); W.frame = S.frame
      if (label) labels.add(label, null, world(u, v).setY(y0 + high), { size: 0.78, near: 2.4, far: 99 })
    }
    const local = (u, v, face, x, y, z) => new T.Vector3(x, y, z).applyMatrix4(at(u, v, face))
    const back = Math.PI   // 上半边的房子门朝 -v，下半边的朝 +v

    // 场地的地面：每块一个颜色，外面一道不同颜色的边
    S.put(G.cyl, PS.groundRing[p.id], p.x, y0 + 0.005, p.z, p.size - 0.25, 0.012, p.size - 0.25)
    S.put(G.cyl, PS.ground[p.id], p.x, y0 + 0.012, p.z, p.size - 0.55, 0.012, p.size - 0.55)

    if (p.id === 'village-east') {
      here(3.8, 4.4, back, () => townHall(S, W, draw), '村公所')
      here(-4.0, 4.1, back, () => school(S, W, draw), '学堂')
      here(3.0, -3.0, 0, () => bakery(S, W, draw), '面包坊')
      here(6.1, -2.4, 0, () => clinic(S, W, draw), '小诊所')
      here(-3.0, -3.0, 0, () => library(S, W, draw), '图书屋')
      here(-6.0, -2.6, 0, () => postOffice(S, W, draw), '邮局')
      here(6.7, 2.6, back, () => roundHut(S, W, draw), '小林家')
      here(-7.0, 2.4, back, () => twoStorey(S, W, draw), '大毛家')
      here(1.2, 7.4, back, () => cottage(S, W, draw, { w: 1.3, d: 1.1, h: 0.9 }), '豆豆家')
      here(-1.4, 7.3, back, () => leafHut(S, W, draw), '叶子家')
      here(5.6, -5.4, 0, () => twoStorey(S, W, draw, { w: 1.5, d: 1.3 }), '花花家')
      here(-5.6, -5.4, 0, () => cottage(S, W, draw, { w: 1.2, d: 1.0, h: 0.85, chimney: false }), '小不点家')
    }
    if (village) {
      // 村子外沿一圈细木杆，杆间挂一串串小灯，夜里像萤火虫
      const n = 18, R = p.size - 0.45
      const post = k => { const a = k / n * Math.PI * 2; return [Math.sin(a) * R, Math.cos(a) * R] }
      here(0, 0, 0, () => {
        for (let k = 0; k < n; k++) {
          const [x, z] = post(k), [x2, z2] = post(k + 1)
          S.put(G.cyl8, MORANDI.timber, x, 0.9, z, 0.03, 1.8, 0.03)
          for (let i = 1; i < 8; i++) { const t = i / 8; W.put(G.ball, [0xfff0c8, 0xffd8e0, 0xd8ecff][i % 3], x + (x2 - x) * t, 1.75 - Math.sin(t * Math.PI) * 0.35, z + (z2 - z) * t, 0.035) }
        }
      })
    }
    if (p.id === 'village-west') {
      here(3.8, 4.0, back, () => teahouse(S, W, draw), '茶馆')
      here(-3.4, 4.0, back, () => carpenter(S, W, draw), '木匠坊')
      here(3.2, -3.0, 0, () => musicHouse(S, W, draw), '音乐屋')
      here(-3.4, -3.2, 0, () => tailor(S, W, draw), '裁缝铺')
      const homes = [[6.6, 2.6, { upper: true, dome: true }], [-6.8, 2.4, { dome: true }], [1.4, 7.2, { w: 1.2, d: 1.1 }], [-1.6, 7.0, { upper: true }],
        [6.3, -3.4, { w: 1.3, upper: true, dome: true }], [-6.4, -3.0, { w: 1.2 }], [4.4, 6.4, { w: 1.1, d: 1.0, h: 0.9 }]]
      const names = ['晚霞家', '石榴家', '阿圆家', '高高家', '月亮家', '小枣家', '暖暖家']
      homes.forEach(([u, v, o], i) => { if (Math.hypot(u, v) + 1 < p.size) here(u, v, v > 0 ? back : 0, () => adobe(S, W, draw, o), names[i]) })
    }
    if (p.id === 'food') {
      here(0, 0, 0, () => rainbowMarket(S, W, 6.2, -0.95, 0.55))
      labels.add('彩虹果市', '二十种水果，按彩虹的颜色排', world(-1.3, 7.2).setY(y0 + 3.0), { size: 0.78, near: 2.4, far: 99 })
      here(0, 0, 0, () => fruitTower(S), '水果塔', 3.4)
      // 围着水果塔一圈分区的水果陈列（篮子错落，区和区之间是走道）
      here(0, 0, 0, () => fruitGrid(S, draw, 1.75))
      // 四个明档灶台：炭烤、砖炉、大炒锅、蒸笼，排在果市对面那半圈，台面朝里
      ;[[-2.75, 'grill', '炭火烤串'], [-2.2, 'oven', '砖炉烤饼'], [-1.62, 'wok', '大锅小炒'], [2.45, 'steamer', '竹笼蒸点心']].forEach(([a, kind, name]) => {
        const R = 7.5, u = Math.sin(a) * R, v = Math.cos(a) * R, face = a + Math.PI
        here(u, v, face, () => { for (const q of openStall(S, W, draw, kind)) aromas.push(local(u, v, face, ...q)) }, name, 3.6)
      })
      here(6.2, -0.2, -1.54, () => diningPavilion(S, W, draw), '长桌宴')
      here(0.55, -6.3, -0.09, () => juiceKiosk(S, W, draw), '果汁亭')
      const carts = [[-4.3, -1.4], [4.3, 1.2], [-1.6, 4.3], [4.4, -1.6], [-0.9, -4.3], [1.3, 4.35]]
      carts.forEach(([u, v], k) => here(u, v, Math.atan2(-u, -v), () => snackCart(S, W, draw, k), ['香蕉车', '苹果车', '果汁车', '蛋糕车', '坚果车', '冰淇淋车'][k]))
    }
    if (p.id === 'swing') {
      here(3.6, -3.6, 0, () => swingHouse(S, W, draw), '滑梯屋')
      here(-3.6, -3.4, 0, () => seesaw(S), '跷跷板')
      here(-5.4, -2.2, 0, () => climbingDome(S), '攀爬网')
      // 旋转木马
      here(3.6, 3.8, 0, () => {
        S.put(G.cyl, PS.carousel[1], 0, 0.1, 0, 1.6, 0.2, 1.6)
        S.put(G.cyl, GARDEN.gold, 0, 1.0, 0, 0.12, 1.8, 0.12)
      }, '旋转木马')
      moving((K, KW) => {
        K.put(G.cyl, PS.carousel[0], 0, 0.25, 0, 1.45, 0.1, 1.45)
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2, x = Math.sin(a) * 1.1, z = Math.cos(a) * 1.1
          K.put(G.cyl8, GARDEN.gold, x, 1.0, z, 0.02, 1.5, 0.02)
          const c = PS.horse[i % 4]
          K.put(G.ball, c, x, 0.75, z, 0.12, 0.12, 0.25, a + Math.PI / 2)
          K.put(G.ball, c, x + Math.cos(a) * 0.2, 0.9, z - Math.sin(a) * 0.2, 0.08)
          K.put(G.box, HOUSE.awning[0], x, 0.85, z, 0.1, 0.03, 0.12, a)
        }
        K.put(stripedCone(PS.carousel[0], PS.carousel[1], 16), 0xffffff, 0, 2.0, 0, 1.8, 0.6, 1.8)
        K.put(G.ball, GARDEN.gold, 0, 2.35, 0, 0.1)
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; KW.put(G.ball, GARDEN.glow, Math.sin(a) * 1.75, 1.72, Math.cos(a) * 1.75, 0.04) }
      }, at(3.6, 3.8, 0), t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t * 0.5))
      // 挂秋千的大树
      here(-3.8, 3.8, back, () => {
        S.put(G.cyl8, COLOR.wood, 0, 1.0, 0, 0.3, 2.0, 0.3)
        S.beam(COLOR.wood, [0, 1.6, 0], [1.3, 1.9, 0], 0.1)
        S.beam(COLOR.wood, [0, 1.6, 0], [-1.3, 1.9, 0], 0.1)
        for (let i = 0; i < 12; i++) S.put(G.ball, shade(COLOR.leaf, 0.8 + 0.3 * draw()), (draw() - 0.5) * 3, 2.4 + draw() * 0.9, (draw() - 0.5) * 1.8, 0.6 + 0.2 * draw())
      }, '秋千树')
      for (const s of [-1, 1]) {
        const fr = at(-3.8, 3.8, back).multiply(new T.Matrix4().makeTranslation(s * 0.9, 1.8, 0))
        const ph = s * 1.3
        swings.push(moving((K) => {
          for (const q of [-0.2, 0.2]) K.put(G.cyl8, HOUSE.rope, q, -0.65, 0, 0.012, 1.3, 0.012)
          K.put(G.box, HOUSE.seat, 0, -1.32, 0, 0.48, 0.05, 0.2)
        }, fr, t => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.4 * Math.sin(t * 1.6 + ph))))
      }
    }
    if (p.id === 'water') {
      // 造浪池：深的那头朝外，浪一排排推向靠场地中间的沙滩
      const pf = at(1.04, 5.9, 0.17)
      S.frame = pf; W.frame = pf
      const wp = wavePool(S, W, grain)
      S.frame = new T.Matrix4(); W.frame = S.frame
      wp.group.applyMatrix4(pf); group.add(wp.group)
      const back9 = pf.clone().invert(), v9 = new T.Vector3(), y9 = new T.Vector3().setFromMatrixPosition(pf).y, ask9 = (f, x, z) => { v9.set(x, y9, z).applyMatrix4(back9); const r = f(v9.x, v9.z); return r === null ? null : y9 + r }
      pools.push({ bed: (x, z) => ask9(wp.bed, x, z), level: (x, z) => ask9(wp.level, x, z) })
      ticks.push((t, n) => { poolClock(t, 1 - 0.75 * (n || 0)); wp.update(t) })
      labels.add('造浪池', null, world(1.04, 5.9).setY(y0 + 2.4), { size: 0.78, near: 2.4, far: 99 })
      here(2.2, -6.4, 0, () => bigSlides(S, W, [-2.76, 3.25]), '超级滑梯塔', 8.6)
      here(-7.0, -2.6, 1.22, () => bathHouse(S, W, draw), '更衣亭')
      here(-5.75, 4.8, 2.27, () => splashPad(S, W), '小鸭池')
      { const g9 = new T.Group(), bed9 = new T.Mesh(new T.CircleGeometry(1.36, 40).rotateX(-Math.PI / 2), poolBedMaterial()), top9 = new T.Mesh(new T.CircleGeometry(1.36, 40).rotateX(-Math.PI / 2), poolWaterMaterial(0, 0)); bed9.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(bed9.geometry.attributes.position.count * 3).fill(1), 3)); bed9.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2.2 }); bed9.position.y = 0.045; top9.position.y = 0.13; top9.renderOrder = 3; g9.add(bed9, top9); g9.applyMatrix4(at(-5.75, 4.8, 2.27)); group.add(g9) }
    }
    if (p.id === 'stars') {
      // 中间一块圆木台，两张豪华大躺椅并排，头朝外，躺下正好看星星；旁边一架黄铜大望远镜
      here(0, 0.3, 0, () => {
        S.put(G.cyl, shade(COLOR.wood, 1.1), 0, 0.06, 0, 2.5, 0.12, 2.5)
        S.put(new T.TorusGeometry(2.5, 0.05, 4, 64), GARDEN.gold, 0, 0.12, 0, 1, 1, 1, 0, Math.PI / 2)
        S.put(G.cyl, 0x2f3a6a, 0, 0.125, 0, 2.2, 0.01, 2.2)
        // 两张躺椅中间一张小圆桌：两杯热可可和一盘香蕉
        S.put(G.cyl, GARDEN.gold, 0, 0.42, 0.35, 0.22, 0.04, 0.22)
        S.put(G.cyl8, GARDEN.gold, 0, 0.27, 0.35, 0.03, 0.3, 0.03)
        for (const x of [-0.08, 0.08]) S.put(G.cyl, 0xfff4e4, x, 0.5, 0.3, 0.045, 0.1, 0.045)
        S.put(G.ball, 0xf6d23a, 0, 0.48, 0.45, 0.08, 0.03, 0.04)
      })
      // 两张实心的豪华大躺椅：在 Blender 里做的（blender/lounger.py），头朝外
      for (const [u, file] of [[-0.85, 'lounger-punch'], [0.85, 'lounger-oran']]) {
        const m = at(u, 0.45, Math.PI)
        loadModel(file).then(g => {
          g.scene.traverse(o => { if (o.isMesh) { o.material = new T.MeshLambertMaterial({ vertexColors: true }); o.castShadow = o.receiveShadow = true } })
          g.scene.applyMatrix4(m)
          group.add(g.scene)
        })
      }
      // 木台边一圈细金杆，杆间挂小灯
      here(0, 0.3, 0, () => {
        for (let k = 0; k < 14; k++) {
          const a = k / 14 * Math.PI * 2, b = (k + 1) / 14 * Math.PI * 2, R = 2.45
          if (Math.abs(Math.sin(a / 2 - Math.PI / 2)) < 0.12) continue
          S.put(G.cyl8, GARDEN.gold, Math.sin(a) * R, 0.6, Math.cos(a) * R, 0.02, 1.2, 0.02)
          for (let i = 1; i < 6; i++) { const t = i / 6; W.put(G.ball, 0xfff0c8, Math.sin(a + (b - a) * t) * R, 1.15 - Math.sin(t * Math.PI) * 0.18, Math.cos(a + (b - a) * t) * R, 0.03) }
        }
      })
      labels.add('Punch 和奥兰的躺椅', '一起看星星的地方', world(0, 0.5).setY(y0 + 2.8), { size: 0.78, near: 2.4, far: 99 })
      here(2.5, -0.4, 0.35, () => telescope(S), '黄铜望远镜', 3.0)
      here(0, 0, 0, () => mansionRing(S, W, 5.2))
      SYMBOLS.forEach(([name], q) => {
        const a = (q * 7 + 3.5) / 28 * Math.PI * 2
        labels.add(name, null, world(Math.sin(a) * 5.9, Math.cos(a) * 5.9).setY(y0 + 0.9), { size: 0.66, near: 2.8, far: 99 })
      })
      here(4.6, 4.6, Math.PI + 0.78, () => starTower(S, W, draw), '观星塔')
      const fr = at(4.6, 4.6, Math.PI + 0.78).multiply(new T.Matrix4().makeTranslation(0, 2.45, 0))
      moving((K) => {
        K.put(G.dome, HOUSE.dome, 0, 0, 0, 1.05, 0.95, 1.05)
        K.put(G.box, shade(HOUSE.dome, 0.5), 0, 0.5, 0.55, 0.22, 0.75, 0.6, 0, -0.6)
        K.put(G.cyl, HOUSE.brass, 0, 0.75, 0.6, 0.07, 0.7, 0.07, 0, 0.75)
      }, fr, t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t * 0.08))
      // 星球仪：一个金色的太阳，几颗行星绕着转
      here(-4.8, 4.8, 0, () => { S.put(G.cyl, COLOR.marble, 0, 0.3, 0, 0.3, 0.6, 0.3); S.put(G.cyl8, GARDEN.gold, 0, 0.9, 0, 0.02, 0.6, 0.02) }, '星球仪')
      moving((K, KW) => {
        KW.put(G.ball, GARDEN.gold, 0, 1.25, 0, 0.18)
        const planets = [[0.45, 0x8fb6e0, 0.06], [0.7, 0xe08a5a, 0.08], [0.95, 0xe8d08a, 0.1]]
        planets.forEach(([r, c, s], i) => {
          const a = i * 2.2
          K.put(new T.TorusGeometry(r, 0.006, 4, 48), GARDEN.gold, 0, 1.25, 0, 1, 1, 1, 0, Math.PI / 2)
          K.put(G.ball, c, Math.sin(a) * r, 1.25, Math.cos(a) * r, s)
        })
      }, at(-4.8, 4.8, 0), t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t * 0.25))
      // 头顶的二十八宿星图，夜里才亮；每一宿的名字拉近了能看到
      const c = world(0, 0)
      sky = mansionSky(c.x, y0, c.z)
      group.add(sky.group)
      for (const l of sky.labelsAt) labels.add(l.name, null, l.at, { size: l.big ? 1.35 : 0.95, near: 0.1, far: 99, night: true, group: 'mansions' })
    }
    if (p.id === 'orchard') {
      here(3.0, 5.2, -2.62, () => windmillTower(S), '风车')
      const fr = at(3.0, 5.2, -2.62).multiply(new T.Matrix4().makeTranslation(0, 2.25, 0.62))
      moving((K) => {
        K.put(G.cyl8, HOUSE.timber, 0, 0, 0, 0.08, 0.2, 0.08, 0, Math.PI / 2)
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2
          K.put(G.box, HOUSE.timber, Math.sin(a) * 0.65, Math.cos(a) * 0.65, 0.08, 0.05, 1.3, 0.04, 0, 0, -a)
          K.put(G.box, HOUSE.sail, Math.sin(a) * 0.75 + Math.cos(a) * 0.14, Math.cos(a) * 0.75 - Math.sin(a) * 0.14, 0.09, 0.24, 1.0, 0.02, 0, 0, -a)
        }
      }, fr, t => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -t * 0.7))
      here(-2.05, -5.64, 0.35, () => jamWorkshop(S, W, draw), '酸果酱作坊')
      // Punch 偷果子的现场：一棵山楂树，梯子靠在树上，篮子翻了
      const thief = [2.2, -2.6], tf = -0.5
      here(thief[0], thief[1], tf, () => stolenFruit(S, draw), 'Punch 偷果子的地方', 2.4)
      const tw = world(...thief)
      treeSpots.push({ kind: 'hawthorn', x: tw.x, y: y0, z: tw.z, s: 1.0, turn: 0.4 })
      // 酸涩的冷门野果树（第五轮）：野山楂、青梅、刺梨、酸浆，乱乱地长，不排成行，留出进园的路
      const kinds = ['hawthorn', 'greenplum', 'roxburgh', 'physalis', 'hawthorn', 'greenplum']
      const doors = [106, -61].map(d => d * Math.PI / 180)
      // 三处偷吃躲藏点：一圈密灌木围出一个小窝，开口朝里，里面藏着小猴子和偷来的果子
      const hides = [[-4.8, -2.8], [5.6, 3.0], [-1.0, 5.8]]
      hides.forEach(([u, v], k) => {
        const face = Math.atan2(-u, -v) + Math.PI      // 开口背对园子中间，从路上不容易看见
        here(u, v, face, () => hideout(S, draw, k), ['山楂丛后面', '青梅树下的窝', '酸浆草里'][k], 1.6)
        for (let j = 0; j < 2; j++) {
          const q = local(u, v, face, (j - 0.5) * 0.4, 0, 0.05)
          monkeySpots.push({ species: 'macaque', x: q.x, y: y0, z: q.z, turn: Math.atan2(u, v) + (j - 0.5) })
        }
      })
      const taken = [[3.0, 5.2, 2.0], [-2.05, -5.64, 2.0], [thief[0], thief[1], 1.8], ...hides.map(([u, v]) => [u, v, 1.6])]
      const trees = []
      for (let k = 0; k < 400 && trees.length < 26; k++) {
        const a = draw() * Math.PI * 2, r = 2.0 + Math.sqrt(draw()) * 6.0, u = Math.sin(a) * r, v = Math.cos(a) * r
        if (doors.some(d => { const du = Math.sin(d), dv = Math.cos(d), along = u * du + v * dv; return along > 0 && Math.abs(u * dv - v * du) < 1.4 })) continue
        if (taken.some(([tu, tv, rr]) => Math.hypot(u - tu, v - tv) < rr)) continue
        if (trees.some(([tu, tv]) => Math.hypot(u - tu, v - tv) < 1.55)) continue
        trees.push([u, v, kinds[trees.length % kinds.length]])
      }
      trees.forEach(([u, v, kind], i) => {
        const w = world(u, v), s = 0.75 + 0.3 * draw()
        treeSpots.push({ kind, x: w.x, y: y0, z: w.z, s, turn: draw() * 6.28 })
        // 有几棵树上坐着猴子，一边摘一边吃
        if (i % 4 === 1 && (kind === 'hawthorn' || kind === 'greenplum')) {
          const top = { hawthorn: 1.75, greenplum: 1.6 }[kind] * s
          monkeySpots.push({ species: 'macaque', x: w.x + 0.2, y: y0 + top - 0.1, z: w.z, turn: draw() * 6.28 })
        }
      })
      // 树下空地上再撒几丛矮矮的酸浆，橙红的小灯笼一串串
      for (let k = 0, tries = 0; k < 16 && tries < 300; tries++) {
        const a = draw() * Math.PI * 2, r = 1.8 + Math.sqrt(draw()) * 6.5, u = Math.sin(a) * r, v = Math.cos(a) * r
        if (doors.some(d => { const du = Math.sin(d), dv = Math.cos(d), along = u * du + v * dv; return along > 0 && Math.abs(u * dv - v * du) < 1.2 })) continue
        if (taken.some(([tu, tv, rr]) => Math.hypot(u - tu, v - tv) < rr) || trees.some(([tu, tv]) => Math.hypot(u - tu, v - tv) < 0.9)) continue
        const w = world(u, v)
        treeSpots.push({ kind: 'physalis', x: w.x, y: y0, z: w.z, s: 0.9 + 0.4 * draw(), turn: draw() * 6.28 })
        k++
      }
      // 树下也有几只，围着翻倒的篮子
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7 + 0.4, q = local(thief[0], thief[1], tf, 1.1 + Math.sin(a) * 0.9, 0, 1.1 + Math.cos(a) * 0.9)
        monkeySpots.push({ species: k === 3 ? 'capuchin' : 'macaque', x: q.x, y: y0, z: q.z, turn: Math.atan2(tw.x - q.x, tw.z - q.z) + 1.5 })
      }
    }
    if (p.id === 'snow') {
      here(3.5, 4.2, -2.44, () => snowLodge(S, W, draw), '圆木小屋')
      here(-3.9, 3.9, 2.36, () => igloo(S), '冰屋')
      here(-4.9, -0.87, 1.4, () => hotSpring(S, W, draw), '温泉')
      steams.push(world(-4.9, -0.87).setY(y0 + 0.3))
      here(0, 2.6, Math.PI, () => snowMonkeys(S), '抱抱雪猴', 2.0)
      here(2.6, 0.6, -1.8, () => snowMum(S), '雪猴妈妈和宝宝', 2.0)
      here(-2.2, 0.9, 1.95, () => snowPunch(S), '抱着奥兰的雪 Punch', 1.7)
      here(5.4, 0.2, -1.6, () => snowWaver(S, 1))
      here(-1.5, 5.6, 2.88, () => snowSitter(S, 3))
      // 雪地一圈暖光灯串：木杆之间挂着暖黄和浅粉的小灯，白天也透着暖意，雪就不是死白一片
      {
        const n = 16, R = p.size - 0.6
        const post = k => { const a = k / n * Math.PI * 2 + 0.1; return [Math.sin(a) * R, Math.cos(a) * R] }
        here(0, 0, 0, () => {
          for (let k = 0; k < n; k++) {
            const [x, z] = post(k), [x2, z2] = post(k + 1)
            S.put(G.cyl8, 0x8a5a3a, x, 0.95, z, 0.035, 1.9, 0.035)
            S.put(G.ball, 0xf6f8fb, x, 1.92, z, 0.07, 0.04, 0.07)
            for (let i = 1; i < 9; i++) { const t = i / 9; W.put(G.ball, [0xffc870, 0xffb0a0, 0xffe0a0][i % 3], x + (x2 - x) * t, 1.82 - Math.sin(t * Math.PI) * 0.4, z + (z2 - z) * t, 0.045) }
          }
          // 中间几根灯串从中心的雪人那里拉向四周，像一顶暖光的帐篷
          for (let k = 0; k < 6; k++) {
            const [x, z] = post(k * n / 6)
            for (let i = 1; i < 14; i++) { const t = i / 14; W.put(G.ball, [0xffc870, 0xffe0a0][i % 2], x * t, 2.6 - t * 0.8 - Math.sin(t * Math.PI) * 0.35, z * t, 0.04) }
          }
          S.put(G.cyl8, 0x8a5a3a, 0, 1.3, 0, 0.05, 2.6, 0.05)
          S.put(G.ball, 0xffd08a, 0, 2.65, 0, 0.1)
        })
      }
    }
    if (saved) morandi(false, saved)
    // 地方的大名字牌，挂在石柱顶上
    const sub = { 'village-east': '村公所 · 学堂 · 面包坊 · 诊所 · 图书屋 · 邮局', 'village-west': '茶馆 · 木匠坊 · 音乐屋 · 裁缝铺',
      food: '彩虹果市 · 水果塔 · 明档灶台 · 小吃车', swing: '旋转木马 · 秋千树 · 滑梯', water: '超级滑梯塔 · 造浪池 · 小鸭池',
      stars: '豪华躺椅 · 望远镜 · 二十八宿', orchard: '野山楂 · 青梅 · 刺梨 · 酸浆 · 三个偷吃躲藏点', snow: '猴子雪人 · 冰屋 · 温泉' }[p.id]
    labels.add(p.name, sub, new T.Vector3(p.x, y0 + 4.2, p.z), { size: 1.15, near: 0.2, far: 99, subNear: 1.3, main: true })
  }

  const solidMesh = S.mesh(solid)
  group.add(solidMesh)
  const windows = W.mesh(glowMat)
  windows.castShadow = false
  group.add(windows)

  // 温泉上冒的热气
  const steamPts = [], seeds = []
  for (const s of steams) for (let i = 0; i < 40; i++) { seeds.push([s, Math.random(), Math.random() * 6.28]); steamPts.push(0, 0, 0) }
  const sg = new T.BufferGeometry()
  sg.setAttribute('position', new T.Float32BufferAttribute(steamPts, 3))
  const steamMat = new T.PointsMaterial({ size: 30, map: glowTexture(), color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false, sizeAttenuation: false })
  const steam = new T.Points(sg, steamMat)
  steam.frustumCulled = false
  group.add(steam)

  // 灶屋飘出来的香气：暖暖的、弯弯曲曲往上升的淡烟
  const aromaPts = [], aromaSeeds = []
  for (const s of aromas) for (let i = 0; i < 46; i++) { aromaSeeds.push([s, Math.random(), Math.random() * 6.28]); aromaPts.push(0, 0, 0) }
  const ag = new T.BufferGeometry()
  ag.setAttribute('position', new T.Float32BufferAttribute(aromaPts, 3))
  const aromaMat = new T.PointsMaterial({ size: 30, map: glowTexture(), color: 0xfff0d8, transparent: true, opacity: 0.22, depthWrite: false, sizeAttenuation: false })
  const aroma = new T.Points(ag, aromaMat)
  aroma.frustumCulled = false
  group.add(aroma)

  let t = 0
  function update(dt, night, pixelsPerUnit) {
    t += dt
    for (const f of ticks) f(t, night)
    if (sky) sky.update(t, night)
    const aa = ag.attributes.position
    aromaSeeds.forEach(([s, p, a], i) => {
      const k = (p + t * 0.09) % 1
      aa.setXYZ(i, s.x + Math.sin(a + k * 5 + t * 0.6) * (0.15 + k * 0.9), s.y + k * 2.8, s.z + Math.cos(a * 1.3 + k * 4) * (0.15 + k * 0.9))
    })
    aa.needsUpdate = true
    aromaMat.size = (0.35 + 0.25 * Math.sin(t)) * pixelsPerUnit
    glowMat.emissiveIntensity = 0.1 + night * 0.95
    for (const m of movers) m.pivot.quaternion.copy(m.base).multiply(m.spin(t))
    const pa = sg.attributes.position
    seeds.forEach(([s, p, a], i) => {
      const k = (p + t * 0.15) % 1
      pa.setXYZ(i, s.x + Math.sin(a + k * 3) * (0.3 + k * 0.6), s.y + k * 1.6, s.z + Math.cos(a + k * 3) * (0.3 + k * 0.6))
    })
    pa.needsUpdate = true
    steamMat.size = 0.6 * pixelsPerUnit
  }
  return { group, update, treeSpots, monkeySpots, swings, pools, solidGeometry: solidMesh.geometry, setStarLayer: k => sky && sky.setLayer(k), setStarNear: v => sky && sky.setNear(v), setStarBoost: b => sky && sky.setBoost(b) }
}
