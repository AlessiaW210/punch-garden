// 超大观景风车（第六轮，2026-12-18）：夏天戏水乐园旁边的一座大地标。
//   塔身：八角形，上细下粗，一圈圈明黄、珊瑚红、天蓝的色带，几扇圆窗，门口一段台阶；
//   塔顶：一顶天蓝的尖帽子，帽檐一圈白色的花边，顶上一面小旗；
//   风车叶：四片大叶，每片是一格格的木框，格子里的帆布一片一个颜色（明黄、珊瑚红、天蓝、薄荷绿）；
//   座舱：每片叶子上挂两个敞口的小圆舱（叶中间一个、叶尖一个），像摩天轮一样始终正着；
//         叶子慢慢转，舱里坐着小猴子跟着转一圈，最低的时候贴近地面的上下客平台。
// 风车面朝岛中心，从花园里看过来正好是正面。
// 这个文件是自己新写的。
import * as T from 'three'
import { loadModel } from '../../core/models.js'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { rng } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { PLACES, placeDist, pathDist, riverDist, lakeDist } from '../../config/layout.js'
import { islandY, mountainH } from '../terrain/island.js'

const YELLOW = 0xf6c83a, CORAL = 0xf0705a, SKY = 0x5ab0ec, MINT = 0x6ccf9a, WHITE = 0xfbf6ec
const HUB = 11.5, BLADE = 10, SPEED = 0.12

/** 找一块空地：戏水乐园外面一圈，不压路、不压河湖、不在山上。 */
function findSpot() {
  const w = PLACES.find(p => p.id === 'water')
  const out = Math.atan2(w.x, w.z)
  for (const d of [17, 19, 21, 23, 15]) for (let k = 0; k < 24; k++) {
    const a = out + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22
    const x = w.x + Math.sin(a) * d, z = w.z + Math.cos(a) * d
    if (placeDist(x, z).d > 5 && pathDist(x, z) > 5 && riverDist(x, z) > 6 && lakeDist(x, z).d > 5 && mountainH(x, z) < 1 && Math.hypot(x, z) < 108) return { x, z }
  }
  return { x: w.x + Math.sin(out) * 18, z: w.z + Math.cos(out) * 18 }
}
export const WINDMILL = findSpot()

export function makeWindmill(scene, grain) {
  const draw = rng('windmill')
  const group = new T.Group()
  const { x, z } = WINDMILL
  const y = islandY(x, z) - 0.05
  group.position.set(x, y, z)
  group.rotation.y = Math.atan2(-x, -z)     // 正面（+z）朝岛中心
  scene.add(group)
  const mat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')

  // ---------- 塔身、塔顶、台阶和平台 ----------
  const K = new Kit()
  K.put(G.cyl8, shade(WHITE, 0.92), 0, 0.25, 0, 4.2, 0.5, 4.2)              // 石台
  const rings = 9
  for (let i = 0; i < rings; i++) {
    const t0 = i / rings, h = HUB - 0.6, r0 = 3.2 - 1.6 * t0, r1 = 3.2 - 1.6 * (t0 + 1 / rings)
    const col = [YELLOW, CORAL, SKY][i % 3]
    const seg = new T.CylinderGeometry(r1, r0, h / rings, 8)
    K.put(seg, col, 0, 0.5 + h * (t0 + 0.5 / rings), 0, 1, 1, 1, Math.PI / 8)
    K.put(G.cyl8, WHITE, 0, 0.5 + h * (t0 + 1 / rings), 0, r1 + 0.06, 0.08, r1 + 0.06, Math.PI / 8)
  }
  // 圆窗和门
  for (let i = 1; i < rings - 1; i += 2) {
    const t = (i + 0.5) / rings, r = 3.2 - 1.6 * t, h = 0.5 + (HUB - 0.6) * t
    for (const a of [0.4, Math.PI - 0.4, Math.PI + 1.2]) {
      K.put(G.cyl, WHITE, Math.sin(a) * r, h, Math.cos(a) * r, 0.36, 0.08, 0.36, a, Math.PI / 2)
      K.put(G.cyl, 0x3a5a7a, Math.sin(a) * (r + 0.02), h, Math.cos(a) * (r + 0.02), 0.26, 0.08, 0.26, a, Math.PI / 2)
    }
  }
  K.put(G.box, 0x8a5a3a, 0, 1.4, 3.05, 1.2, 1.8, 0.2)
  K.put(G.cyl, 0x8a5a3a, 0, 2.3, 3.05, 0.6, 0.2, 0.6, 0, Math.PI / 2)
  // 塔顶：天蓝尖帽 + 白花边 + 小旗
  K.put(G.cyl8, WHITE, 0, HUB - 0.2, 0, 2.0, 0.3, 2.0, Math.PI / 8)
  K.put(G.cone, SKY, 0, HUB + 1.6, 0, 2.2, 3.0, 2.2, Math.PI / 8)
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; K.put(G.ball, WHITE, Math.sin(a) * 2.1, HUB + 0.1, Math.cos(a) * 2.1, 0.22, 0.16, 0.22) }
  K.put(G.cyl8, 0x8a7a6a, 0, HUB + 3.6, 0, 0.04, 1.4, 0.04)
  K.put(G.box, CORAL, 0.35, HUB + 4.0, 0, 0.7, 0.4, 0.03)
  // 轴：从塔顶伸出来，正对前面
  K.put(G.cyl, 0x6a5a4a, 0, HUB, 2.4, 0.38, 2.6, 0.38, 0, Math.PI / 2)
  // 上下客平台：叶尖最低时贴着它，一段小台阶上去，一圈白栏杆
  const deckZ = 4.4, deckY = 0.12
  K.put(G.box, shade(0xc8946a, 1.1), 0, deckY, deckZ, 3.4, 0.2, 2.4)
  for (const sx of [-1.65, 1.65]) for (let k = 0; k < 6; k++) K.put(G.cyl8, WHITE, sx, deckY + 0.4, deckZ - 1.1 + k * 0.44, 0.04, 0.8, 0.04)
  for (const sx of [-1.65, 1.65]) K.put(G.box, WHITE, sx, deckY + 0.8, deckZ, 0.06, 0.06, 2.3)
  group.add(K.mesh(mat))

  // ---------- 四片叶子（一起转） ----------
  const rotor = new T.Group()
  rotor.position.set(0, HUB, 3.7)
  group.add(rotor)
  const B = new Kit()
  B.put(G.cyl, YELLOW, 0, 0, 0, 0.75, 0.5, 0.75, 0, Math.PI / 2)
  B.put(G.ball, CORAL, 0, 0, 0.3, 0.4)
  const sails = [YELLOW, CORAL, SKY, MINT]
  for (let b = 0; b < 4; b++) {
    const a = b * Math.PI / 2
    const along = new T.Vector3(Math.sin(a), Math.cos(a), 0), across = new T.Vector3(Math.cos(a), -Math.sin(a), 0)
    const P = (u, v, w = 0) => along.clone().multiplyScalar(u).addScaledVector(across, v).add(new T.Vector3(0, 0, w))
    // 主梁
    B.beam(0x8a5a3a, P(0.6, 0).toArray(), P(BLADE, 0).toArray(), 0.14)
    // 一格格的木框，格子里一片片彩色帆布（越往外越宽一点）
    const cells = 8
    for (let k = 0; k < cells; k++) {
      const u0 = 1.6 + (BLADE - 1.8) * k / cells, u1 = 1.6 + (BLADE - 1.8) * (k + 1) / cells
      const w = 1.3 + 0.35 * k / cells
      const mid = P((u0 + u1) / 2, w / 2 + 0.1, -0.05)
      const col = sails[(b + k) % 4]
      B.put(G.box, k % 2 ? col : shade(col, 1.08), mid.x, mid.y, mid.z, w * 0.94, (u1 - u0) * 0.9, 0.05, 0, 0, -a)
      B.beam(0x7a4a2a, P(u0, 0.1).toArray(), P(u0, w + 0.15).toArray(), 0.05)
    }
    B.beam(0x7a4a2a, P(1.6, 1.4).toArray(), P(BLADE, 1.8).toArray(), 0.06)
  }
  rotor.add(B.mesh(mat))

  // ---------- 座舱：始终正着，挂在叶子的中间和叶尖 ----------
  const cabins = []
  const CAB = [CORAL, SKY, YELLOW, MINT]
  const cabinGeo = (() => {
    const C = new Kit()
    C.put(G.cyl, 0xffffff, 0, -1.25, 0, 0.62, 0.55, 0.62)              // 圆舱身（颜色由每个舱自己乘）
    C.put(G.cyl, WHITE, 0, -0.96, 0, 0.66, 0.06, 0.66)                  // 白边
    C.put(G.cyl, 0x8a7a6a, 0, -1.54, 0, 0.5, 0.06, 0.5)
    C.put(G.cyl, 0xf6eee0, 0, -1.36, 0, 0.55, 0.05, 0.55)              // 座板
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; C.beam(0xd8c8b0, [Math.sin(a) * 0.55, -0.98, Math.cos(a) * 0.55], [0, 0, 0], 0.025) }
    C.put(G.dome, 0xffffff, 0, -0.05, 0, 0.5, 0.25, 0.5)                // 小顶篷
    return C.mesh(null).geometry
  })()
  for (let b = 0; b < 4; b++) for (const r of [BLADE * 0.55, BLADE * 0.98]) {
    const m = new T.Mesh(cabinGeo, new T.MeshLambertMaterial({ vertexColors: true, color: CAB[(b + (r > 6 ? 1 : 0)) % 4] }))
    m.castShadow = true
    const holder = new T.Group()
    holder.add(m)
    group.add(holder)
    cabins.push({ holder, phase: b * Math.PI / 2 + (r > 6 ? 0 : 0.0), r, mesh: m })
  }

  // 舱里的小猴子：Punch 的同类，坐着跟着转
  const riders = []
  loadModel('macaque-kid').then(g => {
    const sit = g.animations.find(c => c.name === 'sit'), look = g.animations.find(c => c.name === 'look_up')
    cabins.forEach((c, i) => {
      if (i % 4 === 3) return       // 留几个空舱
      for (let k = 0; k < (i % 3 === 0 ? 2 : 1); k++) {
        const root = cloneSkinned(g.scene)
        root.traverse(o => { if (o.isMesh) { o.material = new T.MeshLambertMaterial({ vertexColors: true }); o.frustumCulled = false } })
        root.scale.setScalar(0.78)
        root.position.set(k ? 0.25 : -0.15, -1.32, k ? -0.15 : 0.1)
        root.rotation.y = k ? 0.6 : -0.3
        c.holder.add(root)
        const mixer = new T.AnimationMixer(root)
        const act = mixer.clipAction(i % 2 ? look : sit).play()
        act.time = draw() * act.getClip().duration
        riders.push(mixer)
      }
    })
  })

  let angle = 0, rush = 1
  const hub = new T.Vector3(0, HUB, 4.4)
  function update(dt) {
    angle += dt * SPEED * rush
    rotor.rotation.z = -angle
    for (const c of cabins) {
      const a = c.phase + angle
      c.holder.position.set(hub.x + Math.sin(a) * c.r, hub.y + Math.cos(a) * c.r, hub.z)
      // 轻轻晃一晃，像真的挂着
      c.holder.rotation.z = 0.06 * Math.sin(a * 2 + 1)
    }
    for (const m of riders) m.update(dt)
  }
  update(0)
  // 给 Punch 留的两个空舱都在叶尖；rush 是转得快慢（来接他的时候快一点）
  const free = cabins.filter((c, i) => i % 4 === 3)
  const low = c => { const a = (c.phase + angle) % (Math.PI * 2); return Math.PI - a }   // 离最低点还差多少角度（0 就是正停在平台上）
  return { group, update, free, low, deck: new T.Vector3(0, deckY + 0.1, deckZ), setRush: k => { rush = k } }
}
