// Punch 和奥兰。模型和动作在 Blender 里用 blender/friends.py 做出来，导出成 assets/*.glb。
//
// 他们一天怎么过：
//   早上从神树的摇篮叶上下来（走进树门，从门口出来），沿着路去八块地方，到一块就坐下歇一会儿，再去下一块。
//   白天：奥兰是一只玩偶，Punch 有时一路把它抱在怀里，有时拽着它的一只手拖在身后走（第五轮）。
//   夜里：奥兰活过来，跳下来和 Punch 并排走；歇脚时它左右看看、挥挥手，隔一会儿凑过来说悄悄话（他们俩的小秘密），Punch 抬头看星星。
//   深夜：两个一起回神树，走进树门，回到摇篮叶上，Punch 缩成一团睡着，奥兰陪着。
//   腾云驾雾（第四轮）：白天在一块地方歇够了，有时脚下聚起一朵小白云，Punch 抱着奥兰坐上去，
//   一路拖着淡淡的雾尾巴飞到花果山，落在群猴玩耍的草坪中间，和猴子们玩一会儿再坐云飞回来。
// 这个文件是自己新写的。
import * as T from 'three'
import { loadModel } from './models.js'
import { rng, glowTexture } from './kit/tools.js'
import { walkY, restSpot, treeToPlace, placeToPlace, placeToTree, nextPlace } from './routes.js'
import { PLACES } from './layout.js'

const CLOUD_CHANCE = 0.3     // 白天歇够了，有多大可能坐云去花果山
const CLOUD_UP = 12          // 云飞起来比两头高多少

// 模型里 Punch 站着约 1.0 高，坐着约 0.8；花园里坐高 0.42，所以缩到约一半
const PAIR_SCALE = 0.52
const SPEED = 0.8            // 走路的速度（每秒）。比真猴子快，不然从神树走到环路要好几分钟
const STRIDE = 1.7           // 走路动作放快多少倍，脚步和速度对上
const REST = { day: 22, night: 30 }   // 到一块地方歇多久（秒）

// 奥兰在 Punch 身边的位置（Punch 自己的坐标，面朝 +z）
const ORAN = {
  hug: { pos: [0, 0.02, 0.2], turn: Math.PI, scale: 0.72 },       // 抱在怀里，脸贴着 Punch
  side: { pos: [0.4, 0, 0.04], turn: -0.5, scale: 0.85 },         // 坐在旁边，侧过身对着 Punch
  walk: { pos: [0.42, 0, 0.0], turn: 0, scale: 0.85 },            // 并排走
  drag: { pos: [0.3, 0, -0.52], turn: 0.15, scale: 0.8 },         // 白天被 Punch 拽着一只手拖在身后
}

function prepare(gltf) {
  const root = gltf.scene
  root.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    o.frustumCulled = false
    o.material = new T.MeshLambertMaterial({ vertexColors: true })
  })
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
  return { root, mixer, play }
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
    S.punch = prepare(p)
    S.oran = prepare(o)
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

  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d }
  const high = (x, z) => S.heightOf ? S.heightOf(x, z) : walkY(x, z)
  function startFlight(to, spot, dur) {
    const from = S.rest || restSpot(S.where), end = spot || restSpot(to)
    const y0 = high(from.x, from.z), y1 = high(end.x, end.z)
    const top = Math.max(y0, y1) + CLOUD_UP
    const d = Math.hypot(end.x - from.x, end.z - from.z)
    S.fly = { from, end, y0, y1, top, t: 0, dur: dur || 6 + d / 7, to }
    S.where = 'flying'
    cloud.visible = true
    trail.visible = true
  }

  function startWalk(path, goal) {
    S.nextRest = path.rest || null
    S.drag = roll() < 0.5          // 白天这一趟是抱着走，还是拖着走
    S.path = path
    S.goal = goal
    S.seg = 0
    S.along = 0
    S.where = 'walking'
  }

  // 每次歇够了，决定下一步去哪
  function decide(deep) {
    if (S.where === 'leaf') {
      if (deep) { S.wait = 10; return }
      // 从摇篮叶下来：先在门口出现
      S.fading = 1
      S.fade = 0
      startWalk(treeToPlace(doorSpot(), 'village-east'), 'village-east')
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

  function update(dt, night, hour) {
    if (!S.ready) return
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
    else if (S.where === 'flying') {
      // 先在原地升起一点，再沿一条弯弯的弧线飞过去，最后慢慢落下
      const F = S.fly
      F.t += dt / F.dur
      const t = Math.min(1, F.t), e = t * t * (3 - 2 * t)
      const x = F.from.x + (F.end.x - F.from.x) * e, z = F.from.z + (F.end.z - F.from.z) * e
      const y = bez(F.y0, F.top, F.top, F.y1, t) + 0.35 * Math.sin(t * Math.PI)
      pair.position.set(x, y + 0.18, z)
      turnTo(Math.atan2(F.end.x - F.from.x, F.end.z - F.from.z), dt, 2)
      P.play('hug'); O.play('limp'); oranGoal = ORAN.hug
      // 云在脚下，起飞和落地时从小变大、从大变小
      const grow = Math.min(1, t * 8, (1 - t) * 8 + 0.15)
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
        S.where = F.to
        S.rest = F.end
        S.wait = F.to === 'huaguo' ? REST.day * 1.3 : REST.day
        cloud.visible = false
        trail.visible = false
        if (S.landed) S.landed(F.end)
      }
    } else if (S.where === 'walking') {
      const at = advance(SPEED * dt * (S.fading < 0 ? 0 : 1))
      pair.position.set(at.x, walkY(at.x, at.z), at.z)
      if (Math.hypot(at.dx, at.dz) > 1e-4) turnTo(Math.atan2(at.dx, at.dz), dt)
      if (dark) { P.play('walk', 0.4, STRIDE); O.play('walk', 0.4, STRIDE); oranGoal = ORAN.walk }
      else if (S.drag) { P.play('drag', 0.4, STRIDE); O.play('dragged', 0.4, STRIDE); oranGoal = ORAN.drag }
      else { P.play('carry', 0.4, STRIDE); O.play('limp', 0.4); oranGoal = ORAN.hug }
      if (at.done) {
        if (S.goal === 'tree') {
          // 走到门口：走进树里，回到摇篮叶
          if (S.fading === 0 && S.fade > 0) S.fading = -1
          if (S.fade === 0) { S.where = 'leaf'; S.wait = 4; S.fading = 1 }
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

    P.mixer.update(dt)
    O.mixer.update(dt)
  }

  return { group: pair, update, state: S, fly: startFlight, door: home.door }
}
