// Punch 和奥兰。模型和动作在 Blender 里用 blender/friends.py 做出来，导出成 assets/models/glb/*.glb。
//
// 他们一天怎么过：
//   早上从神树的摇篮叶上下来（走进树门，从门口出来），沿着路去八块地方，到一块就坐下歇一会儿，再去下一块。
//   白天：奥兰是一只玩偶，Punch 有时一路把它抱在怀里，有时拽着它的一只手拖在身后走（第五轮）。
//   夜里：奥兰活过来，跳下来和 Punch 并排走；歇脚时它左右看看、挥挥手，隔一会儿凑过来说悄悄话（他们俩的小秘密），Punch 抬头看星星。
//   深夜：两个一起回神树，走进树门，回到摇篮叶上，Punch 缩成一团睡着，奥兰陪着。
//   腾云驾雾（第四轮）：白天在一块地方歇够了，有时脚下聚起一朵小白云，Punch 抱着奥兰坐上去，
//   快到的时候（第九轮）：多半是撑开一把彩虹降落伞，晃晃悠悠飘下来；有时候是一只大老鹰飞来接他，背着他盘旋着滑下去，轻轻放下。
//   一路拖着淡淡的雾尾巴飞到花果山，落在群猴玩耍的草坪中间，和猴子们玩一会儿再坐云飞回来。
// 这个文件是自己新写的。
import * as T from 'three'
import { loadModel } from '../core/models.js'
import { makeLife } from './life.js'
import { addFur } from './fur.js'
import { STANDING } from './cast.js'
import { rng, glowTexture } from '../kit/tools.js'
import { walkY, restSpot, treeToPlace, placeToPlace, placeToTree, nextPlace } from '../gameplay/routes.js'
import { PLACES } from '../config/layout.js'
import { oneBird } from '../environment/birds.js'

const CLOUD_CHANCE = 0.3     // 白天歇够了，有多大可能坐云去花果山
const CLOUD_UP = 12          // 云飞起来比两头高多少

// 模型里 Punch 站着约 1.0 高，坐着约 0.8；花园里坐高 0.42，所以缩到约一半
const PAIR_SCALE = 0.52
const SPEED = 0.8            // 走路的速度（每秒）。比真猴子快，不然从神树走到环路要好几分钟
const CLIMB = 1.1            // 爬假茎的速度（每秒，第十四轮）
const STRIDE = 1.7           // 走路动作放快多少倍，脚步和速度对上
const REST = { day: 22, night: 30 }   // 到一块地方歇多久（秒）

// 奥兰在 Punch 身边的位置（Punch 自己的坐标，面朝 +z）
const ORAN = {
  hug: { pos: [0, 0.02, 0.2], turn: Math.PI, scale: 0.72 },       // 抱在怀里，脸贴着 Punch
  carry: { pos: [0, 0.22, 0.22], turn: Math.PI, scale: 0.6 },      // 走着的时候抱在胸口，脚离地（第十轮；第十六轮 Punch 头大了，奥兰往下一点，不挡他的脸）
  side: { pos: [0.4, 0, 0.04], turn: -0.5, scale: 0.85 },         // 坐在旁边，侧过身对着 Punch
  walk: { pos: [0.42, 0, 0.0], turn: 0, scale: 0.85 },            // 并排走
  drag: { pos: [0.3, 0, -0.52], turn: 0.15, scale: 0.8 },         // 白天被 Punch 拽着一只手拖在身后
  back: { pos: [0, 0.3, -0.17], turn: 0, scale: 0.6 },             // 第十四轮：爬树时趴在 Punch 背上，两只手搂着他的脖子
}

function prepare(gltf, how) {
  const root = gltf.scene
  root.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    o.frustumCulled = false
    o.material = new T.MeshLambertMaterial({ vertexColors: true })
  })
  // 第十六轮：Punch 身上长毛，奥兰身上一层短短的绒（见 fur.js）
  if (how.fur) { const bodies = []; root.traverse(o => { if (o.isSkinnedMesh) bodies.push(o) }); for (const b of bodies) addFur(b, how.fur) }
  const mixer = new T.AnimationMixer(root)
  const clips = Object.fromEntries(gltf.animations.map(c => [c.name, c]))
  let current = null
  function play(name, fade = 0.5, speed = 1) {
    if (current && current.getClip().name === name) { current.timeScale = speed; return }
    const next = mixer.clipAction(clips[name])
    next.reset().setLoop(T.LoopRepeat).play()
    next.timeScale = speed
    if (current) current.crossFadeTo(next, fade, false)
    current = next
  }
  // 第十三轮：动作混合器交给生命感那一层更新
  const life = makeLife(root, mixer, clips, how)
  return { root, mixer, play, life, get clip() { return current ? current.getClip().name : '' } }
}

/**
 * home: { seat() → 摇篮叶上的座位（世界坐标 Vector3），seatTurn, door: {x, z, turn} }
 */
export function makeFriends(scene, home) {
  const pair = new T.Group()
  pair.scale.setScalar(PAIR_SCALE)
  scene.add(pair)
  const roll = rng('friends-walk')
  const S = {
    ready: false, punch: null, oran: null,
    where: 'leaf',        // 'leaf'、某块地方的 id、或 'walking'
    goal: null,           // 走完以后到哪里（地方的 id 或 'tree'）
    path: null, along: 0, seg: 0,
    wait: 12,             // 还要歇多久
    fade: 1,              // 进出树门时的大小（0 到 1）
    fading: 0,            // -1 正在走进门，+1 正在从门里出来
    talk: 0, oranAt: { ...ORAN.hug, pos: [...ORAN.hug.pos] },
  }

  Promise.all([loadModel('punch'), loadModel('oran')]).then(([p, o]) => {
    // Punch：很好奇，眼睛闲不住，宝宝呼吸快；奥兰白天是玩具，手脚软软地甩
    S.punch = prepare(p, { seed: 2025, curious: 0.95, tempo: 1.15, fidget: 0.9, breath: 0.7, fur: { layers: 20, len: 0.017, dense: 190, mask: 'monkey' } })
    S.oran = prepare(o, { seed: 59, curious: 0.5, tempo: 0.8, fidget: 0.4, breath: 0.3, dangly: true, fur: { layers: 6, len: 0.008, dense: 220, mask: 'plush' } })
    pair.add(S.punch.root, S.oran.root)
    S.ready = true
  }).catch(e => console.error('Punch 和奥兰没有载入', e))

  const doorSpot = () => ({ x: home.door.x, z: home.door.z })

  // 小白云：几团白球挤在一起，底下扁一点；后面拖一串慢慢散开的雾
  const cloud = new T.Group()
  const puffMat = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xfff4ea, emissiveIntensity: 0.35 })
  const puff = new T.IcosahedronGeometry(1, 2)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, r = i ? 0.42 : 0
    const m = new T.Mesh(puff, puffMat)
    m.position.set(Math.sin(a) * r, (i ? 0 : 0.08) + 0.03 * Math.sin(i * 3), Math.cos(a) * r * 0.8)
    m.scale.set(0.34 + 0.06 * Math.sin(i), 0.2, 0.3)
    m.castShadow = true
    cloud.add(m)
  }
  cloud.visible = false
  scene.add(cloud)
  const TRAIL = 70
  const trailGeo = new T.BufferGeometry()
  trailGeo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(TRAIL * 3), 3))
  const trailMat = new T.PointsMaterial({ size: 26, map: glowTexture(), color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, sizeAttenuation: false })
  const trail = new T.Points(trailGeo, trailMat)
  trail.frustumCulled = false
  trail.visible = false
  scene.add(trail)
  let trailNext = 0, trailClock = 0

  // ---------- 彩虹降落伞：十四瓣，伞边一道道圆弧，伞绳收到他胸前 ----------
  const chute = new T.Group(); chute.visible = false; scene.add(chute)
  {
    const P = [], C = [], I = [], HUE = [0xff4f4a, 0xff9a2e, 0xffe03a, 0x58c84a, 0x2ab4e8, 0x4a6af0, 0xa85af0], n = 14, m = 8, sub = 4, c = new T.Color(), R = 1.35
    for (let g = 0; g < n; g++) for (let s = 0; s <= sub; s++) for (let i = 0; i <= m; i++) {
      const a = (g + s / sub) / n * Math.PI * 2, t = i / m, b = Math.sin(s / sub * Math.PI), th = 0.09 + t * 1.32, r = Math.sin(th) * R * (1 + 0.055 * b * t), y = Math.cos(th) * R * 0.86 + 0.07 * b * t * t
      P.push(Math.sin(a) * r, y, Math.cos(a) * r); c.set(HUE[g % 7]).multiplyScalar((0.9 + 0.12 * b) * (i === m ? 1.12 : 1)); C.push(c.r, c.g, c.b)
    }
    const row = m + 1; for (let g = 0; g < n; g++) for (let s = 0; s < sub; s++) for (let i = 0; i < m; i++) { const a = (g * (sub + 1) + s) * row + i; I.push(a, a + 1, a + row + 1, a, a + row + 1, a + row) }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals()
    const top = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.1 })); top.castShadow = true; top.position.y = 1.25; chute.add(top); chute.userData.top = top
    const L = []; for (let g = 0; g < n; g++) { const a = g / n * Math.PI * 2; L.push(Math.sin(a) * R * 0.985, 1.25 + Math.cos(1.41) * R * 0.86, Math.cos(a) * R * 0.985, Math.sign(Math.sin(a) || 1) * 0.1, 0.36, 0) }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(L, 3)); chute.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xfdf8ee, transparent: true, opacity: 0.9 })))
  }
  // 来接他的老鹰，比天上飞的那几只大
  const eagle = oneBird('eagle'); eagle.scale.setScalar(1.95); eagle.visible = false; scene.add(eagle)
  let leaving = null, folding = 0
  // 第十一轮：坐云、降落伞、骑老鹰时按跳，后面的路快快走完（快 3 倍）；回给 player.js 还剩几秒落地，快到了按的跳就留着，一落地就跳
  const RUSH = 3
  S.hurry = () => {
    const F = S.fly; if (S.where !== 'flying' || !F) return 9
    const was = F.rush; F.rush = true
    if (F.down < 0) return 9
    const left = ((F.way === 'chute' ? 6.2 : 7) - F.down) / RUSH
    if (!was && S.speak) S.speak(F.way === 'chute' ? '收伞，下去啦！' : '老鹰，放我下去吧！')
    return left
  }
  S.landing = 'auto'                     // 'chute' 伞，'eagle' 老鹰，'auto' 随机

  const high = (x, z) => S.heightOf ? S.heightOf(x, z) : walkY(x, z)
  function startFlight(to, spot, dur) {
    const from = S.rest || restSpot(S.where); let end = spot || restSpot(to)
    // 第十轮：落点头顶有树、有屋檐就换到旁边空着的地方，落下来再自己走过去
    if (S.sky) { const q = S.sky.landing(end.x, end.z); if (Math.hypot(q.x - end.x, q.z - end.z) > 0.5) end = { ...end, x: q.x, z: q.z, walk: { x: end.x, z: end.z } } }
    const y0 = high(from.x, from.z), y1 = high(end.x, end.z)
    const d = Math.hypot(end.x - from.x, end.z - from.z)
    let top = Math.max(y0, y1) + CLOUD_UP
    if (S.sky) for (let k = 0; k <= 60; k++) top = Math.max(top, S.sky.ground(from.x + (end.x - from.x) * k / 60, from.z + (end.z - from.z) * k / 60, 1e9) + 8)      // 一路上的山有多高，就飞得比山还高
    const up = S.sky ? S.sky.landing(from.x, from.z) : from        // 头顶有树就先飘到旁边空的地方再升起来
    // 最后一段换成伞或者老鹰：云只飞到落点上空，剩下的高度慢慢下来
    const way = S.landing !== 'auto' ? S.landing : Math.random() < 0.62 ? 'chute' : 'eagle', hang = way === 'chute' ? 7.5 : 9
    let a = Math.random() * Math.PI * 2, off = way === 'chute' ? 2.6 : 5
    if (S.sky) {
      // 换几个方向试，挑一条一路上什么都碰不到的；都不行就把圈子收小，几乎直着下来
      const path = (A, o) => { let n = 0; for (let t = 0; t <= 1; t += 0.06) { const q = way === 'chute' ? Math.min(1, t * (1.25 - 0.25 * t * t)) : t * t * (3 - 2 * t), b = way === 'chute' ? A + t * 0.9 * (1 - t) * 2 : A + q * 4.4, r = o * (1 - q), y = y1 + 0.2 + hang * (1 - q); if (y > y1 + 0.9 && S.sky.full(end.x + Math.sin(b) * r, y, end.z + Math.cos(b) * r, way === 'chute' ? 0.75 : 1)) n++; if (way === 'chute' && S.sky.full(end.x + Math.sin(b) * r, y + 1.6, end.z + Math.cos(b) * r, 1.1)) n++ } return n }
      let best = 1e9; for (const k of [1, 0.6, 0.3, 0.08]) { for (let i = 0; i < 12 && best; i++) { const A = a + i * 0.5236, n = path(A, off * k); if (n < best) { best = n; S.gate = [A, off * k] } } if (!best) break }
      [a, off] = S.gate
    }
    const gate = { x: end.x + Math.sin(a) * off, z: end.z + Math.cos(a) * off, y: y1 + hang }
    S.fly = { up, from, end: gate, home: end, y0, y1: gate.y, ground: y1, top: Math.max(top, gate.y + 3), t: 0, dur: Math.max(8, dur || 6 + d / 7), to, way, a, off, hang, down: -1 }
    leaving = null; eagle.visible = false; chute.visible = false
    S.where = 'flying'
    cloud.visible = true
    trail.visible = true
  }

  function startWalk(path, goal) {
    // 第十一轮：老路线先过一遍，被墙、栏杆、灯杆、树干、灌木挡住的地方重新找路绕过去（main.js 给 fixPath）
    if (S.fixPath) { const r = path.rest; path = S.fixPath(path); path.rest = path.rest || r }
    S.off = 0; S.offWant = 0
    S.nextRest = path.rest || null
    S.drag = roll() < 0.5          // 白天这一趟是抱着走，还是拖着走
    S.path = path
    S.goal = goal
    S.seg = 0
    S.along = 0
    S.where = 'walking'
  }

  // 第十四轮：爬树。dir = 1 从树门爬上摇篮叶，-1 从摇篮叶下到树门。路线由 main.js 的 home.climb() 给
  function startClimb(dir, then) {
    const pts = home.climb ? home.climb() : null
    if (!pts) { then(); return }
    for (const p of pts) if (p.y === null) p.y = S.groundAt ? S.groundAt(p.x, p.z, 50) : walkY(p.x, p.z)
    if (dir < 0) pts.reverse()
    const len = [0]
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z))
    S.climb = { pts, len, s: 0, dir, then }
    S.fade = 1; S.fading = 0
    S.where = 'climbing'
  }

  // 每次歇够了，决定下一步去哪
  function decide(deep) {
    if (S.where === 'leaf') {
      if (deep) { S.wait = 10; return }
      // 从摇篮叶下来：第十四轮起顺着叶脉走回假茎，背着奥兰贴着假茎爬下去，到树门口再上路
      startClimb(-1, () => startWalk(treeToPlace(doorSpot(), 'village-east'), 'village-east'))
      return
    }
    if (S.where === 'free') {
      // 刚才是玩家带着他走的：从现在站的地方叫一朵云，去一块地方，接着过自己的日子
      startFlight(deep ? 'village-east' : PLACES[Math.floor(roll() * PLACES.length)].id)
      return
    }
    if (S.where === 'huaguo') {
      // 从花果山坐云回来，落到随便哪一块地方
      startFlight(PLACES[Math.floor(roll() * PLACES.length)].id)
      return
    }
    if (deep) { startWalk(placeToTree(S.where, doorSpot(), S.rest), 'tree'); return }
    if (!S.dark && roll() < CLOUD_CHANCE) { startFlight('huaguo'); return }
    const to = nextPlace(S.where, roll())
    startWalk(placeToPlace(S.where, to, S.rest), to)
  }

  // 沿路线往前走 d，返回 { x, z, dx, dz }
  function advance(d) {
    const P = S.path
    S.along += d
    while (S.seg < P.length - 1) {
      const a = P[S.seg], b = P[S.seg + 1]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6
      if (S.along <= len) {
        const k = S.along / len
        return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, dx: b[0] - a[0], dz: b[1] - a[1], done: false }
      }
      S.along -= len
      S.seg++
    }
    const e = P[P.length - 1], f = P[P.length - 2] || e
    return { x: e[0], z: e[1], dx: e[0] - f[0], dz: e[1] - f[1], done: true }
  }

  function turnTo(goal, dt, rate = 6) {
    let d = goal - pair.rotation.y
    d = ((d % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI
    pair.rotation.y += d * Math.min(1, dt * rate)
  }

  const say = text => { if (S.speak) S.speak(text) }
  /** 最后一段：彩虹伞晃着落，或者老鹰背着盘旋下来。 */
  function descend(dt, P, O) {
    const F = S.fly, chuteWay = F.way === 'chute', dur = chuteWay ? 6.2 : 7
    F.down += dt * (F.rush ? RUSH : 1)
    const t = Math.min(1, F.down / dur), gone = Math.max(0, 1 - F.down / 0.9)
    // 云一点点散掉
    cloud.visible = gone > 0.02; cloud.scale.setScalar(0.72 * Math.max(0.02, gone)); cloud.position.y -= dt * 0.15
    if (chuteWay) {
      const open = Math.min(1, F.down / 0.55), pop = open < 1 ? open * open * (3 - 2 * open) : 1 + 0.07 * Math.exp(-(F.down - 0.55) * 4) * Math.cos((F.down - 0.55) * 11)
      const sway = 0.2 * Math.sin(F.down * 1.9) * (1 - t * 0.7), e = t * (1.25 - 0.25 * t * t), r = F.off * (1 - Math.min(1, e)) , a = F.a + t * 0.9 * (1 - t) * 2
      const y = F.ground + F.hang * (1 - Math.min(1, e)) + 0.02
      pair.position.set(F.home.x + Math.sin(a) * r + Math.cos(F.turn) * sway * 0.6, y, F.home.z + Math.cos(a) * r - Math.sin(F.turn) * sway * 0.6)
      turnTo(F.home.turn ?? F.turn, dt, 1.2); pair.rotation.z = sway * 0.55 
      chute.visible = true; chute.position.copy(pair.position); chute.rotation.set(0.05 * Math.sin(F.down * 1.3), pair.rotation.y, -sway * 0.5, 'YXZ'); chute.scale.set(pop, 0.35 + 0.65 * pop, pop)
      P.play(t < 0.12 ? 'cheer' : 'stand_hug', 0.3, 0.45)
      if (!F.said && F.down > 0.5) { F.said = true; say(['哇——彩虹伞！', '奥兰你看，我们在飘！', '慢慢落，像一片叶子。'][Math.floor(Math.random() * 3)]) }
    } else {
      // 盘旋一圈半，越转越低；快着地时抬头张开翅膀缓一缓
      const e = t * t * (3 - 2 * t), a = F.a + e * 4.4, r = F.off * (1 - e) , hop = Math.min(1, F.down / 0.7)
      const x = F.home.x + Math.sin(a) * r, z = F.home.z + Math.cos(a) * r, y = F.ground + 0.2 + (F.hang - 0.2) * (1 - e)
      const ox = pair.position.x, oz = pair.position.z, vx = x - ox, vz = z - oz
      if (Math.hypot(vx, vz) > 0.004 && t < 0.93) turnTo(Math.atan2(vx, vz), dt, 3.5)
      const flare = Math.max(0, (t - 0.82) / 0.18), tilt = -0.42 * Math.sin(flare * Math.PI)
      pair.position.set(x, y + 0.3 * (1 - hop) + 0.24 * Math.sin(hop * Math.PI), z); pair.rotation.z = 0.22 * (1 - t) * hop; pair.rotation.x = tilt * 0.4
      eagle.visible = true; const r0 = pair.rotation.y, k = hop
      eagle.position.set(x + (1 - k) * 1.7 * Math.cos(r0), y - 0.16, z - (1 - k) * 1.7 * Math.sin(r0)); eagle.rotation.set(tilt, r0, 0.26 * (1 - t), 'YXZ')
      eagle.userData.flap(flare > 0 ? 0.35 + 0.6 * Math.sin(F.down * 11) : 0.14 + 0.34 * Math.max(0, Math.sin(F.down * 1.2)) * Math.sin(F.down * 5.4))
      P.play('sit', 0.35)
      if (!F.said && F.down > 0.4) { F.said = true; say(['谢谢你来接我！', '抓稳啦，奥兰！', '老鹰，飞慢一点点。'][Math.floor(Math.random() * 3)]) }
    }
    O.play(chuteWay ? 'hug' : 'limp')
    if (t >= 1) {
      S.where = F.to; S.rest = F.home; S.wait = F.to === 'huaguo' ? REST.day * 1.3 : REST.day
      pair.rotation.x = pair.rotation.z = 0; cloud.visible = false
      if (chuteWay) folding = 1; else leaving = { t: 0, a: pair.rotation.y, x: eagle.position.x, y: eagle.position.y, z: eagle.position.z }
      if (S.landed) S.landed(F.home)
    }
  }
  /** 落地以后：伞软软地塌下来收走；老鹰扇几下翅膀飞走。 */
  function afterLanding(dt) {
    if (folding > 0) { folding -= dt / 1.3; const k = Math.max(0, folding); chute.scale.set(0.5 + 0.6 * k, Math.max(0.02, k * k), 0.5 + 0.6 * k); chute.position.x -= Math.sin(chute.rotation.y) * dt * 0.8; chute.position.z -= Math.cos(chute.rotation.y) * dt * 0.8; if (folding <= 0) chute.visible = false }
    if (leaving) { const L = leaving; L.t += dt; const s = 1.2 + L.t * 3.4; L.a += dt * 0.22; L.x += Math.sin(L.a) * s * dt; L.z += Math.cos(L.a) * s * dt; L.y += dt * (1.2 + L.t * 0.8); eagle.position.set(L.x, L.y, L.z); eagle.rotation.set(-0.3, L.a, -0.12, 'YXZ'); eagle.userData.flap(0.12 + 0.75 * Math.sin(L.t * 8)); if (L.t > 8) { leaving = null; eagle.visible = false } }
  }

  function update(dt, night, hour) {
    if (!S.ready) return
    afterLanding(dt)
    const P = S.punch, O = S.oran
    const deep = hour >= 23 || hour < 5
    const dark = night >= 0.5
    let oranGoal = ORAN.hug
    const steered = S.control && S.where !== 'flying'
    if (!S.control && pair.rotation.x) pair.rotation.x = pair.rotation.z = 0

    // 进出树门：慢慢变小消失，或者慢慢出现
    if (S.fading) {
      S.fade = Math.min(1, Math.max(0, S.fade + S.fading * dt * 1.2))
      if (S.fade === 0 || S.fade === 1) S.fading = 0
    }

    S.dark = dark
    if (steered) oranGoal = S.control(dt, night) || ORAN.hug      // 玩家带着他走（player.js）
    else if (S.where === 'flying' && S.fly.down >= 0) { descend(dt, P, O); if (S.fly.way === 'chute') oranGoal = ORAN.carry }
    else if (S.where === 'flying') {
      // 先在原地升起一点，再沿一条弯弯的弧线飞过去，最后慢慢落下
      const F = S.fly
      F.t += dt / F.dur * (F.rush ? RUSH : 1)
      // 先离地一点点，挪到头顶空着的地方，直着升上去，到了高处才往前飞；到了落点上空再降到开伞的高度（第十轮）
      const t = Math.min(1, F.t), S1 = (a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
      const side = S1(0.01, 0.09), e = S1(0.2, 0.86), ux = F.from.x + (F.up.x - F.from.x) * side, uz = F.from.z + (F.up.z - F.from.z) * side
      const x = ux + (F.end.x - ux) * e, z = uz + (F.end.z - uz) * e
      const y = F.y0 + 0.3 * S1(0, 0.04) + (F.top - F.y0 - 0.3) * S1(0.07, 0.3) + (F.y1 - F.top) * S1(0.78, 1)
      pair.position.set(x, y + 0.18, z)
      turnTo(Math.atan2(F.end.x - F.from.x, F.end.z - F.from.z), dt, 2)
      P.play('hug'); O.play('limp'); oranGoal = ORAN.hug
      // 老鹰提前飞过来，在旁边陪着滑一段
      if (F.way === 'eagle' && t > 0.55) { const k = Math.min(1, (t - 0.55) / 0.45), s = k * k * (3 - 2 * k), r = pair.rotation.y; eagle.visible = true; eagle.position.set(x + Math.cos(r) * (1.7 + 16 * (1 - s)), y + 0.1 + 5 * (1 - s), z - Math.sin(r) * (1.7 + 16 * (1 - s))); eagle.rotation.set(0.05, r - 0.5 * (1 - s), 0.2 * (1 - s), 'YXZ'); eagle.userData.flap(0.15 + 0.5 * Math.sin(F.t * F.dur * 5.5)) }
      // 云在脚下，起飞和落地时从小变大、从大变小
      const grow = Math.min(1, t * 8)
      cloud.position.set(x, y + 0.05, z)
      cloud.rotation.y = pair.rotation.y
      cloud.scale.setScalar(0.72 * Math.max(0.05, grow) * (1 + 0.04 * Math.sin(F.t * 40)))
      trailClock += dt
      const pa = trailGeo.attributes.position
      while (trailClock > 0.05) {
        trailClock -= 0.05
        pa.setXYZ(trailNext, x + (Math.random() - 0.5) * 0.5, y - 0.05 + (Math.random() - 0.5) * 0.2, z + (Math.random() - 0.5) * 0.5)
        trailNext = (trailNext + 1) % TRAIL
      }
      pa.needsUpdate = true
      trailMat.opacity = 0.35 * Math.min(1, (1 - t) * 4)
      if (t >= 1) {
        F.down = 0; F.turn = pair.rotation.y
        trail.visible = false
      }
    } else if (S.where === 'climbing') {
      // 爬树：爬的时候脸朝假茎、身子往后仰一点贴住；在叶子上和地上就朝前走
      const C = S.climb, P0 = C.pts
      let i = 1; while (i < P0.length - 1 && C.len[i] < C.s) i++
      const a = P0[i - 1], b = P0[i], seg = Math.max(1e-6, C.len[i] - C.len[i - 1]), k = Math.min(1, Math.max(0, (C.s - C.len[i - 1]) / seg))
      const climbing = a.mode === 'climb' && b.mode === 'climb'
      C.s += dt * (climbing ? CLIMB : SPEED * 0.8)
      const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k
      pair.position.set(x, y, z)
      pair.rotation.order = 'YXZ'
      if (climbing) {
        const cx = a.cx + (b.cx - a.cx) * k, cz = a.cz + (b.cz - a.cz) * k
        turnTo(Math.atan2(cx - x, cz - z), dt, 8)
        pair.rotation.x += (-0.3 - pair.rotation.x) * Math.min(1, dt * 6)
        P.play('climb', 0.3, C.dir > 0 ? 1.5 : -1.2); O.play('hug', 0.3); oranGoal = ORAN.back
      } else {
        if (Math.hypot(b.x - a.x, b.z - a.z) > 1e-4) turnTo(Math.atan2(b.x - a.x, b.z - a.z), dt, 6)
        pair.rotation.x += (0 - pair.rotation.x) * Math.min(1, dt * 6)
        if (dark) { P.play('walk', 0.4, STRIDE); O.play('walk', 0.4, STRIDE); oranGoal = ORAN.walk } else { P.play('carry', 0.4, STRIDE); O.play('hug', 0.4); oranGoal = ORAN.carry }
      }
      if (C.s >= C.len[C.len.length - 1]) { pair.rotation.x = 0; S.climb = null; C.then() }
    } else if (S.where === 'walking') {
      const at = advance(SPEED * dt * (S.fading < 0 ? 0 : 1))
      // 每一步也看看前面：路上临时站着一只猴子、一辆小车，往旁边让开一点，贴着边过去，过去了再回到路中间
      let px = at.x, pz = at.z
      if (S.free) {
        const L = Math.hypot(at.dx, at.dz) || 1, nx = at.dz / L, nz = -at.dx / L, ax = at.x + at.dx / L * 0.25, az = at.z + at.dz / L * 0.25
        if (S.free(ax + nx * S.offWant, az + nz * S.offWant)) { if (Math.abs(S.offWant) > 0.01 && S.free(ax, az) && S.free(at.x, at.z)) S.offWant = 0 }
        else for (const o of [0.22, -0.22, 0.4, -0.4, 0.58, -0.58]) if (S.free(ax + nx * o, az + nz * o) && S.free(at.x + nx * o, at.z + nz * o)) { S.offWant = o; break }
        S.off += (S.offWant - S.off) * Math.min(1, dt * 5)
        px = at.x + nx * S.off; pz = at.z + nz * S.off
      }
      pair.position.set(px, S.groundAt ? S.groundAt(px, pz, pair.position.y) : walkY(px, pz), pz)
      if (Math.hypot(at.dx, at.dz) > 1e-4) turnTo(Math.atan2(at.dx, at.dz), dt)
      if (dark) { P.play('walk', 0.4, STRIDE); O.play('walk', 0.4, STRIDE); oranGoal = ORAN.walk }
      else if (S.drag) { P.play('drag', 0.4, STRIDE); O.play('dragged', 0.4, STRIDE); oranGoal = ORAN.drag }
      else { P.play('carry', 0.4, STRIDE); O.play('hug', 0.4); oranGoal = ORAN.carry }
      if (at.done) {
        if (S.goal === 'tree') {
          // 走到门口：走进树里，回到摇篮叶
          // 走到门口：贴着假茎爬上去，顺着叶脉走回摇篮叶（第十四轮，原来是在门口变小消失）
          startClimb(1, () => { S.where = 'leaf'; S.wait = 4 })
        } else {
          S.where = S.goal
          S.rest = S.nextRest || restSpot(S.goal)
          S.wait = dark ? REST.night : REST.day
        }
      }
    } else {
      // 歇着：在摇篮叶上，或者在某块地方
      if (S.where === 'leaf') {
        pair.position.copy(home.seat())
        turnTo(home.seatTurn, dt, 20)
      } else {
        const r = S.rest || restSpot(S.where)
        pair.position.set(r.x, high(r.x, r.z), r.z)
        turnTo(r.turn, dt, 3)
      }
      const sleeping = S.where === 'leaf' && deep
      if (!dark) { P.play('hug'); O.play('limp'); oranGoal = ORAN.hug }
      else if (sleeping) { P.play('sleep'); O.play('alive_sit'); oranGoal = ORAN.side }
      else {
        // 夜里奥兰隔一会儿就凑过来和 Punch 说几句悄悄话
        S.talk += dt
        const k = S.talk % 14
        if (k < 5) { O.play('talk'); P.play('sit', 0.8) } else { O.play('alive_sit'); P.play('look_up', 0.8) }
        oranGoal = ORAN.side
      }
      S.wait -= dt
      // 深夜在外面就回家；睡着了就一直睡到早上
      if (deep && S.where !== 'leaf') S.wait = Math.min(S.wait, 0)
      if (S.wait <= 0 && !(sleeping)) decide(deep)
      else if (S.wait <= 0) S.wait = 5
    }

    // 奥兰的位置慢慢挪到该在的地方（怀里、旁边、并排）
    const o = S.oranAt, g = oranGoal, k = g.snap ? 1 : Math.min(1, dt * (steered ? 7 : 2.5))
    for (let i = 0; i < 3; i++) o.pos[i] += (g.pos[i] - o.pos[i]) * k
    o.turn += (g.turn - o.turn) * k
    o.scale += (g.scale - o.scale) * k
    O.root.position.fromArray(o.pos)
    O.root.rotation.y = o.turn
    O.root.scale.setScalar(o.scale)
    pair.scale.setScalar(PAIR_SCALE * Math.max(0.001, S.fade))

    // 生命感：站在地上才让脚贴地；夜里奥兰活过来，白天它是玩具，不呼吸、不东张西望
    const hint = S.lifeHint ? S.lifeHint() : {}
    const onFoot = steered ? !!hint.grounded : S.where === 'walking'
    P.life.update(dt, { clip: P.clip, sleeping: P.clip === 'sleep', grounded: onFoot && STANDING.has(P.clip), ground: S.groundAt, interest: S.interest, still: hint.still || 0 })
    O.life.update(dt, { clip: O.clip, toy: !dark })
  }

  return { group: pair, update, state: S, fly: startFlight, door: home.door }
}
