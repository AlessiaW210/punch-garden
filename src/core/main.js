// 主程序：渲染器、正交相机、三盏灯、镜头后期；浮空大岛、中心高台和神树；时间和四季。
import * as T from 'three'
import './points.js'
import { makeWetland, wetlandPlay } from '../world/regions/wetland.js'
import { makeShelter, rainPlay } from '../gameplay/shelter.js'
import { summerPlay } from '../gameplay/summer.js'
import { BEACH, beachPalms, makeBeach, beachPlay } from '../world/regions/beach.js'
import { makeMapView } from '../ui/mapview.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { rng, glowTexture } from '../kit/tools.js'
import { makeGrain } from '../kit/grain.js'
import { makeLens, cloudTexture } from '../kit/post.js'
import { SEASONS } from '../config/palette.js'
import { Weave, swayMaterial, wind } from './weave.js'
import { bananaPlant } from '../world/vegetation/banana.js'
import { makeStage, groundY } from '../world/regions/stage.js'
import { makeIsland, islandY, makeHeight } from '../world/terrain/island.js'
import { makeFlora } from '../world/vegetation/flora.js'
import { makeLamps } from '../world/architecture/lamps.js'
import { makeParticles } from '../environment/particles.js'
import { makeSeasons } from '../environment/seasons.js'
import { makeDrift } from '../environment/drift.js'
import { makeWindmill, WINDMILL } from '../world/regions/windmill.js'
import { Clock, SPEEDS, lightAt, lightDirection } from '../environment/clock.js'
import { makeFriends } from '../characters/friends.js'
import { makeTroop } from '../characters/troop.js'
import { makeCast } from '../characters/cast.js'
import { makeStages } from '../gameplay/stages.js'
import { makeWorld } from '../gameplay/world.js'
import { makePlayer } from '../gameplay/player.js'
import { makeActs } from '../gameplay/acts.js'
import { makeUI, makeBubbles, makeBits } from '../ui/ui.js'
import { makeSkyDome } from '../environment/skydome.js'
import { makeHarvest } from '../environment/harvest.js'
import { makeSound } from '../audio/sound.js'
import { makePlaces } from '../world/regions/places.js'
import { makeCentre } from '../world/regions/centre.js'
import { makeTrees } from '../world/vegetation/trees.js'
import { makeMountains } from '../world/terrain/mountains.js'
import { makeMonkeys } from '../characters/monkeys.js'
import { makeLabels } from '../ui/labels.js'
import { makeCountryside } from '../world/regions/countryside.js'
import { makeWaters, BRIDGES } from '../world/terrain/waters.js'
import { makeMagicLeaves, makeTreeDoor } from '../world/regions/magic.js'
import { MAGIC_LEAVES, TREE_DOOR } from '../config/story.js'
import { LAYOUT, PLACES, FIELDS, WETLAND, riverDist, lakeDist, pathDist, coastR } from '../config/layout.js'
import { groveSpots, willowSpots, GROVE } from '../world/vegetation/groves.js'
import { makeBumpy } from '../world/terrain/bumpy.js'
import { makeAutumn } from '../environment/autumn.js'
import { makeSnacks, snackSpots } from '../world/regions/snacks.js'
import { makeLotus } from '../world/regions/lotus.js'
import { makeShrubs } from '../world/vegetation/shrubs.js'
import { makeMeadows, meadowAt } from '../world/vegetation/meadows.js'
import { makeHerd } from '../characters/herd.js'
import { makeSeasonPlay } from '../gameplay/seasonplay.js'
import { makeSkyAndHoly } from '../environment/clouds.js'
import { makeClouds } from '../environment/sky.js'
import { makeWeather } from '../environment/weather.js'
import { makeBirds } from '../environment/birds.js'
import { makeButterflies } from '../environment/butterflies.js'
import { makeGear } from '../characters/gear.js'
import { makeReef } from '../world/regions/reef.js'
import { clamp, smooth } from '../kit/tools.js'

const renderer = new T.WebGLRenderer({ antialias: false })
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.body.appendChild(renderer.domElement)

const scene = new T.Scene()
// 远处的薄雾只在第三人称时用；俯看全岛时推到很远，等于没有
scene.fog = new T.Fog(0xffffff, 1e6, 2e6)
const grain = makeGrain('punch')

// 正交相机，从斜上方看。岛很大，所以相机放得远（400），远近裁剪面放宽。
// 默认看神树和它周围；滚轮拉远能看全岛，点「去哪里」能飞到八块地方
const VIEW = 13, DIST = 400
const camera = new T.OrthographicCamera(-VIEW, VIEW, VIEW, -VIEW, 1, 1400)
camera.userData.focus = DIST
const target = new T.Vector3(0, 3.4, 0)
camera.position.set(0, 0, DIST).applyAxisAngle(new T.Vector3(1, 0, 0), -0.55).applyAxisAngle(new T.Vector3(0, 1, 0), 0.6).add(target)
const controls = new OrbitControls(camera, renderer.domElement)
controls.target.copy(target)
controls.enableDamping = true
controls.enablePan = false
controls.minZoom = 0.09
controls.maxZoom = 8
controls.minPolarAngle = 0.03
controls.maxPolarAngle = Math.PI / 2 - 0.2
controls.autoRotate = true
controls.autoRotateSpeed = 0.25

// 三盏灯
const hemi = new T.HemisphereLight(0xffffff, 0x444444, 1)
const SNOW_SKY = new T.Color(0xb8b0f2), SNOW_GROUND = new T.Color(0xa8ccf2)
// 四季的整体气氛（第六轮）：天色、阳光的颜色和强弱、太阳高低、整幅画的饱和度和冷暖
//   春 · 繁花浅粉：明亮柔和，天色微暖带粉，饱和度略收，光轻盈
//   夏 · 浓翠蔚蓝：饱和明亮，晴空蓝，阳光足、影子清楚
//   秋 · 绚烂金红：暖金、琥珀，太阳低一点斜着照，阳光偏金
//   冬 · 晶莹蓝白：清冷的冰蓝银白，饱和度收，灯光的暖黄更显
const MOOD = {
  spring: { bg: 0xf4e4ec, bgK: 0.35, sat: 0.97, tint: [1.03, 1.0, 1.015], sun: 0xfff0f0, sunK: 0.12, sunMul: 1.0, hemiMul: 1.06, low: 1 },
  summer: { bg: 0x7cc0f4, bgK: 0.5, sat: 1.2, tint: [0.99, 1.015, 1.03], sun: 0xfffbe6, sunK: 0.1, sunMul: 1.22, hemiMul: 0.9, low: 1 },
  autumn: { bg: 0xf2c47e, bgK: 0.42, sat: 1.13, tint: [1.08, 1.0, 0.87], sun: 0xffb45a, sunK: 0.38, sunMul: 1.12, hemiMul: 1.22, low: 0.75 },
  // 第七轮：冬天的太阳换成暖金色、压低一点，影子还是蓝紫的，雪地上一暖一冷就有了层次
  winter: { bg: 0xc4dcf6, bgK: 0.55, sat: 1.06, tint: [1.0, 0.99, 1.04], sun: 0xffe2b4, sunK: 0.5, sunMul: 1.05, hemiMul: 0.86, low: 0.62 },
}
const moodColor = new T.Color(), moodV = new T.Vector3(), moodU = new T.Vector3()
const sun = new T.DirectionalLight(0xffffff, 2)
sun.castShadow = true
sun.shadow.mapSize.set(4096, 4096)
Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 400 })
sun.shadow.bias = -0.0008
sun.shadow.normalBias = 0.03
const fill = new T.DirectionalLight(0xffffff, 0.3)
fill.position.set(-6, 3, -5)
scene.add(hemi, sun, sun.target, fill)

// 大岛和中心高台
const island = makeIsland(grain)
scene.add(island.group)
const waters = makeWaters(grain)
scene.add(waters.group)
const stage = makeStage(grain)
scene.add(stage.group)
const height = makeHeight(groundY)

// 香蕉神树和围着它的小香蕉
const W = new Weave()
const T0 = LAYOUT.tree
const treeBase = new T.Vector3(T0.x, groundY(T0.x, T0.z), T0.z)
const tree = bananaPlant(W, { x: T0.x, z: T0.z, y: treeBase.y, scale: T0.scale, seed: 'main', fruit: true,
  magicSlots: MAGIC_LEAVES.map(m => m.slot) })
for (const p of LAYOUT.pups) bananaPlant(W, { ...p, y: groundY(p.x, p.z) })
scene.add(W.mesh(swayMaterial(grain, 'leaf')))

// 神奇叶子和树门
const magic = makeMagicLeaves(scene, grain, tree.magic)
const door = makeTreeDoor(scene, grain, treeBase, tree.R * 1.15, LAYOUT.doorTurn)

// Punch 和奥兰：家在摇篮叶上，白天晚上沿着路去八块地方。叶子长大时他们不跟着变大，看起来就是小猴子变小了
const cradle = magic.leaves.find(l => l.info.id === 'cradle')
const seatLocal = cradle.at(0.45, 0)
const doorDir = new T.Vector3(Math.sin(LAYOUT.doorTurn), 0, Math.cos(LAYOUT.doorTurn))
const doorAt = treeBase.clone().addScaledVector(doorDir, tree.R * 1.15 * 0.86 + 0.5)
// 第十四轮：摇篮叶到地面的一条看得见的路。从树门旁边贴着假茎螺旋着爬上去，爬到叶子长出来的地方，再顺着叶脉走到座位。
//   原来是在树门口变小消失、在叶子上冒出来，看起来像浮在半空、没有出口
const stemTop = tree.crown.clone(), stemH = stemTop.y - treeBase.y + 0.06
const stemAt = v => new T.Vector3(T0.x + (stemTop.x - T0.x) * v * v, treeBase.y - 0.06 + v * stemH, T0.z + (stemTop.z - T0.z) * v * v)
const stemR = v => tree.R * (1 - 0.36 * v + 0.28 * Math.exp(-v * 9))
function climbPath() {
  const leafAt = u => cradle.at(u, 0).clone().multiplyScalar(cradle.grow).add(cradle.group.position)
  const B = leafAt(0.02)
  const v1 = Math.min(0.98, Math.max(0.1, (B.y - (treeBase.y - 0.06)) / stemH - 0.015))
  const top = stemAt(v1), leafAz = Math.atan2(B.x - top.x, B.z - top.z)
  const a0 = LAYOUT.doorTurn + 0.5, gap = ((leafAz - a0) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI
  const pts = [{ x: doorAt.x, y: null, z: doorAt.z, mode: 'walk' }]
  const N = 40
  for (let k = 0; k <= N; k++) {
    const s = k / N, v = 0.012 + (v1 - 0.012) * s, az = a0 + gap * s * s * (3 - 2 * s), c = stemAt(v), r = stemR(v) + 0.1
    pts.push({ x: c.x + Math.sin(az) * r, y: k ? c.y : null, z: c.z + Math.cos(az) * r, mode: k ? 'climb' : 'walk', cx: c.x, cz: c.z })
  }
  for (let u = 0.02; u <= 0.4501; u += 0.035) { const p = leafAt(Math.min(0.45, u)); pts.push({ x: p.x, y: p.y, z: p.z, mode: 'leaf' }) }
  return pts
}
const friends = makeFriends(scene, {
  climb: climbPath,
  seat: () => seatLocal.clone().multiplyScalar(cradle.grow).add(cradle.group.position),
  seatTurn: -tree.magic.find(m => m.slot === cradle.info.slot).az + Math.PI / 2 + 0.5,
  door: { x: doorAt.x, z: doorAt.z },
})
// 第十六轮：一起走的起点。神树最下一段螺旋坡出口的外面，面朝外（背后是神树）
{
  const a = LAYOUT.ramps[2].a1, r = LAYOUT.garden * 0.8
  friends.spawn = { x: T0.x + Math.sin(a) * r, z: T0.z + Math.cos(a) * r, turn: a }
}
const punch = friends.group

// 名字牌：八块地方、各家各户和十四座山
const labels = makeLabels()
// 第十二轮：名字牌不进景深和调色，画完整幅画以后再单独叠上去，放大了也是清清楚楚的字
const labelScene = new T.Scene()
labelScene.add(labels.group)
const overlay = cam => { const a = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.clearDepth(); renderer.render(labelScene, cam); renderer.autoClear = a }

// 八块地方：各有各的样子
const houses = makePlaces(grain, labels)
scene.add(houses.group)

// 中心花园：拱廊、睡莲池、雨幕、螺旋水车、亭子和花床
const centre = makeCentre(grain, treeBase)
scene.add(centre.group)
// 花果山：石峰、瀑布、山上的树和九个品种的猴子
const mountains = makeMountains(grain)
scene.add(mountains.group)
const monkeys = makeMonkeys(grain, [...mountains.monkeySpots, ...(houses.monkeySpots || [])].filter(s => Math.hypot(s.x - WINDMILL.x, s.z - WINDMILL.z) > 6))
scene.add(monkeys.group)
// 田野、桃花林、鸡和狗
const country = makeCountryside(grain)
scene.add(country.group)
const clearOfMill = s => Math.hypot(s.x - WINDMILL.x, s.z - WINDMILL.z) > 9
const carts = snackSpots(), offCarts = s => !carts.some(c => Math.hypot(c.x - s.x, c.z - s.z) < 1.5)
const oldTrees = [...centre.treeSpots, ...mountains.treeSpots, ...country.treeSpots, ...houses.treeSpots].filter(clearOfMill).filter(offCarts)
const newTrees = groveSpots(oldTrees).filter(clearOfMill).filter(offCarts)
const banks = willowSpots(oldTrees.concat(newTrees)).filter(clearOfMill).filter(offCarts)
const onBeach = s => Math.hypot(s.x - BEACH.x, s.z - BEACH.z) < 8.5
const treeSpots = [...beachPalms(), ...oldTrees.filter(t => !onBeach(t)).filter(t => Math.hypot(t.x - GROVE.maple.x, t.z - GROVE.maple.z) > GROVE.maple.clear), ...newTrees.filter(t => !onBeach(t)), ...banks]
const trees = makeTrees(grain, treeSpots)
scene.add(trees.group)

for (const l of mountains.labels) labels.add(l.text, l.sub, l.at, { size: (l.size ?? 0.55) * 1.5, near: l.near, main: l.size >= 0.8 })

// 山花、路灯、萤火虫和飘落的东西
const flora = makeFlora(grain, islandY)
scene.add(flora.group)
const lamps = makeLamps(grain, height)
scene.add(lamps.group)
const particles = makeParticles(flora.fireflySpots, treeBase)
scene.add(particles.group)
const seasonal = makeSeasons(scene)   // 四季的荷塘（第五、六轮）
const drift = makeDrift(scene)        // 全岛飘落的花瓣、叶子和雪（第六轮）
const windmill = makeWindmill(scene, grain)   // 戏水乐园旁边的超大观景风车（第六轮）

// 第七轮：脚下的世界、会演戏的猴子们、几处布景、Punch 自己走
const playRoot = document.getElementById('play')
const world = makeWorld({ solidGeometry: houses.solidGeometry, treeSpots, bumps: mountains.bumps, decks: mountains.decks,
  circles: [{ x: WINDMILL.x, z: WINDMILL.z, r: 3.6 }, { x: T0.x, z: T0.z, r: tree.R * 1.1 }] })
const bubbles = makeBubbles(document.getElementById('bubbles'))
const ui = makeUI(playRoot)
const bits = makeBits(scene)
const cast = makeCast(scene, bubbles)
const stages = makeStages({ scene, grain, cast, world, mountains, treeSpots })
const harvest = makeHarvest({ scene, grain, treeSpots, stages })   // 丰年：稻草垛、谷仓、红灯笼、青蛙
// 第八轮：坑洼的地、雨后的秋天、小吃街、荷花荡和船、灌木、更多的猴子
const bumpy = makeBumpy(scene, grain)
const autumn = makeAutumn({ scene, grain, world, bits })
const snacks = makeSnacks({ scene, grain, cast, world, spots: carts })
const lotus = makeLotus({ scene, grain, cast, world, bits })
const shrubs = makeShrubs({ scene, grain, world, treeSpots, avoid: [...carts.map(c => ({ ...c, r: 2 })), { ...GROVE.maple, r: 6 }, { x: WINDMILL.x, z: WINDMILL.z, r: 7 }, { x: stages.hearth.x, z: stages.hearth.z, r: 3.5 }] })
// 第十一轮：Punch 自己散步时，路线先绕开墙、栏杆、灯杆、树干（硬的），能绕就绕开灌木和花丛（软的）；每一步再让开路上的猴子
{
  const bush = new Map(), cell = (x, z) => Math.floor(x / 2) + '|' + Math.floor(z / 2)
  for (const s of shrubs.spots) (bush.get(cell(s.x, s.z)) || bush.set(cell(s.x, s.z), []).get(cell(s.x, s.z))).push(s)
  const soft = (x, z) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of bush.get(cell(x + a * 2, z + b * 2)) || []) if (Math.hypot(x - s.x, z - s.z) < 0.42 * s.s + 0.15) return true
    return meadowAt(x, z)?.k > 0.4
  }
  const deck = (x, z) => BRIDGES.some(B => { const ux = (B.b.x - B.a.x) / B.len, uz = (B.b.z - B.a.z) / B.len, al = (x - B.a.x) * ux + (z - B.a.z) * uz; return al > -0.3 && al < B.len + 0.3 && Math.abs((x - B.a.x) * uz - (z - B.a.z) * ux) < 0.4 })
  friends.state.fixPath = P => world.safePath(P, soft, deck)
  friends.state.groundAt = (x, z, y) => world.ground(x, z, y + 0.3)
  friends.state.free = (x, z) => {
    if (!deck(x, z) && !world.clear(x, z, 0.15)) return false
    for (const a of cast.actors) if (a.shown !== false && !a.lap && !a.ghost && Math.abs(a.x - x) < 0.6 && Math.abs(a.z - z) < 0.6 && Math.hypot(a.x - x, a.z - z) < (a.kind === 'macaque-kid' ? 0.4 : 0.48)) return false      // 两个身子半径加起来
    return true
  }
}
const beach = makeBeach({ scene, grain, cast, world, bits })   // 第十轮：沙滩乐园
const wetland = makeWetland({ scene, grain, world, bits })      // 第十轮：候鸟湿地
const meadows = makeMeadows({ scene, grain, islandY, world })
const herd = makeHerd({ scene, grain, cast, world, bits })
const FAR = new T.Vector3(1e6, 0, 1e6)
harvest.circles.forEach(c => world.addCircle({ ...c, on: () => harvest.gold.visible }))
const sound = makeSound()
const troop = makeTroop(cast, world)       // Punch 的同类：几家日本猕猴
const skydome = makeSkyDome(scene)
const player = makePlayer({ scene, dom: renderer.domElement, friends, world, ui, bubbles, bits, grain })
const me = player.me
// 第九轮：云、天气、鸟、蝴蝶、救生衣和泳圈、海湾里能潜水的地方
world.pools.push(...houses.pools)
const weather = makeWeather({ scene, world })
const skyClouds = makeClouds(scene)
const birds = makeBirds({ scene, world, treeSpots, bubbles, centre: { x: 0, y: treeBase.y, z: 0 } })
const butterflies = makeButterflies({ scene, world, flowers: meadows.heads })
const reef = makeReef({ scene, grain, world })
const gear = makeGear({ scene, friends, me, bits })
bits.camera = player.camera
const shelter = makeShelter({ scene, world, treeSpots, cast, herd, gear, dry: [...beach.dry, wetland.dry, { x: T0.x, z: T0.z, r: 3, top: treeBase.y + 2.2, what: '神树' }] })   // 第十轮：躲雨
// 第九轮：灯杆、柱子、栏杆、水边的石头、小摊这些也印进「走不过去」的格子；鸡和狗按真正的地面重新站好
{
  const solidOf = g => { const L = []; g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material.userData && o.material.userData.grainKind === 'walls') L.push(o) }); return L }
  const boats = new Set([...waters.boatMeshes, lotus.boat.mesh]), still = L => L.filter(m => !boats.has(m)), hedge = []
  centre.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material.userData && o.material.userData.grainKind === 'leaf') hedge.push(o) })
  world.addSolids([...still([centre, lamps, waters, country].flatMap(s => solidOf(s.group))), ...beach.solids, ...wetland.solids, ...hedge])
  // 第十轮：系在码头的船、木筏、桥桩在水里也挡路；房子、亭子、小摊占的地方给镜头和降落用
  waters.boatMeshes.forEach((m, i) => { m.position.y = waters.boats[i].y ?? m.position.y }); scene.updateMatrixWorld(true)
  world.addWet([...waters.boatMeshes, reef.raft.mesh, ...still([waters, centre].flatMap(s => solidOf(s.group)))])
  const skip = new Set([island.group, windmill.group, lotus.boat.mesh, ...waters.boatMeshes, ...magic.leaves.map(l => l.group), ...houses.swings]), airy = []
  const walk = o => { if (skip.has(o)) return; if (o.isMesh && !o.isInstancedMesh && o.material.userData && o.material.userData.grainKind === 'walls') airy.push(o); o.children.forEach(walk) }
  walk(scene); world.addAir(airy); world.addAir(hedge)
  // 第十二轮：没在树表里登记的树（樱花林、山上的几棵）树干也挡路；滑长滑梯的管子贴着地面绕，也挡路（滑梯口和滑梯出口各留一小段，能走上去，滑下来也能走开）
  const m4 = new T.Matrix4(), tp = new T.Vector3(), tq = new T.Quaternion(), ts = new T.Vector3()
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true }
  scene.traverse(o => {
    if (!o.isInstancedMesh || !o.material || !o.material.userData || o.material.userData.grainKind !== 'bark') return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); m4.decompose(tp, tq, ts)
      if (Math.abs(tp.x) > 125 || Math.abs(tp.z) > 125 || world.blocked(tp.x, tp.z)) continue
      world.addCircle({ x: tp.x, z: tp.z, r: Math.min(0.4, 0.2 * ts.x), on: () => shown(o) })
    }
  })
  // 一棵一棵摆的植物（庄稼、香蒲、灌木、高草、矮树的下层叶子）：走过时往两边分开（着色器在 kit/grain.js 的 USE_BEND）
  const bent = new Set()
  scene.traverse(o => { const M = o.material; if (o.isInstancedMesh && M && !Array.isArray(M) && M.userData && M.userData.grainKind === 'leaf' && !bent.has(M)) { bent.add(M); M.defines = { ...(M.defines || {}), USE_BEND: '' }; M.needsUpdate = true } })
  for (const sl of mountains.slides) for (let t = 0.07; t <= 0.92; t += 0.015) { const c = sl.curve.getPointAt(t); world.addCircle({ x: c.x, z: c.z, r: 0.3 }) }
}
const barn = country.stand(world)
const smalls = [...herd.small, ...monkeys.spots]
// 坐在河里、湖里的挪到最近的岸上；坐在坡上的按高的那一侧坐，不陷进土里（第十轮）
for (const s of monkeys.spots) {
  const w = world.water(s.x, s.z); if (w === null || s.y > w - 0.04 || s.y < w - 1.5) continue
  for (let k = 1; k < 400; k++) { const a = k * 2.39996, r = 0.25 * Math.sqrt(k), x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, g = world.ground(x, z, s.y + 1.5), v = world.water(x, z); if ((v === null || g > v + 0.02) && !world.blocked(x, z) && !monkeys.spots.some(o => o !== s && Math.hypot(o.x - x, o.z - z) < 0.45)) { s.x = x; s.z = z; s.y = g; break } }
}
for (const s of monkeys.spots) { const g = world.ground(s.x, s.z, s.y + 0.5); if (Math.abs(g - s.y) < 0.5) s.y = Math.max(g, ...[[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].map(([a, b]) => { const h = world.ground(s.x + a, s.z + b, s.y + 0.5); return h - g < 0.3 ? g + (h - g) * 0.8 : g })) }
// 第十六轮：神树螺旋坡的两个口各立一座花拱门、两盏灯笼。以前坡口没有任何记号，找不到从神树下来的路
{
  const lampMat = new T.MeshBasicMaterial({ color: 0xffd38a }), wood = new T.MeshLambertMaterial({ color: 0x8a5a34 })
  const petal = [0xf6a7c1, 0x6f9a3e, 0xfff1d6, 0x5d8a34, 0xffc861].map(c => new T.MeshLambertMaterial({ color: c }))
  const dot = new T.SphereGeometry(0.032, 7, 5), post = new T.CylinderGeometry(0.045, 0.055, 1, 8), lamp = new T.BoxGeometry(0.13, 0.17, 0.13)
  const arch = (a, r0, r1, y0) => {
    const gr = new T.Group(), half = (r1 - r0) / 2 + 0.12, H = 1.05, rm = (r0 + r1) / 2
    const x = T0.x + Math.sin(a) * rm, z = T0.z + Math.cos(a) * rm, y = Math.max(y0, world.ground(x, z, y0 + 0.5))
    gr.position.set(x, y, z); gr.rotation.y = a - Math.PI / 2
    for (const s of [-1, 1]) {
      const p = new T.Mesh(post, wood); p.scale.y = H; p.position.set(s * half, H / 2, 0); gr.add(p)
      const l = new T.Mesh(lamp, lampMat); l.position.set(s * (half + 0.12), H * 0.62, 0); gr.add(l)
      const hook = new T.Mesh(post, wood); hook.scale.set(0.5, 0.14, 0.5); hook.rotation.z = Math.PI / 2; hook.position.set(s * (half + 0.06), H * 0.74, 0); gr.add(hook)
    }
    const top = new T.Mesh(new T.TorusGeometry(half, 0.05, 6, 20, Math.PI), wood); top.position.y = H; gr.add(top)
    // 拱上缠一圈小花和叶子（以前的花球太大，像圣诞挂球）
    for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI, k = (i * 0.618) % 1, f = new T.Mesh(dot, petal[i % 5]); f.position.set(Math.cos(t) * (half + (k - 0.5) * 0.06), H + Math.sin(t) * (half + (k - 0.5) * 0.06), (k - 0.5) * 0.1); f.scale.setScalar(0.7 + 0.6 * k); gr.add(f) }
    gr.traverse(o => { if (o.isMesh) o.castShadow = true })
    scene.add(gr)
    for (const s of [-1, 1]) world.addCircle({ x: x + Math.cos(gr.rotation.y) * s * half, z: z - Math.sin(gr.rotation.y) * s * half, r: 0.08 })
  }
  const top = LAYOUT.ramps[0], low = LAYOUT.ramps[2]
  arch(top.a0 + 0.06, top.r0, top.r1, top.y0)
  arch(low.a1 - 0.06, low.r0, low.r1, low.y1)
}
cast.env.world = world
// 第十三轮：生命感要知道的几件事。Punch 的头在哪（别的猴子会看他）；Punch 想看什么；他是不是站在地上
{
  const head = new T.Vector3(), seen = [0, 1, 2, 3].map(() => new T.Vector3()), oranHead = new T.Vector3(), lens = new T.Vector3()
  const pick = []
  cast.env.punch = () => { const S = friends.state; if (!S.ready || !punch.visible || S.where === 'flying') return null; const h = S.punch.root.getObjectByName('head'); return h ? h.getWorldPosition(head) : null }
  friends.state.interest = () => {
    const S = friends.state, out = [], p = punch.position
    pick.length = 0
    for (const a of cast.actors) if (a.ready && a.root.visible) { const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < 5) pick.push([d, a]) }
    pick.sort((a, b) => a[0] - b[0])
    pick.slice(0, 3).forEach(([d, a], i) => { a.root.getWorldPosition(seen[i]); seen[i].y += a.tall() * 0.8; out.push({ p: seen[i], w: d < 2 ? 1.6 : 0.9, tilt: a.kid ? 0.2 : 0 }) })
    const oh = S.oran.root.getObjectByName('head')
    if (oh && S.oran.root.visible) { oh.getWorldPosition(oranHead); out.push({ p: oranHead, w: 0.7, tilt: 0.25 }) }
    if (me.on && me.speed < 0.1 && !me.act) { lens.copy(player.camera.position); out.push({ p: lens, w: 0.35, tilt: 0.3 }) }
    return out
  }
  friends.state.lifeHint = () => ({ grounded: me.on && !me.air && !me.swim && !me.ride && !me.act, still: me.on && me.act ? 0.5 : 0 })
}
{ const P = new T.Vector3(); cast.env.seen = A => { if (!me.on) return camera.zoom > 1.2; P.set(A.x, A.y + 0.3, A.z).project(player.camera); return P.z < 1 && Math.abs(P.x) < 1.15 && Math.abs(P.y) < 1.2 } }
friends.state.sky = world

/** 身边的猴子、小鸡小狗占多大地方：Punch 走到跟前会停住或绕开，不会从它们身上穿过去。 */
function feelBodies() {
  const L = []
  const near = (x, z) => Math.abs(x - me.x) < 4 && Math.abs(z - me.z) < 4
  for (const a of cast.actors) if (a.shown !== false && !a.lap && !a.ghost && near(a.x, a.z) && Math.abs(a.y - me.y) < 0.8) L.push({ x: a.x, z: a.z, r: a.kind === 'macaque-kid' ? 0.24 : 0.32 })
  for (const s of smalls) if (!s.held && near(s.x, s.z) && Math.abs(s.y - me.y) < 0.8) L.push({ x: s.x, z: s.z, r: 0.27 })
  for (const a of barn) for (const s of a.list) if (near(s.x, s.z) && Math.abs(s.y - me.y) < 0.6) L.push({ x: s.x, z: s.z, r: a.peck ? 0.16 : 0.24 })
  // 乌篷船和小帆船：沿着船身一串圆，游过来会贴着船边滑开
  const hull = (x, z, a, r, n, half, side) => { if (near(x, z)) for (let i = 0; i < n; i++) { const o = (i / (n - 1) * 2 - 1) * half; L.push({ x: x + Math.sin(a) * o, z: z + Math.cos(a) * o, r: side - Math.abs(o) * 0.12 }) } }
  if (me.y < LAYOUT.sea + 0.35 && !me.ride) { const B = lotus.boat; hull(B.x, B.z, B.turn, 1, 9, 1.45, 0.72); for (const b of waters.boats) hull(b.x, b.z, b.turn, 1, 7, 1.15, 0.66); for (const f of beach.floats) if (near(f.m.position.x, f.m.position.z)) L.push({ x: f.m.position.x, z: f.m.position.z, r: f.r + 0.2 }) }
  me.bodies = L
}

// 时间和四季
const clock = new Clock({ month: 4, day: 5, hour: 7.5 })
let night = 0, season = null
const sunDir = new T.Vector3(0, 1, 0), was = { x: 0, z: 0 }
function setSeason(key) {
  season = key
  const S = SEASONS[key]
  island.recolor(key)
  island.tuftMat.color.set(S.tuft)
  stage.tuftMat.color.set(S.tuft).lerp(new T.Color(0xffffff), 0.5)
  flora.setSeason(key)
  trees.glow(key === 'autumn' ? 0x70400a : 0x000000, 0.28)
  trees.setSeason(key)
  country.setSeason(key); bumpy.setSeason(key); shrubs.setSeason(key); meadows.setSeason(key)
  grain.snow.value = S.snow
  houses.setStarBoost(key === 'winter' ? 1.5 : 1)   // 冬天夜里星星格外亮
}
function applyLight() {
  const L = lightAt(clock.hour), cast0 = weather.overcast
  hemi.color.copy(L.sky); hemi.groundColor.copy(L.ground); hemi.intensity = L.hemi
  sun.color.copy(L.sun); sun.intensity = L.sunI
  const M = MOOD[season] || MOOD.spring, day = 1 - L.night
  sun.color.lerp(moodColor.set(M.sun), M.sunK * day); sun.intensity *= 1 + (M.sunMul - 1) * day
  hemi.intensity *= 1 + (M.hemiMul - 1) * day
  // 阴天：太阳藏起来，天光变灰变匀
  sun.intensity *= 1 - 0.72 * cast0; hemi.color.lerp(moodColor.set(0xb4bec8), 0.6 * cast0 * day); hemi.intensity *= 1 + 0.12 * cast0
  // 第十轮：闪电亮一下；夏天正午的太阳更烈
  if (weather.pour > 0.01) { hemi.intensity *= 1 - 0.4 * weather.pour * day; sun.intensity *= 1 - 0.5 * weather.pour; hemi.color.lerp(moodColor.set(0x8fa4c0), 0.4 * weather.pour) }   // 暴雨压下来，天色发蓝发暗
  hemi.intensity *= 1 + 1.5 * weather.flash; if (weather.heat > 0.01) { sun.intensity *= 1 + 0.16 * weather.heat; sun.color.lerp(moodColor.set(0xfff0c8), 0.4 * weather.heat) }
  // 影子只在看着的地方画：太阳跟着镜头的目标走，影子的范围随远近变
  const reach = me.on ? 17 : clamp(1.5 * VIEW / camera.zoom, 22, 150)
  // 站在地上看时影子要贴着脚；俯看时给大一点的偏移，免得地面起条纹
  sun.shadow.bias = me.on ? -0.00012 : -0.0008
  const sc = sun.shadow.camera
  if (Math.abs(sc.right - reach) > 0.5) { sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.updateProjectionMatrix() }
  sun.target.position.copy(controls.target)
  const dir = lightDirection(clock.hour, L.night)
  dir.y *= 1 + (M.low - 1) * day; dir.normalize()
  {
    // 影子图的格子对齐着挪（第十轮）：跑起来的时候影子的边不再闪
    const cell = reach * 2 / 4096, R = moodV.set(dir.z, 0, -dir.x).normalize(), U = moodU.crossVectors(dir, R), c = controls.target, r = c.dot(R), u = c.dot(U)
    sun.target.position.addScaledVector(R, Math.round(r / cell) * cell - r).addScaledVector(U, Math.round(u / cell) * cell - u)
  }
  sun.position.copy(dir).multiplyScalar(180).add(sun.target.position)
  if (sky) sky.update(0, L)
  fill.color.copy(L.fill); fill.intensity = L.fillI
  // 雪地的影子（第五轮）：冬天，或者镜头看着抱抱雪坡时，天光偏淡紫和天蓝，影子就是淡紫天蓝的，不是灰黑
  {
    const sp = PLACES.find(p => p.id === 'snow')
    const k = Math.max(season === 'winter' ? 0.8 : 0, smooth(34, 14, Math.hypot(controls.target.x - sp.x, controls.target.z - sp.z)))
    if (k > 0) {
      hemi.color.lerp(SNOW_SKY, 0.45 * k); hemi.groundColor.lerp(SNOW_GROUND, 0.6 * k); hemi.intensity *= 1 + 0.25 * k
      fill.color.lerp(SNOW_SKY, 0.5 * k)
    }
  }
  L.bg.lerp(moodColor.set(M.bg), M.bgK * day).lerp(moodColor.set(0x8d9aa6).multiplyScalar(1 - 0.75 * L.night), 0.62 * cast0)
  if (weather.pour > 0.01) L.bg.lerp(moodColor.set(0x5c6b80).multiplyScalar(1 - 0.75 * L.night), 0.62 * weather.pour)
  if (weather.flash > 0.01) L.bg.lerp(moodColor.set(0xdcdcf6), 0.5 * weather.flash)
  if (me.on && me.diving) {   // 水下：蓝绿色的光，远处融进海水里
    L.bg.set(0x1c86a4).multiplyScalar(1 - 0.6 * L.night); sun.intensity *= 0.62; sun.color.lerp(moodColor.set(0xa8f0f0), 0.5)
    hemi.color.lerp(moodColor.set(0x7fe0ec), 0.7); hemi.groundColor.lerp(moodColor.set(0x3a90a0), 0.6); hemi.intensity *= 0.85
  }
  scene.background = L.bg
  document.body.style.background = '#' + L.bg.getHexString()
  night = L.night
  sunDir.copy(dir); grain.sky.copy(L.bg)
  if (me.on) { scene.fog.color.copy(L.bg); scene.fog.near = me.diving ? 1 : 45 - 33 * weather.rain; scene.fog.far = me.diving ? 13 : 420 - 260 * weather.rain } else { scene.fog.near = 1e6; scene.fog.far = 2e6 }
  skydome.update(me.on && !me.diving, player.camera, L, dir, season, clock.hour, cast0, seconds)
  if (clock.season !== season) setSeason(clock.season)
}
let sky = null, flight = null, tour = null, following = false, seconds = 0, wasUnder = false, picked = null, pickedAt = null, marked = ''
applyLight()
sky = makeSkyAndHoly(scene, island.orbs, treeBase)

// 镜头后期
// 第四轮：暗角轻一点、中间调亮一点、偏暖一点，整体更明媚
const lens = makeLens(renderer, scene, camera, { look: { edgeFrom: 0.42, edgeTo: 0.95, focusFrom: 0.5, vignette: 0.2, midBoost: 0.17, saturation: 1.08, warmth: [1.09, 1.05, 1.02], glowWide: 0.46 } })
const clouds = cloudTexture(rng('clouds'))

function resize() {
  const w = window.innerWidth, h = window.innerHeight, aspect = w / h
  camera.left = -VIEW * aspect; camera.right = VIEW * aspect
  camera.top = VIEW; camera.bottom = -VIEW
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
  player.resize(w, h)
}
window.addEventListener('resize', resize)
resize()

const clockLabel = document.getElementById('clock')
const hourInput = document.getElementById('hour')
/** 这一季过了几成：刚入秋是 0，快入冬是 1。 */
const lateness = () => ((clock.dayOfYear - { spring: 30, summer: 120, autumn: 210, winter: 300 }[season] + 360) % 360) / 90
// 第十轮：耳朵边有什么。四分之一秒看一次周围，声音慢慢跟过去；脚步每走一步响一下，踩着什么就是什么声
const ear = { river: 0, lake: 0, sea: 0, trees: 0, houses: 0, marsh: 0, high: 0, fall: 0, field: 0, fire: 0, warm: 0 }, foot = { x: 0, z: 0, d: 0 }; let earNext = 0
function hear(dt) {
  const p = controls.target, far = me.on ? 1 : Math.min(1, 0.35 * camera.zoom), close = (d, r) => Math.max(0, 1 - Math.max(0, d) / r) * far
  if ((earNext -= dt) < 0) {
    earNext = 0.25; const r = Math.hypot(p.x, p.z), H = stages.hearth
    ear.river = close(riverDist(p.x, p.z), 9); ear.lake = close(Math.max(0, lakeDist(p.x, p.z).d), 14); ear.sea = close(coastR(p.x, p.z) - r, 17); ear.marsh = close(Math.hypot(p.x - WETLAND.x, p.z - WETLAND.z) - WETLAND.size, 9)
    ear.trees = Math.min(1, shelter.trees(p.x, p.z, me.on ? 6 : 10) / 7) * (me.on ? 1 : 0.7); ear.high = Math.min(1, Math.max(0, p.y - 2) / 9); ear.houses = close(Math.min(...PLACES.filter(q => /village|food|school/.test(q.id)).map(q => Math.hypot(p.x - q.x, p.z - q.z) - q.size * 0.6)), 8)
    ear.field = Math.max(...FIELDS.map(F => close(Math.hypot(p.x - F.x, p.z - F.z), 22))); ear.fall = close(Math.hypot(p.x - stages.feast.center.x, p.z - stages.feast.center.z), 24); ear.fire = H.shown ? close(Math.hypot(p.x - H.x, p.z - H.z), 9) : 0
    ear.warm = Math.max(ear.fire, season === 'winter' && shelter.now && shelter.now.what === '屋檐' ? 0.6 * ear.houses : 0)
  }
  sound.update(dt, { season, night, hour: clock.hour, late: lateness(), on: me.on, rain: weather.rain, pour: weather.pour, kind: weather.kind, gust: weather.gust, damp: weather.wetness, covered: !!shelter.now, under: me.diving, ...ear })
  if (me.on && !me.air && !me.swim && !me.ride && !me.flying()) {
    foot.d += Math.min(0.2, Math.hypot(me.x - foot.x, me.z - foot.z))
    if (foot.d > (me.clip === 'run' ? 0.42 : 0.26)) { foot.d = 0; const deck = me.y > world.ground(me.x, me.z, -1e9) + 0.06, w = world.water(me.x, me.z), sand = Math.hypot(me.x, me.z) > coastR(me.x, me.z) - 6 || Math.hypot(me.x - BEACH.x, me.z - BEACH.z) < BEACH.size; sound.step(deck ? 'wood' : w !== null && me.y < w ? 'wet' : me.snow ? 'snow' : pathDist(me.x, me.z) < 0.7 ? 'stone' : sand ? 'sand' : season === 'autumn' ? 'leaf' : 'grass') }
  }
  foot.x = me.x; foot.z = me.z
}
function step(dt) {
  seconds += dt
  me.hour = clock.hour; shelter.update(dt, weather, me, season)
  weather.update(dt, season, night, me, controls.target, sunDir, camera.zoom)
  clock.advance(dt)
  applyLight()
  wind.time.value = seconds
  // 第三人称时，光点的大小按离镜头 REF 的地方算（points.js 里再按远近缩放）
  const pixelsPerUnit = me.on ? player.ppu() : (innerHeight / 2) / (VIEW / camera.zoom)
  particles.update(dt, night, season, pixelsPerUnit, controls.target)
  seasonal.update(dt, night, season, pixelsPerUnit, controls.target)
  drift.update(dt, night, season, pixelsPerUnit, renderer.getPixelRatio())
  windmill.update(dt)
  sky.update(dt, lightAt(clock.hour))
  fly(dt)
  runTour(dt)
  lamps.setNight(night, pixelsPerUnit)
  centre.update(dt, night, clock.hour, pixelsPerUnit)
  mountains.update(dt, night, pixelsPerUnit)
  waters.update(dt, night, lightAt(clock.hour).sky, 0.22 * weather.overcast + 0.3 * weather.pour * (1 - 0.6 * night) + 0.36 * night)
  country.update(dt, night)
  monkeys.update(dt, controls.target, me.on ? 45 : 40 / camera.zoom + 20)
  labels.update(camera.zoom, night, me.on ? player.camera : null, controls.target)
  flora.setNight(night); trees.setNight(night)
  magic.update(dt, night)
  door.update(night)
  friends.update(dt, night, clock.hour)
  troop.update(dt, night, me)
  stages.update(dt, night, season, clock.hour)
  acts.update(dt, season, night, clock.hour)
  cast.update(dt, controls.target, me.on ? 78 : 45 / camera.zoom + 30)
  // 镜头钻进了谁的身子里才不画它（第十轮：原来离镜头一米多就不画，看起来像闪退）
  if (me.on) for (const a of cast.actors) if (a.ready && a.root.visible && Math.hypot(a.x - player.camera.position.x, a.y + 0.35 * a.scale - player.camera.position.y, a.z - player.camera.position.z) < 0.42) a.root.visible = false
  bits.update(dt)
  if (me.on) feelBodies()
  {
    autumn.update(dt, night, season, clock.hour, pixelsPerUnit, me, controls.target, weather)
    skyClouds.update(dt, weather.overcast, me.on ? player.camera : camera, me.on, lightAt(clock.hour), sunDir, weather.gust, weather.pour, weather.flash)
    skyClouds.mesh.visible &&= !me.diving
    birds.update(dt, night, season, weather.rain, controls.target, me.on ? me : null, me.on ? 48 : 34 / camera.zoom + 20)
    butterflies.update(dt, night, season, weather.rain, controls.target)
    if (me.diving !== wasUnder) { wasUnder = me.diving; scene.traverse(o => { if (o.name === 'mist') o.layers.set(me.diving ? 31 : 0) }) }
    cast.group.visible = herd.group.visible = !me.diving       // 潜水时水面上的猴子不画，不然只看得见半截身子
    gear.update(dt, weather.rain, night); reef.update(dt, me, player.camera, night)
    grain.wet.value = weather.wetness; if (me.on) grain.me.set(me.x, me.y, me.z, 1); else grain.me.set(punch.position.x, punch.position.y, punch.position.z, friends.state.where === 'walking' || friends.state.where === 'flying' ? 1 : 0.7)      // 自己散步时花草也从他身边分开; grain.pals.forEach((v, i) => { const p = herd.pals[i]; if (p && p.root && p.root.visible) v.set(p.x, p.y, p.z, 1); else v.w = 0 })
    snacks.update(dt, night, season, pixelsPerUnit)
    lotus.update(dt, night, season, controls.target, me)
    const p = punch.position, v = Math.hypot(p.x - was.x, p.z - was.z) / Math.max(dt, 1e-3); was.x = p.x; was.z = p.z
    const there = !['leaf', 'flying', 'climbing'].includes(friends.state.where)
    herd.with = there
    herd.update(dt, night, herd.stay || (me.on ? me : { x: p.x, z: p.z, turn: punch.rotation.y, speed: v > 8 ? 0 : v }), me.on && there ? me : null, me.on && !!me.act && !me.steer, controls.target, me.on ? 42 : 34 / camera.zoom + 16)
    houses.setStarNear(me.on)
  }
  harvest.update(dt, night, season, pixelsPerUnit, me.on ? punch.position : FAR)
  {
    hear(dt)
  }
  beach.update(dt, night, season, weather.rain, me); wetland.update(dt, night, season, me, controls.target, pixelsPerUnit)
  ui.update(dt)
  houses.update(dt, night, pixelsPerUnit)
  if (me.on) {
    mapView.update(dt); player.follow(dt)
    controls.target.copy(punch.position)          // 影子、蝴蝶、近处的猴子都跟着 Punch
    bubbles.update(dt, player.camera, innerWidth, innerHeight, 16)
  } else {
    follow()
    // 拉远了能绕到岛的下面往上看；拉近时停在地平线，免得钻进土里（第八轮）
    mapView.update(dt)
    controls.maxPolarAngle = Math.PI / 2 - 0.04 + 1.0 * smooth(0.42, 0.2, camera.zoom)
    controls.update(dt)
    bubbles.update(dt, camera, innerWidth, innerHeight, camera.zoom > 2.2 ? 1e9 : 0)
  }
  findPunch(dt)
  clockLabel.textContent = `${SEASONS[season].name} · ${clock.label()}`
  markButtons()
  if (document.activeElement !== hourInput) hourInput.value = clock.hour
}
function draw() {
  // 镜头后期按 camera.top 算景深和遮蔽的尺度；缩放以后真正的半高是 top / zoom
  const M0 = MOOD[season] || MOOD.spring
  if (me.on) {
    // 第三人称：虚化收得很轻，远景看得清
    player.camera.top = 5
    lens({ camera: player.camera, night, blur: 0.3, weather: me.diving ? null : { clouds, seconds, overcast: weather.overcast, heat: weather.heat }, grade: { sat: M0.sat * (1 - 0.12 * weather.overcast), tint: M0.tint } })
    overlay(player.camera)
    return
  }
  const top = camera.top
  camera.top = VIEW / camera.zoom
  const M = M0
  lens({ night, weather: { clouds, seconds, overcast: weather.overcast }, grade: { sat: M.sat * (1 - 0.12 * weather.overcast), tint: M.tint } })
  camera.top = top
  overlay(camera)
}

// ---------- 自己带 Punch 走 ----------
const acts = makeActs({ scene, me, ui, bits, world, stages, troop, mountains, windmill, houses, treeSpots, bubbles, clock, cast, herd, smalls, gear, reef, weather,
  more: act => {
    const L = [makeSeasonPlay({ me, ui, bits, world, clock, autumn, lotus, snacks, herd, act, scene }), beachPlay({ beach, me, ui, bits, world, act, herd, scene }), wetlandPlay({ wet: wetland, me, ui, bits, world, act, herd, clock }),
      rainPlay({ shelter, gear, weather, me, ui, world, act, herd, sound }), summerPlay({ me, ui, bits, world, act, herd, scene, shelter, treeSpots, sound, glow: glowTexture() })]
    L.unshift(L.splice(3, 1)[0])      // 下雨时「躲雨」排在最前面
    return { offers: at => L.flatMap(p => p.offers(at)), trips: L.flatMap(p => p.trips), sync: (...a) => L.forEach(p => p.sync(...a, lateness())) }
  },
  setSeason: key => { clock.jumpToSeason(key); applyLight() } })
document.querySelectorAll('[data-sky]').forEach(b => b.addEventListener('click', () => { weather.set(b.dataset.sky); document.querySelectorAll('[data-sky]').forEach(x => x.classList.toggle('on', x === b)) }))
weather.eye = () => player.cam.yaw
weather.onFlash = km => { sound.thunder(km); if (me.on && !me.act && Math.random() < 0.4) me.say(pickOne(['奥兰别怕，我抱着你。', '天上在搬家具。', '好亮！一、二、三……']), 3) }
wetland.look(() => me.on ? player.camera.position : me)
wetland.call = kind => sound.play(kind === 'crane' ? 'crane' : 'geese', me.on ? 1 : 0.6)
const pickOne = a => a[Math.floor(Math.random() * a.length)]
weather.onPhase = p => { if (!me.on || me.act || season === 'winter') return; if (p === 'cloudy') me.say('天暗下来了，要下雨啦。', 3); if (p === 'rain') me.say('下雨啦！奥兰，躲到叶子底下来。', 3.2) }
weather.onClear = () => { if (season === 'summer' || season === 'spring') sound.frogs(season === 'summer' ? 55 : 14); if (!me.on) return; if (!me.act) { ui.toast('雨停了。空山新雨后', 3.5); me.say('雨停了！你看，有彩虹！', 3.5) } }
const before = { zoom: 1 }
me.onPace = run => { const b = document.getElementById('do-pace'); b.classList.toggle('fast', run); b.querySelector('span').textContent = run ? '跑步中' : '散步中' }
me.onFrogs = () => sound.frogs()
document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => { sound.set(b.dataset.sound === 'on'); document.querySelectorAll('[data-sound]').forEach(x => x.classList.toggle('on', x === b)) }))
function startPlay() {
  setFollow(false); flight = null; tour = null
  if (!player.me.enter()) { show('等一下', 'Punch 还没醒，过几秒再点。', '#ffd38a'); return }
  before.zoom = camera.zoom
  punch.visible = true; controls.enabled = false; camera.zoom = 3
  card.classList.remove('open')
  document.body.classList.add('playing')
  ui.toast('你和 Punch 一起走。WASD 或摇杆走路，拖动画面转头看', 6)
  starApply()
}
me.onLeave = () => {
  document.body.classList.remove('playing', 'peek')
  controls.enabled = true
  camera.zoom = Math.max(2.4, before.zoom); camera.updateProjectionMatrix()
  const dir = new T.Vector3(0, 0, DIST).applyAxisAngle(new T.Vector3(1, 0, 0), -0.55).applyAxisAngle(new T.Vector3(0, 1, 0), player.cam.yaw)
  controls.target.copy(punch.position); camera.position.copy(controls.target).add(dir)
  starApply()
}
document.getElementById('start-play').addEventListener('click', startPlay)
// 第十六轮：面板默认收起；点「更多」展开，记住你的选择
{
  const fb = document.getElementById('fold'), key = 'punch-panel-open'
  const set = open => { document.body.classList.toggle('folded', !open); fb.setAttribute('aria-expanded', open); fb.textContent = open ? '收起 ▴' : '更多：时间、天气、去哪里 ▾'; try { localStorage.setItem(key, open ? '1' : '') } catch {} }
  let open0 = false; try { open0 = !!localStorage.getItem(key) } catch {}
  set(open0)
  fb.addEventListener('click', () => set(document.body.classList.contains('folded')))
}
document.getElementById('leave-play').addEventListener('click', () => me.leave())
document.getElementById('peek').addEventListener('click', () => document.body.classList.toggle('peek'))
for (const [id, f] of [['spot', () => me.spot()], ['no', me.sayNo], ['temper', me.temper], ['fight', () => me.onPlayFight()], ['oran', me.switchOran], ['sit', me.sitDown], ['pace', () => me.setPace(!me.running)]]) document.getElementById('do-' + id).addEventListener('click', () => f())
// 跳的按钮：按下就跳，按住跳得高，轻点一下是小跳（第十一轮）
{ const jb = document.getElementById('do-jump'); jb.addEventListener('pointerdown', e => { e.preventDefault(); try { jb.setPointerCapture(e.pointerId) } catch {} me.jump() }); for (const k of ['pointerup', 'pointercancel']) jb.addEventListener(k, () => me.jumpUp()) }
const tripList = document.getElementById('trips')
for (const [name, end, only] of acts.trips) {
  const b = document.createElement('button')
  b.textContent = name
  b.addEventListener('click', () => {
    document.getElementById('trip-box').open = false
    if (only && season !== only) { clock.jumpToSeason(only); applyLight(); ui.toast({ winter: '下雪了', autumn: '下了一场秋雨', summer: '夏天到了' }[only], 2.5) }
    me.cloudTo(end, name)
  })
  tripList.append(b)
}

// 俯看全岛时的移动、转动、缩放，和能搬家的摇杆（第十轮）
const mapView = makeMapView({ camera, controls, stick: ui.stick, ground: (x, z) => world.ground(x, z, 1e9), playing: () => me.on,
  dist: k => { player.cam.dist = Math.max(1.1, Math.min(14, player.cam.dist * k)); if (me.shot) me.shot.dist = player.cam.dist },
  onTouch: () => { if (me.on) return; mapView.free = true; tour = null; flight = null; if (following) setFollow(false); if (controls.autoRotate) spinTo(false) } })

let last = performance.now()
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  step(dt)
  draw()
})
// 测试用：预览窗格隐藏时直接推进和出图
window.__garden = { mountains, sound, shelter, wetland, beach, barn, grain, weather, skyClouds, birds, butterflies, gear, reef, renderer, meadows, herd, autumn, snacks, lotus, shrubs, labels, GROVE, island, player, me, acts, ui, world, stages, cast, bubbles, scene, goTo, friends, troop, houses, setFollow, step, draw, clock, camera, controls, magic, choose: id => choose(id) }

// 界面：钟点滑块、快慢、四季
hourInput.addEventListener('input', () => { clock.setHour(Number(hourInput.value)); applyLight() })
document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b))
  clock.speed = SPEEDS[b.dataset.speed]
}))
document.querySelectorAll('[data-season]').forEach(b => b.addEventListener('click', () => {
  clock.jumpToSeason(b.dataset.season); applyLight()
}))
const spin = document.getElementById('spin')
const spinStop = document.getElementById('spin-stop')
const spinTo = on => { controls.autoRotate = on; spin.classList.toggle('on', on); spin.textContent = on ? '自己慢慢转' : '停着'; spinStop.textContent = on ? '⏸' : '▶'; spinStop.setAttribute('aria-label', on ? '停止转动' : '自己慢慢转'); spinStop.title = on ? '停止转动' : '自己慢慢转' }
spin.addEventListener('click', () => spinTo(!controls.autoRotate))
// 第十二轮：右上角转动按钮旁边的停止键：转着就停下，停着就接着慢慢转
spinStop.addEventListener('click', () => { spinTo(!controls.autoRotate); mapView.stopTurn() })
const pb = document.getElementById('punch')
pb.addEventListener('click', () => { punch.visible = !punch.visible; pb.classList.toggle('on', punch.visible) })

// 神奇叶子：点叶子（或下面的名字）它就从根上长大，再点一次缩回去
const card = document.getElementById('card')
const list = document.getElementById('leaves')
for (const info of MAGIC_LEAVES) {
  const b = document.createElement('button')
  b.textContent = info.name
  b.dataset.leaf = info.id
  b.style.setProperty('--glow', '#' + new T.Color(info.glow).getHexString())
  b.className = 'leaf'
  b.addEventListener('click', () => choose(info.id))
  list.appendChild(b)
}
function show(title, text, color) {
  card.querySelector('h2').textContent = title
  card.querySelector('p').textContent = text
  card.style.setProperty('--glow', color)
  card.classList.add('open')
}
function choose(id) {
  let opened = null
  for (const L of magic.leaves) {
    const me = L.info.id === id
    L.target = me && L.target === 1 ? 1.8 : 1
    if (me && L.target > 1) opened = L
  }
  document.querySelectorAll('button.leaf').forEach(b => b.classList.toggle('on', opened && b.dataset.leaf === opened.info.id))
  if (opened) show(opened.info.name, opened.info.text, '#' + new T.Color(opened.info.glow).getHexString())
  else card.classList.remove('open')
}
const ray = new T.Raycaster(), pointer = new T.Vector2()
let downAt = null
renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY] })
renderer.domElement.addEventListener('pointerup', e => {
  if (me.on || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return
  pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  ray.setFromCamera(pointer, camera)
  const targets = [door.light, ...magic.leaves.map(l => l.group.children[0])]
  const hit = ray.intersectObjects(targets)[0]
  if (!hit) return
  if (hit.object.userData.door) show(TREE_DOOR.name, TREE_DOOR.text, '#ffd38a')
  else choose(hit.object.userData.leaf)
})

// 去哪里：镜头平滑地飞到某个地方
function goTo(id) {
  if (me.on) return
  setFollow(false)
  const p = id === 'tree' ? { x: 0, z: 0, zoom: 1 } : id === 'all' ? { x: 0, z: 0, zoom: 0.1 } : { ...PLACES.find(q => q.id === id), zoom: 1.1 }
  const y = id === 'tree' ? 3.4 : islandY(p.x, p.z) + 1
  mapView.free = false
  flight = { from: controls.target.clone(), to: new T.Vector3(p.x, y, p.z), zoom0: camera.zoom, zoom1: p.zoom, t: 0 }
}
function fly(dt) {
  if (!flight) return
  flight.t = Math.min(1, flight.t + dt / 2.2)
  const k = flight.t * flight.t * (3 - 2 * flight.t)
  const next = flight.from.clone().lerp(flight.to, k)
  camera.position.add(next.clone().sub(controls.target))
  controls.target.copy(next)
  camera.zoom = flight.zoom0 + (flight.zoom1 - flight.zoom0) * k
  camera.updateProjectionMatrix()
  if (flight.polar !== undefined) {
    // 看星图：慢慢转到差不多正上方往下看，整片星空摊开成一张圆圆的星图
    const v = camera.position.clone().sub(controls.target), len = v.length(), az = Math.atan2(v.x, v.z)
    flight.p0 ??= Math.acos(v.y / len)
    const p = flight.p0 + (flight.polar - flight.p0) * k
    camera.position.copy(controls.target).add(v.set(Math.sin(p) * Math.sin(az), Math.cos(p), Math.sin(p) * Math.cos(az)).multiplyScalar(len))
  }
  if (flight.t >= 1) flight = null
}
// 第十二轮：点了哪个按钮就亮哪个（绿色）：现在的季节、正飞去或正看着的地方、正在放的三层推进
function markButtons() {
  // 地点按钮：镜头离开那块地方（拖走、走远）才熄掉；只是转一转、俯视、放大缩小还亮着
  if (picked && pickedAt && !flight && Math.hypot(controls.target.x - pickedAt.x, controls.target.z - pickedAt.z) > (picked === 'all' ? 30 : 8)) picked = null
  const key = season + '|' + picked + '|' + !!tour
  if (key === marked) return
  marked = key
  document.querySelectorAll('[data-season]').forEach(b => b.classList.toggle('on', b.dataset.season === season))
  document.querySelectorAll('[data-place]').forEach(b => b.classList.toggle('on', b.dataset.place === picked))
  document.getElementById('tour').classList.toggle('on', !!tour)
}
const placeList = document.getElementById('places')
for (const [id, name] of [['tree', '香蕉神树'], ['all', '看全岛'], ...PLACES.map(p => [p.id, p.name])]) {
  const b = document.createElement('button')
  b.textContent = name
  b.dataset.place = id
  b.addEventListener('click', () => { goTo(id); picked = id; pickedAt = flight ? flight.to.clone() : controls.target.clone() })
  placeList.appendChild(b)
}

// 跟着他们：镜头的目标一直对着 Punch，拖动还能转着看
const followBtn = document.getElementById('follow')
function setFollow(on) {
  following = on
  if (on) picked = null
  followBtn.classList.toggle('on', on)
  if (on) { flight = null; camera.zoom = Math.max(camera.zoom, 4); camera.updateProjectionMatrix() }
}
followBtn.addEventListener('click', () => setFollow(!following))
function follow() {
  if (!following) return
  const p = punch.getWorldPosition(new T.Vector3())
  p.y += 0.25
  const shift = p.sub(controls.target).multiplyScalar(0.12)
  controls.target.add(shift)
  camera.position.add(shift)
}

// 三层推进的镜头：黄昏的斜光里，先看整座岛浮在云海上，再推到中心花园的石阶和果树，最后停在池边的雨幕和蓝睡莲上
const TOUR = [
  { t: 0, x: 0, y: 0, z: 0, zoom: 0.11, pitch: 0.62, yaw: 0.7 },
  { t: 5, x: 0, y: 0, z: 0, zoom: 0.16, pitch: 0.5, yaw: 0.95 },
  { t: 9, x: 4.5, y: 0.6, z: 4.8, zoom: 1.1, pitch: 0.36, yaw: 0.9 },
  { t: 13, x: 5.2, y: 0.2, z: 4.4, zoom: 1.6, pitch: 0.3, yaw: 1.0 },
  { t: 17, x: 7.9, y: -0.8, z: 4.3, zoom: 4.4, pitch: 0.5, yaw: 1.15 },
  { t: 22, x: 7.9, y: -0.8, z: 4.2, zoom: 5.4, pitch: 0.44, yaw: 1.05 },
]
function startTour() {
  if (me.on) return
  setFollow(false); flight = null
  clock.setHour(17.4); clock.speed = 0
  controls.autoRotate = false
  tour = { t: 0 }; picked = null
}
function runTour(dt) {
  if (!tour) return
  tour.t += dt
  let i = 0
  while (i < TOUR.length - 2 && tour.t > TOUR[i + 1].t) i++
  const a = TOUR[i], b = TOUR[i + 1]
  const k0 = Math.min(1, Math.max(0, (tour.t - a.t) / (b.t - a.t))), k = k0 * k0 * (3 - 2 * k0)
  const L = (p) => a[p] + (b[p] - a[p]) * k
  controls.target.set(L('x'), L('y'), L('z'))
  const pitch = L('pitch'), yaw = L('yaw')
  camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(DIST).add(controls.target)
  camera.zoom = Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * k)
  camera.updateProjectionMatrix()
  camera.lookAt(controls.target)
  if (tour.t > TOUR[TOUR.length - 1].t) tour = null
}
document.getElementById('tour').addEventListener('click', startTour)
// 观星台的星图：三个图层，关掉、只看星座连线、连线加二十八宿的名字（名字只在夜里出来）
// 第十六轮：星宿只挂在天上。俯看全岛时镜头朝下，看不到天，星图画在地面上方只像贴的标签，所以那时不显示；
//   跟着 Punch 走、抬头才看得到。名字默认不出来，选「连线和名字」才有。
//   俯看全岛时点星图：天黑下来，Punch 到观星台上，镜头抬起来看满天星宿
let starPick = 'lines'
const starApply = () => { const k = me.on ? starPick : 'off'; houses.setStarLayer(k); labels.setGroup('mansions', me.on && starPick === 'names') }
document.querySelectorAll('[data-stars]').forEach(b => b.addEventListener('click', () => {
  starPick = b.dataset.stars
  document.querySelectorAll('[data-stars]').forEach(x => x.classList.toggle('on', x === b))
  if (starPick !== 'off') {
    if (night < 0.5) { clock.setHour(21); applyLight() }
    if (!me.on) startPlay()
    const p = PLACES.find(q => q.id === 'stars'), S = friends.state
    if (me.on && S.landed && Math.hypot(me.x - p.x, me.z - p.z) > 6) S.landed({ x: p.x, z: p.z + 2, turn: Math.PI })
    if (me.on) { player.cam.pitch = -0.75; player.cam.dist = 2.2; player.cam.touched = 6 }
  }
  starApply()
}))
starApply()

// ---------- 一眼找到 Punch（第八轮） ----------
// 俯看全岛时，一个小牌子一直指着他；他在画面外，牌子就停在边上，箭头指着他的方向。点一下飞过去跟着
const tag = document.getElementById('find-punch'), tagAt = new T.Vector3(), arrow = tag.querySelector('i')
tag.addEventListener('click', () => { if (me.on) return; setFollow(true); const p = punch.getWorldPosition(new T.Vector3()); flight = { from: controls.target.clone(), to: p, zoom0: camera.zoom, zoom1: Math.max(4, camera.zoom), t: 0 } })
function findPunch() {
  if (me.on) return
  punch.getWorldPosition(tagAt); tagAt.y += 0.95; tagAt.project(camera)
  let x = (tagAt.x + 1) / 2 * innerWidth, y = (1 - tagAt.y) / 2 * innerHeight
  const m = 54, cx = Math.min(innerWidth - m, Math.max(m, x)), cy = Math.min(innerHeight - 30, Math.max(m, y)), out = cx !== x || cy !== y
  arrow.style.transform = `rotate(${out ? Math.atan2(y - cy, x - cx) * 180 / Math.PI - 90 : 0}deg)`
  tag.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) translate(-50%, -100%)`
  tag.style.visibility = following && camera.zoom > 3 && !out ? 'hidden' : 'visible'
}
window.__garden.startTour = startTour
window.__garden.startPlay = startPlay
window.__garden.runTour = runTour
