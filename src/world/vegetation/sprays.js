// 一枝一枝的叶片贴图（第九轮）：原来的树冠是圆球上贴小叶子，走近了很怪。现在树冠全用「叶片卡片」：
//   一张小方片上画着一小枝十来片叶子，边缘镂空，几百张朝不同方向散在枝头，就是一蓬真正的叶子，没有球。
// 四格：枫叶、银杏扇叶、普通圆叶、小花。颜色是浅灰白，季节的颜色在每棵树上乘上去。
// 全部在画布上自己画，没有用别人的贴图。这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'

// 枫叶的轮廓（右半边，从叶柄到叶尖），左半边照着翻过去
const HALF = [[0, -0.42], [0.26, -0.5], [0.62, -0.66], [0.46, -0.36], [0.56, -0.2], [1.0, -0.04], [0.8, 0.08], [0.88, 0.32], [0.5, 0.2], [0.4, 0.3], [0.5, 0.66], [0.28, 0.54], [0.18, 0.64], [0, 1.08]]
export const MAPLE = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y])]

const CELL = 512
function drawLeaf(g, kind, r, tone) {
  const c = k => `rgb(${[255, 250, 240].map(v => Math.round(Math.min(255, v * tone * k))).join()})`
  g.lineWidth = r * 0.07; g.lineCap = 'round'
  if (kind === 0) {
    g.beginPath(); MAPLE.forEach(([x, y], i) => i ? g.lineTo(x * r, -y * r) : g.moveTo(x * r, -y * r)); g.closePath(); g.fillStyle = c(1); g.fill()
    g.strokeStyle = c(0.72); g.beginPath(); for (const [x, y] of [[0, 0.95], [0.85, 0], [-0.85, 0], [0.5, -0.55], [-0.5, -0.55], [0, -1]]) { g.moveTo(0, r * 0.35); g.lineTo(x * r, -y * r) } g.lineWidth = r * 0.045; g.stroke()
  } else if (kind === 1) {
    g.beginPath(); g.moveTo(0, r * 0.75); g.quadraticCurveTo(-r * 0.5, 0, -r * 0.95, -r * 0.2); for (let i = 0; i <= 8; i++) { const a = -Math.PI * 0.94 + i / 8 * Math.PI * 0.88, q = r * (0.92 + (i % 2 ? 0.07 : 0) - (i === 4 ? 0.34 : 0)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q) } g.quadraticCurveTo(r * 0.5, 0, 0, r * 0.75); g.fillStyle = c(1); g.fill()
    g.strokeStyle = c(0.82); g.lineWidth = r * 0.03; g.beginPath(); for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.86 + i / 6 * Math.PI * 0.72; g.moveTo(0, r * 0.6); g.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8) } g.stroke()
    g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(0, r * 0.7); g.lineTo(0, r * 1.2); g.stroke()
  } else if (kind === 2) {
    g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 0.75, r * 0.4, -r * 0.55, -r * 0.6, 0, -r); g.bezierCurveTo(r * 0.55, -r * 0.6, r * 0.75, r * 0.4, 0, r); g.fillStyle = c(1); g.fill()
    g.strokeStyle = c(0.74); g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(0, r); g.lineTo(0, -r * 0.85); for (const y of [0.4, 0, -0.4]) { g.moveTo(0, y * r); g.lineTo(r * 0.36, (y - 0.25) * r); g.moveTo(0, y * r); g.lineTo(-r * 0.36, (y - 0.25) * r) } g.stroke()
  } else {
    g.fillStyle = c(1); for (let i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * Math.PI * 2); g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.38, r * 0.5, 0, 0, Math.PI * 2); g.fill(); g.restore() }
    g.fillStyle = c(0.72); g.beginPath(); g.arc(0, 0, r * 0.2, 0, Math.PI * 2); g.fill()
  }
}
let made = null
export function sprayTexture() {
  if (made) return made
  const c = document.createElement('canvas'); c.width = c.height = CELL * 2
  const g = c.getContext('2d', { willReadFrequently: true }), draw = rng('sprays')
  for (let kind = 0; kind < 4; kind++) {
    const ox = kind % 2 * CELL, oy = (kind >> 1) * CELL, n = [17, 22, 26, 30][kind], size = [74, 58, 60, 50][kind], list = []
    g.save(); g.beginPath(); g.rect(ox, oy, CELL, CELL); g.clip(); g.translate(ox + CELL / 2, oy + CELL / 2)
    g.strokeStyle = 'rgb(120,104,92)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.62, r = CELL * (0.3 + 0.08 * draw()); g.moveTo(0, CELL * 0.34); g.quadraticCurveTo(Math.cos(a) * r * 0.3, 0, Math.cos(a) * r, Math.sin(a) * r * 0.85) } g.stroke()
    for (let i = 0; i < n; i++) { const a = i * 2.39996 + draw() * 0.5, r = CELL * 0.36 * Math.sqrt((i + 0.4) / n); list.push([Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2 + (draw() - 0.5) * 1.3, size * (0.8 + 0.35 * draw()), 0.74 + 0.28 * draw()]) }
    list.sort((p, q) => p[4] - q[4])
    for (const [x, y, a, r, t] of list) { g.save(); g.translate(x, y); g.rotate(a); drawLeaf(g, kind, r, t); g.restore() }
    g.restore()
  }
  // 镂空的地方底色也涂成叶子的颜色，缩小以后边上不会发黑
  const px = g.getImageData(0, 0, CELL * 2, CELL * 2), d = px.data, out = new Uint8Array(d.length)
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a > 8) { out[i] = d[i]; out[i + 1] = d[i + 1]; out[i + 2] = d[i + 2] } else { out[i] = 214; out[i + 1] = 208; out[i + 2] = 200 } out[i + 3] = a }
  made = new T.DataTexture(out, CELL * 2, CELL * 2); made.colorSpace = T.SRGBColorSpace; made.generateMipmaps = true; made.minFilter = T.LinearMipmapLinearFilter; made.magFilter = T.LinearFilter; made.anisotropy = 4; made.needsUpdate = true
  return made
}
export function sprayMaterial(grain) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: sprayTexture(), alphaTest: 0.38 })
  // 离远了贴图缩小，镂空会越来越稀；按缩小的程度把透明度补回来，远看树冠还是一样密
  // 阳光透过叶子：背光的一面也带着叶子自己的颜色，不发黑
  const thru = { value: 0.2 }; m.userData.thru = thru
  m.onBeforeCompile = s => { s.uniforms.sprayThru = thru; s.fragmentShader = 'uniform float sprayThru;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * sprayThru;').replace('#include <alphatest_fragment>', '{ vec2 p = vMapUv * 1024.0; diffuseColor.a *= 1.0 + 0.3 * max(0.0, 0.5 * log2(max(dot(dFdx(p), dFdx(p)), dot(dFdy(p), dFdy(p))))); }\n#include <alphatest_fragment>') }
  grain.apply(m, 'leaf'); m.customProgramCacheKey = () => 'grain-leaf-spray'
  return m
}

/** 把一堆「树冠的团」换成叶片卡片。clumps: [{ m: 团的矩阵, n: 几张, size: 多大 }]，kind 是第几格。 */
export function sprayGeometry(clumps, kind, draw) {
  const P = [], N = [], C = [], U = [], I = [], u0 = kind % 2 * 0.5, v0 = (kind >> 1) * 0.5
  const mid = new T.Vector3(), c = new T.Vector3(), p = new T.Vector3(), d = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  let lo = 1e9, hi = -1e9
  for (const k of clumps) { c.setFromMatrixPosition(k.m); mid.add(c); lo = Math.min(lo, c.y); hi = Math.max(hi, c.y) }
  mid.divideScalar(clumps.length); mid.y -= 0.3
  for (const k of clumps) {
    c.setFromMatrixPosition(k.m)
    for (let i = 0; i < k.n; i++) {
      const y = 1 - 2 * (i + 0.5) / k.n, r = Math.sqrt(1 - y * y), t = i * 2.39996 + draw() * 0.8, deep = i % 4 === 3 ? 0.35 : 0.72 + 0.2 * draw()
      p.set(Math.sin(t) * r, y, Math.cos(t) * r).multiplyScalar(deep).applyMatrix4(k.m)
      // 卡片大致朝外、朝上，再各歪一点
      d.copy(p).sub(c).normalize().addScaledVector(up, k.flat ?? 0.5); d.x += (draw() - 0.5) * 0.9; d.y += (draw() - 0.5) * 0.5; d.z += (draw() - 0.5) * 0.9; d.normalize()
      a.crossVectors(Math.abs(d.y) > 0.95 ? b.set(1, 0, 0) : up, d).normalize(); b.crossVectors(d, a)
      const w = draw() * 6.28, cw = Math.cos(w), sw = Math.sin(w), s = k.size * (0.8 + 0.45 * draw()), first = P.length / 3
      n.copy(p).sub(mid).normalize().addScaledVector(up, 0.45).normalize()
      const tone = (0.66 + 0.34 * Math.min(1, (p.y - lo + 0.35) / (hi - lo + 0.5))) * (deep < 0.5 ? 0.62 : 1) * (0.92 + 0.22 * draw())
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const X = (x * cw - z * sw) * s * 0.5, Z = (x * sw + z * cw) * s * 0.5, sag = -0.1 * s * (x * z > 0 ? 1 : -0.4)
        P.push(p.x + a.x * X + b.x * Z + d.x * sag, p.y + a.y * X + b.y * Z + d.y * sag, p.z + a.z * X + b.z * Z + d.z * sag); N.push(n.x, n.y, n.z); C.push(tone, tone, tone); U.push(u0 + (x * 0.5 + 0.5) * 0.496 + 0.002, v0 + (z * 0.5 + 0.5) * 0.496 + 0.002)
      }
      I.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I)
  return g
}
/** 一片真正的枫叶（落在地上、飘在空中用），微微拱着。 */
export function mapleLeafGeometry() {
  const s = new T.Shape(); MAPLE.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y))
  const g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2)
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.22 * Math.abs(p.getX(i)) + 0.12 * Math.abs(p.getZ(i)))
  g.computeVertexNormals(); return g
}
