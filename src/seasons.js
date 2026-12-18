// 四季各有各的东西（第五轮；第六轮把飘落的花瓣、叶子和雪挪到 drift.js，全岛都下）：
//   春：一群燕子在看着的地方上空绕着飞；荷塘里是刚冒出来的小荷叶。
//   夏：湖里、睡莲池和护城河开满荷花，荷花上浮着淡粉的香气光点；花草上飞着蝴蝶；空气里很淡的暖光点；岛外一圈高高的积云。
//   秋：荷叶发黄。
//   冬：荷塘收起来。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng, glowTexture } from './kit/tools.js'
import { LAKES, LAYOUT } from './layout.js'
import { islandY } from './island.js'
import { birds, flap } from './centre.js'

const R = 32

export function makeSeasons(scene) {
  const draw = rng('seasons')
  const group = new T.Group()
  scene.add(group)
  // 春天的燕子：一群在看着的地方上空绕着飞（燕子是黑背白肚，用花园的鸟做法换个颜色）
  const swallowGroup = new T.Group(); group.add(swallowGroup)
  const swallows = birds(swallowGroup, { n: 14, x: 0, z: 0, y: 0, r0: 5, r1: 12, h0: 4, h1: 6 })
  for (const b of swallows) b.bird.traverse(o => { if (o.isMesh) o.material = new T.MeshLambertMaterial({ color: 0x2a3444 }) })

  // 荷塘：湖里、睡莲池里和护城河里的荷叶和荷花；夏天满开，春天只有小荷叶，秋天荷叶发黄、剩莲蓬，冬天没有
  const lotus = new T.Group(); group.add(lotus)
  const padGeo = new T.CircleGeometry(1, 18, 0.25, Math.PI * 2 - 0.25)
  padGeo.rotateX(-Math.PI / 2)
  const padMat = new T.MeshLambertMaterial({ color: 0x4f9a3e, side: T.DoubleSide })
  const pads = [], flowers = []
  const ponds = LAKES.map(L => ({ x: L.x, z: L.z, rx: L.rx, rz: L.rz, turn: L.turn || 0, y: (L.level ?? islandY(L.x, L.z)) + 0.04 }))
  for (const P of ponds) {
    const n = Math.round(P.rx * P.rz * 0.9)
    for (let k = 0; k < n; k++) {
      const a = draw() * 6.28, r = Math.sqrt(draw()) * 0.85
      const u = Math.cos(a) * r * P.rx, v = Math.sin(a) * r * P.rz
      const x = P.x + Math.cos(P.turn) * u + Math.sin(P.turn) * v, z = P.z - Math.sin(P.turn) * u + Math.cos(P.turn) * v
      pads.push([x, P.y, z, 0.35 + draw() * 0.4, draw() * 6.28])
      if (draw() < 0.35) flowers.push([x + 0.15, P.y, z + 0.1, 1.3 + draw() * 0.6])
    }
  }
  // 护城河一圈也种一些
  for (let k = 0; k < 90; k++) {
    const a = draw() * 6.28, r = LAYOUT.moat[0] + 0.35 + draw() * (LAYOUT.moat[1] - LAYOUT.moat[0] - 0.7)
    const x = Math.cos(a) * r, z = Math.sin(a) * r, y = LAYOUT.water + 0.04
    pads.push([x, y, z, 0.25 + draw() * 0.2, draw() * 6.28])
    if (draw() < 0.4) flowers.push([x + 0.1, y, z, 1.0 + draw() * 0.4])
  }
  const padMesh = new T.InstancedMesh(padGeo, padMat, pads.length)
  const mtx = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), pos = new T.Vector3(), UP = new T.Vector3(0, 1, 0)
  pads.forEach(([x, y, z, s, a], i) => { padMesh.setMatrixAt(i, mtx.compose(pos.set(x, y, z), q.setFromAxisAngle(UP, a), sc.set(s, 1, s))) })
  lotus.add(padMesh)
  // 荷花：几片尖尖的粉瓣围一圈往上翘，中间黄色的莲蓬；下面一根细茎把花托出水面
  const flowerGeo = (() => {
    const parts = []
    const petal = new T.SphereGeometry(1, 8, 6); petal.scale(0.07, 0.16, 0.035)
    for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 6; k++) {
      const g = petal.clone()
      g.rotateX(ring ? 0.35 : 0.75); g.translate(0, 0.13, 0.06 + ring * 0.0)
      g.rotateY(k / 6 * Math.PI * 2 + ring * 0.5)
      const col = []; for (let v = 0; v < g.attributes.position.count; v++) { const y = g.attributes.position.getY(v); const t = Math.min(1, y / 0.28); col.push(1, 0.85 - 0.35 * t, 0.9 - 0.25 * t) }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); parts.push(g)
    }
    const pod = new T.CylinderGeometry(0.05, 0.035, 0.05, 10); pod.translate(0, 0.12, 0)
    const pc = []; for (let v = 0; v < pod.attributes.position.count; v++) pc.push(0.95, 0.8, 0.3)
    pod.setAttribute('color', new T.Float32BufferAttribute(pc, 3)); parts.push(pod)
    const stem = new T.CylinderGeometry(0.012, 0.012, 0.25, 5); stem.translate(0, 0.0, 0)
    const sc2 = []; for (let v = 0; v < stem.attributes.position.count; v++) sc2.push(0.35, 0.6, 0.3)
    stem.setAttribute('color', new T.Float32BufferAttribute(sc2, 3)); parts.push(stem)
    return mergeColored(parts)
  })()
  const flowerMesh = new T.InstancedMesh(flowerGeo, new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb0c8, emissiveIntensity: 0.08 }), flowers.length)
  flowers.forEach(([x, y, z, s], i) => flowerMesh.setMatrixAt(i, mtx.compose(pos.set(x, y + 0.08 * s, z), q.setFromAxisAngle(UP, i), sc.set(s, s, s))))
  lotus.add(flowerMesh)
  // 荷风送香：荷花上面浮起来的淡粉光点
  const SCENT = Math.min(260, flowers.length * 3), sPos = new Float32Array(SCENT * 3), sSeed = []
  for (let i = 0; i < SCENT; i++) { const f = flowers[i % flowers.length]; sSeed.push([f[0], f[1], f[2], draw() * 6.28, draw()]) }
  const sGeo = new T.BufferGeometry(); sGeo.setAttribute('position', new T.BufferAttribute(sPos, 3))
  const sMat = new T.PointsMaterial({ map: glowTexture(), color: 0xffd0e0, size: 6, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })
  const scent = new T.Points(sGeo, sMat); scent.frustumCulled = false; lotus.add(scent)

  // 夏天的蝴蝶（第六轮）：一群在看着的地方附近的花草上面忽高忽低地飞，翅膀一扇一扇，颜色各不一样
  const BF = 70, BCOL = [0xf6c83a, 0xf28aa8, 0x6ab0f0, 0xffffff, 0xf0803a, 0xb08ae0]
  const wing = new T.CircleGeometry(0.16, 10)
  wing.scale(1, 1.25, 1); wing.translate(0.15, 0.02, 0); wing.rotateX(-Math.PI / 2)
  const wingMat = new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: 0x222222 })
  const wingsL = new T.InstancedMesh(wing, wingMat, BF), wingsR = new T.InstancedMesh(wing, wingMat, BF)
  const flies = []
  for (let i = 0; i < BF; i++) {
    flies.push({ x: (draw() - 0.5) * 40, z: (draw() - 0.5) * 40, h: 0.5 + draw() * 1.6, ph: draw() * 6.28, sp: 0.4 + draw() * 0.5, r: 1 + draw() * 2.5, flap: 14 + draw() * 8 })
    const c = new T.Color(BCOL[i % BCOL.length]); wingsL.setColorAt(i, c); wingsR.setColorAt(i, c)
  }
  for (const w of [wingsL, wingsR]) { w.frustumCulled = false; group.add(w) }
  // 夏天空气里很淡的暖光点，像阳光里的浮尘
  const WARM = 420, wPos = new Float32Array(WARM * 3), wSeed = []
  for (let i = 0; i < WARM; i++) { wSeed.push([(draw() - 0.5) * 60, 0.5 + draw() * 9, (draw() - 0.5) * 60, draw() * 6.28]) }
  const wGeo = new T.BufferGeometry(); wGeo.setAttribute('position', new T.BufferAttribute(wPos, 3))
  const wMat = new T.PointsMaterial({ map: glowTexture(), color: 0xffe0a0, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending })
  const warm = new T.Points(wGeo, wMat); warm.frustumCulled = false; group.add(warm)
  // 夏天岛外一圈高高的积云：一团团白棉花堆起来，底平顶鼓
  const cumulus = new T.Group(); group.add(cumulus)
  {
    const K = new T.Group()
    const cm = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdde8f6, emissiveIntensity: 0.35 })
    const ball = new T.IcosahedronGeometry(1, 2)
    for (let c = 0; c < 9; c++) {
      const a = c / 9 * Math.PI * 2 + draw() * 0.3, r = 140 + draw() * 25, cx = Math.cos(a) * r, cz = Math.sin(a) * r, base = 4 + draw() * 8
      for (let k = 0; k < 16; k++) {
        const s2 = 4 + draw() * 5, up = Math.pow(draw(), 0.7) * 10
        const m = new T.Mesh(ball, cm)
        m.position.set(cx + (draw() - 0.5) * 22 * (1 - up / 14), base + up + s2 * 0.4, cz + (draw() - 0.5) * 22 * (1 - up / 14))
        m.scale.set(s2 * 1.2, s2, s2 * 1.2)
        K.add(m)
      }
    }
    cumulus.add(K)
  }

  let time = 0, current = null
  const tmpQ = new T.Quaternion()
  function update(dt, night, season, pixelsPerUnit, focus) {
    time += dt
    if (season !== current) {
      current = season
      swallowGroup.visible = season === 'spring'
      wingsL.visible = wingsR.visible = warm.visible = cumulus.visible = season === 'summer'
      lotus.visible = season !== 'winter'
      flowerMesh.visible = season === 'summer'
      scent.visible = season === 'summer'
      padMat.color.set(season === 'autumn' ? 0x9a8a3a : season === 'spring' ? 0x7ab84a : 0x4f9a3e)
      pads.forEach(([x, y, z, s, a], i) => { const k = season === 'spring' ? 0.55 : 1; padMesh.setMatrixAt(i, mtx.compose(pos.set(x, y, z), q.setFromAxisAngle(UP, a), sc.set(s * k, 1, s * k))) })
      padMesh.instanceMatrix.needsUpdate = true
    }
    if (wingsL.visible) {
      flies.forEach((f, i) => {
        const a = f.ph + time * f.sp
        const x = focus.x + f.x + Math.sin(a) * f.r, z = focus.z + f.z + Math.cos(a * 1.3) * f.r
        const y = islandY(x, z) + f.h + 0.4 * Math.sin(time * 2 + f.ph)
        const flap = 0.15 + 1.1 * Math.abs(Math.sin(time * f.flap + f.ph))
        const yaw = Math.atan2(Math.cos(a), -Math.sin(a * 1.3) * 1.3)
        mtx.compose(pos.set(x, y, z), q.setFromEuler(new T.Euler(0, yaw, flap, 'YXZ')), sc.setScalar(night > 0.5 ? 0 : 1))
        wingsL.setMatrixAt(i, mtx)
        mtx.compose(pos.set(x, y, z), q.setFromEuler(new T.Euler(0, yaw + Math.PI, flap, 'YXZ')), sc.setScalar(night > 0.5 ? 0 : 1))
        wingsR.setMatrixAt(i, mtx)
      })
      wingsL.instanceMatrix.needsUpdate = wingsR.instanceMatrix.needsUpdate = true
      wSeed.forEach(([x, y, z, ph], i) => { wPos[i * 3] = focus.x + x + Math.sin(time * 0.2 + ph) * 1.5; wPos[i * 3 + 1] = y + Math.sin(time * 0.3 + ph * 2) * 0.6; wPos[i * 3 + 2] = focus.z + z + Math.cos(time * 0.17 + ph) * 1.5 })
      wGeo.attributes.position.needsUpdate = true
      wMat.opacity = (0.25 + 0.2 * Math.sin(time * 0.7) ** 2) * (1 - night)
      wMat.size = Math.max(2, 0.1 * pixelsPerUnit)
    }
    if (swallowGroup.visible) {
      swallowGroup.position.set(focus.x, focus.y || 0, focus.z)
      flap(swallows, time * 1.4)
    }
    if (scent.visible) {
      for (let i = 0; i < SCENT; i++) {
        const [x, y, z, ph, r] = sSeed[i], t = (time * 0.15 + r) % 1
        sPos[i * 3] = x + Math.sin(time * 0.5 + ph) * 0.4 + t * 0.8; sPos[i * 3 + 1] = y + 0.3 + t * 2.2; sPos[i * 3 + 2] = z + Math.cos(time * 0.4 + ph) * 0.4
      }
      sGeo.attributes.position.needsUpdate = true
      sMat.opacity = 0.35 + 0.35 * Math.sin(time * 0.8) ** 2
      sMat.size = Math.max(3, 0.12 * pixelsPerUnit)
    }
  }
  return { group, update }
}

// 把几块带颜色的几何体合成一块
function mergeColored(list) {
  const pos = [], nrm = [], col = [], idx = []
  let base = 0
  for (const g of list) {
    const gi = g
    const p = gi.attributes.position, n = gi.attributes.normal, c = gi.attributes.color
    for (let v = 0; v < p.count; v++) { pos.push(p.getX(v), p.getY(v), p.getZ(v)); nrm.push(n.getX(v), n.getY(v), n.getZ(v)); col.push(c.getX(v), c.getY(v), c.getZ(v)) }
    if (gi.index) for (let k = 0; k < gi.index.count; k++) idx.push(gi.index.getX(k) + base)
    else for (let k = 0; k < p.count; k++) idx.push(k + base)
    base += p.count
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  return g
}
