// 路灯：沿四条路和环路一盏盏立着，木杆、小屋顶、暖黄的灯罩。
// 没有真的点光源：灯罩自发光，旁边一团加色的光晕，地上一圈加色的光斑。天一暗就慢慢亮起来。
import * as T from 'three'
import { Batch, glowTexture } from '../../kit/tools.js'
import { COLOR } from '../../config/palette.js'
import { LAYOUT, PLACES, ROAD_LINES, pathDist, placeDist, riverDist, lakeDist } from '../../config/layout.js'
import { SIZE } from '../../config/scale.js'

export function lampSpots() {
  const spots = []
  const near = (x, z, d) => spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < d)
  // 八块地方四周各一圈
  for (const p of PLACES) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2
      spots.push([p.x + Math.sin(a) * (p.size + 0.7), p.z + Math.cos(a) * (p.size + 0.7)])
    }
  }
  // 四条大路两边，左右交错
  // 弯弯的路两边，左右交错，过河的地方不立
  for (const R of ROAD_LINES) {
    let side = 1
    for (let i = 4; i < R.line.length; i += 11) {
      const p = R.line[i], off = side * (LAYOUT.pathWidth + 0.35)
      const x = p.x + p.dz * off, z = p.z - p.dx * off
      side = -side
      if (placeDist(x, z).d < 1.5 || near(x, z, 2) || riverDist(x, z) < 3 || lakeDist(x, z).d < 1) continue
      spots.push([x, z])
    }
  }
  // 两圈环路
  for (const ring of LAYOUT.rings) {
    const n = Math.round((2 * Math.PI * ring) / 5.5)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.11
      const rr = ring + LAYOUT.pathWidth + 0.35
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr
      if (placeDist(x, z).d < 1.5 || near(x, z, 2)) continue
      spots.push([x, z])
    }
  }
  // 高台上神树周围四盏
  for (let i = 0; i < 4; i++) {
    const a = LAYOUT.paths[i] + Math.PI / 4
    spots.push([Math.sin(a) * (SIZE.stage - 0.6), Math.cos(a) * (SIZE.stage - 0.6)])
  }
  return spots.filter(([x, z]) => pathDist(x, z) > LAYOUT.pathWidth + 0.1)
}

export function makeLamps(grain, height) {
  const spots = lampSpots()
  const glow = glowTexture()
  const B = new Batch()
  const post = new T.Color(COLOR.lampPost)
  const G = new Batch()
  const pools = []
  for (const [x, z] of spots) {
    const y = height(x, z)
    B.box(post.clone().multiplyScalar(0.8), x, y + 0.06, z, 0.22, 0.12, 0.22)
    B.pole(post, x, y + 0.8, z, 0.045, 1.6, 0.045)
    B.box(post, x, y + 1.62, z, 0.3, 0.04, 0.3)
    B.shape(new T.ConeGeometry(0.24, 0.16, 4), post, x, y + 1.72, z, 1, 1, 1, Math.PI / 4)
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(post, x + cx * 0.1, y + 1.47, z + cz * 0.1, 0.025, 0.28, 0.025)
    G.box(new T.Color(COLOR.lampGlass), x, y + 1.47, z, 0.17, 0.25, 0.17)
    pools.push(new T.Vector3(x, y, z))
  }
  const posts = B.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls'))
  const glassMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: COLOR.lampGlass, emissiveIntensity: 0 })
  const lanterns = G.mesh(glassMat, false)

  // 灯旁的光晕和地上的光斑，都是加色的面片，攒成一个网格
  const pos = [], uv = [], idx = []
  const quad = (corners) => {
    const first = pos.length / 3
    for (const [px, py, pz, u, v] of corners) { pos.push(px, py, pz); uv.push(u, v) }
    idx.push(first, first + 1, first + 2, first + 2, first + 1, first + 3)
  }
  for (const p of pools) {
    const r = 1.7, gy = p.y + 0.06
    quad([[p.x - r, gy, p.z - r, 0, 0], [p.x + r, gy, p.z - r, 1, 0], [p.x - r, gy, p.z + r, 0, 1], [p.x + r, gy, p.z + r, 1, 1]])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const poolMat = new T.MeshBasicMaterial({ map: glow, color: COLOR.lampGlass, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const poolMesh = new T.Mesh(geo, poolMat)

  // 灯罩外面一团柔光（点精灵）。正交相机下点的大小是像素，所以每帧按「一个单位多少像素」换算
  const haloGeo = new T.BufferGeometry()
  haloGeo.setAttribute('position', new T.Float32BufferAttribute(pools.flatMap(p => [p.x, p.y + 1.47, p.z]), 3))
  const haloMat = new T.PointsMaterial({ map: glow, color: COLOR.lampGlass, size: 1.3, sizeAttenuation: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })
  const halos = new T.Points(haloGeo, haloMat)

  const group = new T.Group()
  group.add(posts, lanterns, poolMesh, halos)
  return {
    group, spots,
    setNight(night, pixelsPerUnit) {
      const on = Math.min(1, Math.max(0, (night - 0.15) / 0.5))
      glassMat.emissiveIntensity = 1.4 * on
      poolMat.opacity = 0.42 * on
      haloMat.opacity = 0.55 * on
      haloMat.size = 1.3 * pixelsPerUnit
    },
  }
}
