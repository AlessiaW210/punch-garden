// 中心高台：巴比伦式的砂岩圆台，神树种在这里。高台四面各有一段台阶下到草地，
// 石墙一层层错缝砌，顶上一圈压檐，台阶口不砌墙。
import * as T from 'three'
import { Batch, rng, smooth } from '../../kit/tools.js'
import { COLOR } from '../../config/palette.js'
import { SIZE } from '../../config/scale.js'
import { LAYOUT, pathDist } from '../../config/layout.js'
const TX = LAYOUT.tree.x, TZ = LAYOUT.tree.z

/** 高台土面在 (x, z) 处的高度。中间稍高。 */
export function groundY(x, z) {
  const r = Math.hypot(x, z) / SIZE.stage
  return LAYOUT.terraces[0].top - 0.03 + 0.16 * (1 - r * r) + 0.03 * Math.sin(x * 1.7 + z * 0.9)
}

/** 两个方向角差多少（0 到 π）。 */
export function turnGap(a, b) {
  const d = Math.abs(((a - b) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI)
  return d
}

/** 离最近的台阶口差多少角度。 */
function nearStair(x, z) {
  const p = Math.atan2(x, z)
  return Math.min(...LAYOUT.paths.map(a => turnGap(p, a)))
}

export function makeStage(grain) {
  const group = new T.Group()
  const draw = rng('stage')

  // 土面：一圈圈的环，颜色画在顶点上（草、树下的土、石板路）
  const rings = 26, seg = 96
  const pos = [], colr = [], idx = []
  const soil = new T.Color(COLOR.soil), grass = new T.Color(COLOR.grass), grassL = new T.Color(COLOR.grassLight)
  const paving = new T.Color(COLOR.path)
  for (let i = 0; i <= rings; i++) {
    const r = (i / rings) * SIZE.stage
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      pos.push(x, groundY(x, z), z)
      const patch = 0.5 + 0.5 * Math.sin(x * 1.3 + 0.4) * Math.cos(z * 1.1 - 0.7)
      const bare = Math.max(smooth(1.9, 0.7, Math.hypot(x - TX, z - TZ)), 0.7 * smooth(0.82, 0.97, patch))
      const c = grass.clone().lerp(grassL, 0.35 * smooth(0.3, 0.8, patch)).lerp(soil, bare)
      c.lerp(paving, smooth(LAYOUT.pathWidth + 0.15, LAYOUT.pathWidth - 0.1, pathDist(x, z)) * smooth(1.6, 2.2, r))
      c.multiplyScalar(0.62 + 0.38 * smooth(0.6, 2.6, Math.hypot(x - TX, z - TZ)))
      colr.push(c.r, c.g, c.b)
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg
    idx.push(a, b, c, b, d, c)   // 逆时针朝上
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colr, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const ground = new T.Mesh(g, grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'grass'))
  ground.receiveShadow = true
  group.add(ground)

  // 高台的墙、下面两层台地和大台阶都在 centre.js 里
  const B = new Batch()

  // 石头
  for (let i = 0; i < 9; i++) {
    const a = draw() * Math.PI * 2, r = 1.3 + draw() * 1.9
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.08 + 0.14 * draw()
    if (pathDist(x, z) < 0.8) continue
    B.rock(new T.Color(COLOR.stone).multiplyScalar(0.6 + 0.4 * draw()), x, groundY(x, z) + s * 0.3, z, s * 1.3, s, s * 1.1, draw() * 6)
  }
  group.add(B.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))

  // 草丛
  const G = new Batch()
  for (let i = 0; i < 1500; i++) {
    const a = draw() * Math.PI * 2, r = Math.sqrt(draw()) * (SIZE.stage - 0.15)
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    if (Math.hypot(x - TX, z - TZ) < 0.75 || (pathDist(x, z) < LAYOUT.pathWidth && r > 1.6)) continue
    const y = groundY(x, z)
    const tall = 0.07 + 0.1 * draw()
    const c = new T.Color(COLOR.grass).lerp(new T.Color(COLOR.grassLight), draw()).multiplyScalar(0.8 + 0.35 * draw())
    for (let b = 0; b < 3; b++) {
      G.dot(c, x + (draw() - 0.5) * 0.08, y + tall * 0.5, z + (draw() - 0.5) * 0.08, 0.022, tall, 0.022, draw() * 3, (draw() - 0.5) * 0.6)
    }
  }
  const tuftMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'leaf')
  group.add(G.mesh(tuftMat, false))
  return { group, tuftMat }
}
