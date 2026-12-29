// 山花：每个季节一片花（换季时只显示当季那一套），一簇簇开在花坡和山坡上，不铺满；
// 另有开花的灌木，和夜里会自己发柔光的月光花。岛很大，所以花都用实例网格：一种形状只画一次。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { COLOR, SEASONS } from '../../config/palette.js'
import { LAYOUT, MOUNTAINS, ROAD_LINES, pathDist, placeDist, riverDist, lakeDist, coastR } from '../../config/layout.js'
import { SIZE } from '../../config/scale.js'
import { mergeSimple } from '../terrain/island.js'
import { bloomGeometry } from './blooms.js'

const R = LAYOUT.island
const UP = new T.Vector3(0, 1, 0)

// 花的几种形状，都是单位大小，种的时候再缩放
function petalHead() {
  const parts = [], colors = []
  for (let p = 0; p < 5; p++) {
    const a = p * 1.2566
    parts.push(new T.OctahedronGeometry(1, 0).scale(0.55, 0.18, 0.38).rotateY(-a).translate(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6))
    colors.push(new T.Color(1, 1, 1))
  }
  parts.push(new T.OctahedronGeometry(1, 0).scale(0.3, 0.2, 0.3).translate(0, 0.08, 0))
  colors.push(new T.Color(1, 0.92, 0.6))
  return mergeSimple(parts, colors)
}
function puffHead() {
  return mergeSimple([new T.IcosahedronGeometry(1, 1).scale(0.75, 0.55, 0.75)], [new T.Color(1, 1, 1)])
}
function stem() {
  return mergeSimple([new T.OctahedronGeometry(1, 0).scale(0.012, 0.5, 0.012).translate(0, 0.5, 0)], [new T.Color(0.31, 0.54, 0.2)])
}
function bushLeaves() {
  const parts = [], colors = []
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3
    parts.push(new T.IcosahedronGeometry(0.55, 1).translate(Math.cos(a) * 0.3 * (k % 2), 0.5 + 0.25 * (k % 3) / 2, Math.sin(a) * 0.3 * (k % 2)))
    colors.push(new T.Color().setScalar(0.85 + 0.08 * k))
  }
  return mergeSimple(parts, colors)
}
function bushBlossoms() {
  const parts = [], colors = []
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4, u = (k % 5) / 5
    parts.push(new T.IcosahedronGeometry(0.075, 0).translate(Math.cos(a) * 0.62, 0.45 + 0.6 * u, Math.sin(a) * 0.62))
    colors.push(new T.Color(1, 1, 1))
  }
  return mergeSimple(parts, colors)
}

/** 在花坡附近挑一个能种花的点：不在路上、场地上、高台上，不贴着岛边。 */
function spot(draw, cx, cz, spread) {
  for (let t = 0; t < 8; t++) {
    const a = draw() * Math.PI * 2, d = spread * Math.sqrt(-2 * Math.log(1 - 0.98 * draw())) * 0.6
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, r = Math.hypot(x, z)
    if (r < LAYOUT.garden + 0.6 || r > R - 1.5 || r > coastR(x, z) - 6 || pathDist(x, z) < LAYOUT.pathWidth + 0.2 || placeDist(x, z).d < 0.3 || riverDist(x, z) < 2.2 || lakeDist(x, z).d < 0.6) continue
    return [x, z]
  }
  return null
}

function instanced(geo, mat, all) {
  // 按区块拆开，看不见的区块不画（第八轮）
  const cells = {}, group = new T.Group()
  for (const it of all) (cells[Math.floor((it.at.x + 120) / 40) + '|' + Math.floor((it.at.z + 120) / 40)] ||= []).push(it)
  for (const list of Object.values(cells)) group.add(patch(geo, mat, list))
  return group
}
function patch(geo, mat, list) {
  const mesh = new T.InstancedMesh(geo, mat, Math.max(1, list.length))
  const m = new T.Matrix4(), q = new T.Quaternion()
  list.forEach((it, i) => {
    q.setFromAxisAngle(UP, it.turn)
    m.compose(it.at, q, it.scale)
    mesh.setMatrixAt(i, m)
    if (it.color) mesh.setColorAt(i, it.color)
  })
  mesh.count = list.length
  mesh.receiveShadow = true
  return mesh
}

export function makeFlora(grain, islandY) {
  const draw = rng('flora')
  // 花坡：草地上一块块，外圈的山坡上多一些
  const patches = []
  for (let i = 0; i < 110; i++) {
    const a = draw() * Math.PI * 2, r = 8 + Math.sqrt(draw()) * (R - 12)
    patches.push([Math.cos(a) * r, Math.sin(a) * r, 2 + draw() * 3.5])
  }
  for (const mt of MOUNTAINS) {
    for (let k = 0; k < 3; k++) {
      const a = draw() * Math.PI * 2, d = mt.r * (0.4 + 0.5 * draw())
      patches.push([mt.x + Math.cos(a) * d, mt.z + Math.sin(a) * d, mt.r * 0.35])
    }
  }

  const leafMat = () => grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'leaf')
  const bloom = bloomGeometry()
  const shapes = { petal: bloom.petals, leaves: bloom.leaves, puff: puffHead(), stem: stem(), bush: bushLeaves(), blossom: bushBlossoms() }
  const sets = {}
  const fireflySpots = []
  for (const [key, season] of Object.entries(SEASONS)) {
    const colors = season.flowers.map(c => new T.Color(c))
    const petals = [], leaves = [], puffs = [], stems = [], bushes = [], blossoms = []
    const n = Math.round(9000 * season.amount)
    // 一丛丛自然散开：先挑丛心，每丛几株，大小朝向都不一样；一丛一个颜色，偶尔夹一株别的
    for (let i = 0; i < n;) {
      const [cx, cz, spread] = patches[Math.floor(draw() * patches.length)]
      const p = spot(draw, cx, cz, spread)
      if (!p) { i++; continue }
      const main = colors[(Math.floor(Math.abs(cx * 7 + cz * 3)) + Math.floor(draw() * 2)) % colors.length]
      const count = 3 + Math.floor(draw() * 8), sp = 0.1 + draw() * 0.25, puffy = draw() < 0.25
      for (let k = 0; k < count; k++, i++) {
        const a = draw() * 6.28, d = sp * Math.sqrt(-2 * Math.log(1 - 0.95 * draw()))
        const x = p[0] + Math.cos(a) * d, z = p[1] + Math.sin(a) * d
        const c = (draw() < 0.85 ? main : colors[Math.floor(draw() * colors.length)]).clone().multiplyScalar(0.9 + 0.2 * draw())
        const s = 0.85 + 0.9 * draw(), y = islandY(x, z), turn = draw() * 6.28
        const g = new T.Color().setRGB(0.85 + 0.25 * draw(), 0.9 + 0.2 * draw(), 0.85 + 0.2 * draw())
        leaves.push({ at: new T.Vector3(x, y - 0.01, z), turn, scale: new T.Vector3(s, s * (0.8 + 0.4 * draw()), s), color: g })
        if (puffy) puffs.push({ at: new T.Vector3(x, y + 0.12 * s, z), turn, scale: new T.Vector3(0.035 * s, 0.035 * s, 0.035 * s), color: c })
        else petals.push({ at: new T.Vector3(x, y - 0.01, z), turn, scale: new T.Vector3(s, s, s), color: c })
        if (key === 'summer' && i % 40 === 0) fireflySpots.push(new T.Vector3(x, y + 0.15, z))
      }
    }
    for (let i = 0; i < 160 * season.amount; i++) {
      const [cx, cz, spread] = patches[Math.floor(draw() * patches.length)]
      const p = spot(draw, cx, cz, spread * 1.4)
      if (!p) continue
      const s = 0.45 + 0.5 * draw(), at = new T.Vector3(p[0], islandY(p[0], p[1]), p[1]), turn = draw() * 6.28
      const leaf = new T.Color(key === 'autumn' ? 0x9a8a3a : key === 'winter' ? 0x6a7a5a : 0x4f8a34).multiplyScalar(0.85 + 0.3 * draw())
      bushes.push({ at, turn, scale: new T.Vector3(s, s, s), color: leaf })
      blossoms.push({ at, turn, scale: new T.Vector3(s, s, s), color: colors[Math.floor(draw() * colors.length)] })
    }
    const group = new T.Group()
    const twoSided = () => grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'leaf')
    group.add(instanced(shapes.leaves, twoSided(), leaves), instanced(shapes.petal, twoSided(), petals), instanced(shapes.puff, leafMat(), puffs),
      instanced(shapes.bush, leafMat(), bushes), instanced(shapes.blossom, leafMat(), blossoms))
    group.visible = false
    sets[key] = group
  }

  // 月光花：夜里自己发柔光，稀稀地开在路边和花坡边上
  const moonColors = COLOR.moonFlowers.map(c => new T.Color(c))
  const moonHeads = [], moonStems = []
  for (let i = 0; i < 1400; i++) {
    let x, z
    if (i % 2) {
      const L = ROAD_LINES[Math.floor(draw() * ROAD_LINES.length)].line, p = L[Math.floor(draw() * L.length)]
      const side = (draw() < 0.5 ? -1 : 1) * (LAYOUT.pathWidth + 0.3 + draw() * 0.6)
      x = p.x + p.dz * side; z = p.z - p.dx * side
    } else {
      const [cx, cz, spread] = patches[Math.floor(draw() * patches.length)]
      const p = spot(draw, cx, cz, spread); if (!p) continue
      ;[x, z] = p
    }
    if (pathDist(x, z) < LAYOUT.pathWidth + 0.1 || placeDist(x, z).d < 0.3 || Math.hypot(x, z) < LAYOUT.moat[1] + 0.3) continue
    const y = islandY(x, z), size = 0.07 + 0.03 * draw(), stemH = size * 3
    moonStems.push({ at: new T.Vector3(x, y, z), turn: 0, scale: new T.Vector3(1, stemH, 1) })
    const head = { at: new T.Vector3(x, y + stemH, z), turn: draw() * 6.28, scale: new T.Vector3(size, size, size), color: moonColors[i % 3] }
    moonHeads.push(head)
    if (i % 6 === 0) fireflySpots.push(head.at)
  }
  const moonMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xc8dcff, emissiveIntensity: 0 }), 'leaf')
  const moon = new T.Group()
  moon.add(instanced(shapes.stem, leafMat(), moonStems), instanced(shapes.petal, moonMat, moonHeads))

  const group = new T.Group()
  group.add(moon, ...Object.values(sets))
  return {
    group, fireflySpots,
    setSeason(key) { for (const [k, g] of Object.entries(sets)) g.visible = k === key },
    setNight(night) { moonMat.emissiveIntensity = 0.75 * night },
  }
}
