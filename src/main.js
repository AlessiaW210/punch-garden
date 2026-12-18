// 主程序：渲染器、正交相机、三盏灯、镜头后期；浮空大岛、中心高台和神树；时间和四季。
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { rng } from './kit/tools.js'
import { makeGrain } from './kit/grain.js'
import { makeLens, cloudTexture } from './kit/post.js'
import { SEASONS } from './palette.js'
import { Weave, swayMaterial, wind } from './weave.js'
import { bananaPlant } from './banana.js'
import { makeStage, groundY } from './stage.js'
import { makeIsland, islandY, makeHeight } from './island.js'
import { makeFlora } from './flora.js'
import { makeLamps } from './lamps.js'
import { makeParticles } from './particles.js'
import { makeSeasons } from './seasons.js'
import { makeDrift } from './drift.js'
import { makeWindmill, WINDMILL } from './windmill.js'
import { Clock, SPEEDS, lightAt, lightDirection } from './clock.js'
import { makeFriends } from './friends.js'
import { makeTroop } from './troop.js'
import { makePlaces } from './places.js'
import { makeCentre } from './centre.js'
import { makeTrees } from './trees.js'
import { makeMountains } from './mountains.js'
import { makeMonkeys } from './monkeys.js'
import { makeLabels } from './labels.js'
import { makeCountryside } from './countryside.js'
import { makeWaters } from './waters.js'
import { makeMagicLeaves, makeTreeDoor } from './magic.js'
import { MAGIC_LEAVES, TREE_DOOR } from './story.js'
import { LAYOUT, PLACES } from './layout.js'
import { makeSkyAndHoly } from './clouds.js'
import { clamp, smooth } from './kit/tools.js'

const renderer = new T.WebGLRenderer({ antialias: false })
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
document.body.appendChild(renderer.domElement)

const scene = new T.Scene()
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
controls.minPolarAngle = Math.PI / 2 - 1.15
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
  autumn: { bg: 0xf2c47e, bgK: 0.42, sat: 1.13, tint: [1.08, 1.0, 0.87], sun: 0xffb45a, sunK: 0.38, sunMul: 1.05, hemiMul: 0.95, low: 0.6 },
  winter: { bg: 0xd2e4f8, bgK: 0.5, sat: 0.86, tint: [0.95, 0.99, 1.08], sun: 0xe0ecff, sunK: 0.35, sunMul: 0.95, hemiMul: 1.06, low: 0.8 },
}
const moodColor = new T.Color()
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
const friends = makeFriends(scene, {
  seat: () => seatLocal.clone().multiplyScalar(cradle.grow).add(cradle.group.position),
  seatTurn: -tree.magic.find(m => m.slot === cradle.info.slot).az + Math.PI / 2 + 0.5,
  door: { x: doorAt.x, z: doorAt.z },
})
const punch = friends.group

// 名字牌：八块地方、各家各户和十四座山
const labels = makeLabels()
scene.add(labels.group)

// 八块地方：各有各的样子
const houses = makePlaces(grain, labels)
const troop = makeTroop(scene)   // Punch 的同类：几家日本猕猴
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
const trees = makeTrees(grain, [...centre.treeSpots, ...mountains.treeSpots, ...country.treeSpots, ...houses.treeSpots].filter(clearOfMill))
scene.add(trees.group)

for (const l of mountains.labels) labels.add(l.text, l.sub, l.at, { size: (l.size ?? 0.55) * 1.5, near: l.near, main: l.size >= 0.8 })

// 山花、路灯、萤火虫和飘落的东西
const flora = makeFlora(grain, islandY)
scene.add(flora.group)
const lamps = makeLamps(grain, height)
scene.add(lamps.group)
const particles = makeParticles(flora.fireflySpots, treeBase)
scene.add(particles.group)
const seasonal = makeSeasons(scene)   // 四季的燕子、荷塘、蝴蝶（第五、六轮）
const drift = makeDrift(scene)        // 全岛飘落的花瓣、叶子和雪（第六轮）
const windmill = makeWindmill(scene, grain)   // 戏水乐园旁边的超大观景风车（第六轮）

// 时间和四季
const clock = new Clock({ month: 4, day: 5, hour: 7.5 })
let night = 0, season = null
function setSeason(key) {
  season = key
  const S = SEASONS[key]
  island.recolor(key)
  island.tuftMat.color.set(S.tuft)
  stage.tuftMat.color.set(S.tuft).lerp(new T.Color(0xffffff), 0.5)
  flora.setSeason(key)
  trees.setSeason(key)
  grain.snow.value = S.snow
  houses.setStarBoost(key === 'winter' ? 1.5 : 1)   // 冬天夜里星星格外亮
}
function applyLight() {
  const L = lightAt(clock.hour)
  hemi.color.copy(L.sky); hemi.groundColor.copy(L.ground); hemi.intensity = L.hemi
  sun.color.copy(L.sun); sun.intensity = L.sunI
  const M = MOOD[season] || MOOD.spring, day = 1 - L.night
  sun.color.lerp(moodColor.set(M.sun), M.sunK * day); sun.intensity *= 1 + (M.sunMul - 1) * day
  hemi.intensity *= 1 + (M.hemiMul - 1) * day
  // 影子只在看着的地方画：太阳跟着镜头的目标走，影子的范围随远近变
  const reach = clamp(1.5 * VIEW / camera.zoom, 22, 150)
  const sc = sun.shadow.camera
  if (Math.abs(sc.right - reach) > 0.5) { sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.updateProjectionMatrix() }
  sun.target.position.copy(controls.target)
  const dir = lightDirection(clock.hour, L.night)
  dir.y *= 1 + (M.low - 1) * day; dir.normalize()
  sun.position.copy(dir).multiplyScalar(180).add(controls.target)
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
  L.bg.lerp(moodColor.set(M.bg), M.bgK * day)
  scene.background = L.bg
  document.body.style.background = '#' + L.bg.getHexString()
  night = L.night
  if (clock.season !== season) setSeason(clock.season)
}
let sky = null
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
}
window.addEventListener('resize', resize)
resize()

const clockLabel = document.getElementById('clock')
const hourInput = document.getElementById('hour')
let seconds = 0
function step(dt) {
  seconds += dt
  clock.advance(dt)
  applyLight()
  wind.time.value = seconds
  const pixelsPerUnit = (innerHeight / 2) / (VIEW / camera.zoom)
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
  waters.update(dt, night, lightAt(clock.hour).sky)
  country.update(dt, night)
  monkeys.update(dt, controls.target, 40 / camera.zoom + 20)
  labels.update(camera.zoom, night)
  flora.setNight(night)
  magic.update(dt, night)
  door.update(night)
  friends.update(dt, night, clock.hour)
  troop.update(dt, night)
  houses.update(dt, night, (innerHeight / 2) / (VIEW / camera.zoom))
  follow()
  controls.update(dt)
  clockLabel.textContent = `${SEASONS[season].name} · ${clock.label()}`
  if (document.activeElement !== hourInput) hourInput.value = clock.hour
}
function draw() {
  // 镜头后期按 camera.top 算景深和遮蔽的尺度；缩放以后真正的半高是 top / zoom
  const top = camera.top
  camera.top = VIEW / camera.zoom
  const M = MOOD[season] || MOOD.spring
  lens({ night, weather: { clouds, seconds, overcast: 0 }, grade: { sat: M.sat, tint: M.tint } })
  camera.top = top
}
let last = performance.now()
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  step(dt)
  draw()
})
// 测试用：预览窗格隐藏时直接推进和出图
window.__garden = { scene, goTo, friends, troop, houses, setFollow, step, draw, clock, camera, controls, magic, choose: id => choose(id) }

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
spin.addEventListener('click', () => { controls.autoRotate = !controls.autoRotate; spin.classList.toggle('on', controls.autoRotate); spin.textContent = controls.autoRotate ? '转' : '停' })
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
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return
  pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  ray.setFromCamera(pointer, camera)
  const targets = [door.light, ...magic.leaves.map(l => l.group.children[0])]
  const hit = ray.intersectObjects(targets)[0]
  if (!hit) return
  if (hit.object.userData.door) show(TREE_DOOR.name, TREE_DOOR.text, '#ffd38a')
  else choose(hit.object.userData.leaf)
})

// 去哪里：镜头平滑地飞到某个地方
let flight = null
function goTo(id) {
  setFollow(false)
  const p = id === 'tree' ? { x: 0, z: 0, zoom: 1 } : id === 'all' ? { x: 0, z: 0, zoom: 0.1 } : { ...PLACES.find(q => q.id === id), zoom: 1.1 }
  const y = id === 'tree' ? 3.4 : islandY(p.x, p.z) + 1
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
  if (flight.t >= 1) flight = null
}
const placeList = document.getElementById('places')
for (const [id, name] of [['tree', '香蕉神树'], ['all', '看全岛'], ...PLACES.map(p => [p.id, p.name])]) {
  const b = document.createElement('button')
  b.textContent = name
  b.addEventListener('click', () => goTo(id))
  placeList.appendChild(b)
}

// 跟着他们：镜头的目标一直对着 Punch，拖动还能转着看
let following = false
const followBtn = document.getElementById('follow')
function setFollow(on) {
  following = on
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
let tour = null
function startTour() {
  setFollow(false); flight = null
  clock.setHour(17.4); clock.speed = 0
  controls.autoRotate = false
  tour = { t: 0 }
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
document.querySelectorAll('[data-stars]').forEach(b => b.addEventListener('click', () => {
  houses.setStarLayer(b.dataset.stars)
  labels.setGroup('mansions', b.dataset.stars === 'names')
  document.querySelectorAll('[data-stars]').forEach(x => x.classList.toggle('on', x === b))
}))
labels.setGroup('mansions', false)
window.__garden.startTour = startTour
window.__garden.runTour = runTour
