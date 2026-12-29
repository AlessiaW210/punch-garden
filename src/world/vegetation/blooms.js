// 真实一点的花（第四轮，2026-12-18）：每一株有三四片弯下来的细叶、一根花茎，顶上一朵五瓣花，
// 花瓣微微翘起、根部深一点尖上浅一点。种的时候一丛丛自然散开，大小、朝向、歪斜都不一样，不排成行。
// 叶子和花瓣分成两套实例网格：叶子随季节和明暗变绿的深浅，花瓣用每一株自己的颜色。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { blade, mergeColored } from '../terrain/island.js'

let cache = null
/** 一株花的叶子和花瓣（单位大小，约 0.14 高）。 */
export function bloomGeometry() {
  if (cache) return cache
  const draw = rng('bloom-shape')
  const dark = new T.Color(0.3, 0.5, 0.24), light = new T.Color(0.62, 0.8, 0.42)
  const leaves = []
  for (let k = 0; k < 4; k++) leaves.push(blade(0.07 + 0.04 * draw(), 0.016 + 0.006 * draw(), 0.9 + 0.6 * draw(), k * 1.6 + draw(), 0.55 + 0.3 * draw(), dark, light))
  leaves.push(blade(0.12, 0.004, 0.15, 0.3, 0.05, dark, light, 2))
  const petals = []
  const base = new T.Color(0.82, 0.82, 0.82), tip = new T.Color(1, 1, 1)
  for (let p = 0; p < 5; p++) {
    const a = p / 5 * Math.PI * 2
    const g = new T.OctahedronGeometry(1, 0).toNonIndexed()
    g.scale(0.032, 0.006, 0.018).translate(0.03, 0, 0).rotateZ(0.42).rotateY(-a).translate(0, 0.122, 0)
    const pp = g.attributes.position, col = []
    for (let i = 0; i < pp.count; i++) {
      const out = Math.hypot(pp.getX(i), pp.getZ(i)) / 0.06
      const c = base.clone().lerp(tip, Math.min(1, out))
      col.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    petals.push(g)
  }
  const heart = new T.OctahedronGeometry(1, 0).toNonIndexed().scale(0.013, 0.01, 0.013).translate(0, 0.128, 0)
  const hc = []
  for (let i = 0; i < heart.attributes.position.count; i++) hc.push(1.0, 0.86, 0.45)
  heart.setAttribute('color', new T.Float32BufferAttribute(hc, 3))
  petals.push(heart)
  cache = { leaves: mergeColored(leaves), petals: mergeColored(petals) }
  return cache
}

/**
 * spots: [[x, y, z, 颜色], ...]；返回一个组。
 * size：整体大小；花会在 0.7 到 1.3 倍之间随机，朝向和歪斜也随机。
 */
export function makeBlooms(grain, spots, size = 1, seed = 'blooms') {
  const draw = rng(seed)
  const { leaves, petals } = bloomGeometry()
  const leafMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'leaf')
  const petalMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'leaf')
  const n = Math.max(1, spots.length)
  const L = new T.InstancedMesh(leaves, leafMat, n), P = new T.InstancedMesh(petals, petalMat, n)
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), sc = new T.Vector3(), c = new T.Color(), g = new T.Color()
  spots.forEach(([x, y, z, col], i) => {
    const s = size * (0.7 + 0.6 * draw())
    e.set((draw() - 0.5) * 0.35, draw() * 6.28, (draw() - 0.5) * 0.35)
    m.compose(at.set(x, y - 0.01, z), q.setFromEuler(e), sc.set(s, s * (0.85 + 0.35 * draw()), s))
    L.setMatrixAt(i, m); P.setMatrixAt(i, m)
    P.setColorAt(i, c.set(col).multiplyScalar(0.9 + 0.2 * draw()))
    L.setColorAt(i, g.setRGB(0.85 + 0.25 * draw(), 0.9 + 0.2 * draw(), 0.85 + 0.2 * draw()))
  })
  L.count = P.count = spots.length
  L.receiveShadow = P.receiveShadow = true
  const group = new T.Group()
  group.add(L, P)
  return group
}

/** 在一块地方撒一丛丛的花：先挑几个丛心，每丛几株围着丛心自然散开，一丛一个颜色。 */
export function scatterClumps(draw, area, count, colors, inside) {
  const out = []
  let tries = 0
  while (out.length < count && tries++ < count * 6) {
    const [cx, cz] = area()
    const color = colors[Math.floor(draw() * colors.length)]
    const n = 3 + Math.floor(draw() * 7), spread = 0.08 + draw() * 0.16
    for (let k = 0; k < n; k++) {
      const a = draw() * 6.28, d = spread * Math.sqrt(-2 * Math.log(1 - 0.95 * draw()))
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d
      if (inside && !inside(x, z)) continue
      out.push([x, z, color])
    }
  }
  return out
}
