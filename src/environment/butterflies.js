// 蝴蝶（第九轮重做）。原来的翅膀是两片圆片。现在每种蝴蝶照着真的蝴蝶画：前翅、后翅的轮廓是曲线，
// 翅脉、黑边、白点、眼斑都画在一张图上，边缘镂空；身子细长，有两根触角。飞的时候扇几下、滑一下，忽高忽低，会停在花上慢慢开合翅膀。
// 六种：帝王蝶（橙、黑脉）、蓝闪蝶、凤蝶（黄底黑纹，带尾突）、菜粉蝶、孔雀蛱蝶（红、大眼斑）、紫斑蝶。
// 没有用素材库，图案全部在画布上自己画。这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../kit/tools.js'

const S = 256, TAU = Math.PI * 2
// 右半边翅膀的轮廓（0 到 1 的格子里，身子在左边 x=0，头朝上）：前翅和后翅各一段贝塞尔
const FORE = [[0.02, 0.44], [0.1, 0.3, 0.45, 0.02, 0.9, 0.06], [1.0, 0.1, 0.88, 0.34, 0.78, 0.46], [0.5, 0.56, 0.2, 0.54, 0.02, 0.5]]
const HIND = [[0.02, 0.48], [0.3, 0.46, 0.66, 0.46, 0.74, 0.58], [0.8, 0.74, 0.62, 0.92, 0.42, 0.94], [0.2, 0.92, 0.1, 0.7, 0.02, 0.54]]
const SWAL = [[0.02, 0.48], [0.3, 0.46, 0.66, 0.46, 0.72, 0.58], [0.74, 0.7, 0.62, 0.76, 0.6, 0.8], [0.6, 0.88, 0.66, 0.96, 0.6, 0.99], [0.54, 1.0, 0.52, 0.9, 0.48, 0.86], [0.3, 0.88, 0.1, 0.7, 0.02, 0.54]]
const path = (g, P) => { g.beginPath(); g.moveTo(P[0][0] * S, P[0][1] * S); for (const b of P.slice(1)) g.bezierCurveTo(...b.map(v => v * S)); g.closePath() }
const KINDS = [
  { a: '#ffb02e', b: '#f0621a', edge: '#1c1410', vein: 2.6, dots: '#fff8ea' },
  { a: '#7fe0ff', b: '#1c62e8', edge: '#0c1430', vein: 0.8, dots: '#dff4ff' },
  { a: '#fff08a', b: '#f8cf2c', edge: '#17130e', vein: 2, dots: '#fff2a0', stripes: true, tail: true, eye: ['#e8482a', '#3a7ad8'] },
  { a: '#ffffff', b: '#f2f6e4', edge: '#f2f4ea', vein: 0.6, dots: null, spot: '#3a3a36', tip: '#4a4a46' },
  { a: '#e8502a', b: '#b0301c', edge: '#3a2018', vein: 1, dots: null, eye: ['#4a8af0', '#f8e08a'], big: true },
  { a: '#c88af8', b: '#6a3ad8', edge: '#221240', vein: 1.2, dots: '#f6ecff' },
]
function wingArt(g, K, draw) {
  for (const [P, hind] of [[K.tail ? SWAL : HIND, true], [FORE, false]]) {
    g.save(); path(g, P); g.clip()
    const grd = g.createRadialGradient(0, S * 0.47, 0, 0, S * 0.47, S * 0.95); grd.addColorStop(0, K.a); grd.addColorStop(0.55, K.b); grd.addColorStop(1, K.b); g.fillStyle = grd; g.fillRect(0, 0, S, S)
    // 细细的鳞粉
    for (let i = 0; i < 900; i++) { g.globalAlpha = 0.1; g.fillStyle = i % 2 ? '#ffffff' : '#000000'; g.fillRect(draw() * S, draw() * S, 1.5, 1.5) } g.globalAlpha = 1
    // 翅脉：从翅根散到边上
    g.strokeStyle = K.edge; g.lineWidth = K.vein; g.globalAlpha = K.vein > 1.5 ? 1 : 0.5
    for (let i = 0; i < 7; i++) { const a = hind ? 0.12 + i * 0.2 : -0.98 + i * 0.16, x = Math.cos(a) * S, y = S * 0.48 + Math.sin(a) * S; g.beginPath(); g.moveTo(0, S * 0.48); g.quadraticCurveTo(x * 0.4, S * 0.48 + (y - S * 0.48) * 0.3, x, y); g.stroke() }
    g.globalAlpha = 1
    if (K.stripes && !hind) { g.lineWidth = 11; for (let i = 0; i < 4; i++) { const x = S * (0.24 + i * 0.16); g.beginPath(); g.moveTo(x + 26, 0); g.lineTo(x - 10, S * (0.42 - i * 0.02)); g.stroke() } }
    // 外缘一圈深色，里面一排小白点
    g.strokeStyle = K.edge; g.lineWidth = K.dots ? 34 : 14; path(g, P); g.stroke()
    if (K.tip && !hind) { g.fillStyle = K.tip; g.beginPath(); g.ellipse(S * 0.94, S * 0.06, 46, 36, 0.5, 0, TAU); g.fill() }
    if (K.spot) { g.fillStyle = K.spot; g.beginPath(); g.arc(S * 0.5, S * (hind ? 0.62 : 0.3), 10, 0, TAU); g.fill() }
    if (K.eye) { const list = K.big ? [hind ? [0.5, 0.7, 24] : [0.76, 0.17, 26]] : hind ? [[0.4, 0.82, 12]] : []; for (const [x, y, r] of list) { g.fillStyle = K.edge; g.beginPath(); g.arc(x * S, y * S, r * 1.25, 0, TAU); g.fill(); g.fillStyle = K.eye[1]; g.beginPath(); g.arc(x * S, y * S, r, 0, TAU); g.fill(); g.fillStyle = K.eye[0]; g.beginPath(); g.arc(x * S, y * S, r * 0.66, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * S - r * 0.2, y * S - r * 0.2, r * 0.2, 0, TAU); g.fill() } }
    g.restore()
    if (K.dots) { g.save(); path(g, P); g.clip(); g.fillStyle = K.dots; const L = hind ? [[0.71, 0.6], [0.7, 0.69], [0.64, 0.79], [0.55, 0.87], [0.44, 0.9]] : [[0.62, 0.11], [0.72, 0.085], [0.83, 0.09], [0.88, 0.16], [0.85, 0.25], [0.8, 0.34], [0.76, 0.42]]; L.forEach(([x, y], i) => { g.beginPath(); g.ellipse(x * S * 0.965, y * S, i % 2 ? 4 : 5.5, i % 2 ? 4 : 5, 0, 0, TAU); g.fill() }); g.restore() }
  }
}
function atlas() {
  const c = document.createElement('canvas'); c.width = S * KINDS.length; c.height = S
  const g = c.getContext('2d'), draw = rng('butterfly-art')
  KINDS.forEach((K, i) => { g.save(); g.translate(i * S, 0); g.beginPath(); g.rect(0, 0, S, S); g.clip(); wingArt(g, K, draw); g.restore() })
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t
}

export function makeButterflies({ scene, world, flowers }) {
  const draw = rng('butterflies-9'), N = 84, group = new T.Group(); scene.add(group)
  // 一只：两片翅膀（各一张细分的小片，略带弧度）、身子、触角。wing.x 是哪边，翅膀的开合在着色器里转
  const P = [], U = [], W = [], I = [], col = []
  const A = 0.16
  for (const s of [-1, 1]) { const n = 4, f = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n, v = j / n; P.push(s * u * A, 0.012 * Math.sin(u * 3), (0.5 - v) * A * 1.05); U.push(u, 1 - v); W.push(s); col.push(1, 1, 1) } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = f + i * (n + 1) + j; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1) } }
  // 身子：六边形的细梭子，贴图坐标给 -1，着色器里当纯色
  { const seg = 6, prof = [[-0.056, 0.002], [-0.03, 0.007], [0.0, 0.009], [0.022, 0.011], [0.036, 0.007], [0.046, 0.0085], [0.056, 0.002]], f = P.length / 3; prof.forEach(([z, r]) => { for (let i = 0; i < seg; i++) { const a = i / seg * TAU; P.push(Math.cos(a) * r, Math.sin(a) * r, z); U.push(-1, -1); W.push(0); col.push(0.16, 0.12, 0.1) } }); for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = f + k * seg + i, b = f + k * seg + j; I.push(a, b, b + seg, a, b + seg, a + seg) }
    for (const s of [-1, 1]) { const b = P.length / 3; for (const [x, y, z] of [[0, 0.004, 0.052], [0.002, 0.004, 0.052], [s * 0.022, 0.02, 0.094], [s * 0.0265, 0.02, 0.096]]) { P.push(x, y, z); U.push(-1, -1); W.push(0); col.push(0.12, 0.1, 0.09) } I.push(b, b + 1, b + 3, b, b + 3, b + 2) } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setAttribute('side1', new T.Float32BufferAttribute(W, 1)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(I); geo.computeVertexNormals()
  const pose = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2); geo.setAttribute('pose', pose)      // [翅膀开合的角度, 第几种]
  const mat = new T.MeshLambertMaterial({ map: atlas(), vertexColors: true, side: T.DoubleSide, alphaTest: 0.5, emissive: 0xffffff, emissiveIntensity: 0.16 })
  mat.onBeforeCompile = s => {
    s.vertexShader = 'attribute float side1; attribute vec2 pose; varying float vPlain;\n' + s.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n vPlain = uv.x < -0.5 ? 1.0 : 0.0; vMapUv = vec2((max(uv.x, 0.0) * 0.98 + 0.01 + pose.y) / ${KINDS.length}.0, uv.y);`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n if (side1 != 0.0) { float d = abs(position.x), a = pose.x + d * 1.2 * cos(pose.x); transformed.x = side1 * d * cos(a); transformed.y += d * sin(a); }')
    s.fragmentShader = 'varying float vPlain;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if (vPlain < 0.5) {\n#include <map_fragment>\n}').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb * (1.0 - vPlain);')
  }
  const mesh = new T.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.castShadow = true; group.add(mesh)
  const list = Array.from({ length: N }, (_, i) => ({ x: (draw() - 0.5) * 30, y: 0, z: (draw() - 0.5) * 30, a: draw() * TAU, ph: draw() * TAU, t: draw() * 4, sit: 0, s: 1 + 0.5 * draw(), kind: i % KINDS.length, h: 0.5 + draw() * 1.3, want: draw() * TAU, flower: null, new: true }))
  list.forEach((b, i) => pose.setY(i, b.kind))
  const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), gap = d => ((d % TAU) + TAU + Math.PI) % TAU - Math.PI
  // 花按 4 一格存，找近处的花快一点
  const cells = new Map(), cell = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4)
  for (const f of flowers) { const k = cell(f.x, f.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(f) }
  let t = 0
  return { mesh, list, update(dt, night, season, rain, focus) {
    const count = season === 'winter' || night > 0.5 || rain > 0.35 ? 0 : season === 'autumn' ? 30 : N
    mesh.visible = count > 0; if (!mesh.visible) return
    t += dt
    list.forEach((b, i) => {
      if (i >= count) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return }
      const dx = b.x - focus.x, dz = b.z - focus.z
      if (b.new || Math.hypot(dx, dz) > 19) { const a = Math.random() * TAU, r = b.new ? 2 + Math.random() * 15 : 15 + Math.random() * 3; b.x = focus.x + Math.sin(a) * r; b.z = focus.z + Math.cos(a) * r; b.y = world.ground(b.x, b.z) + b.h; b.sit = 0; b.flower = null; b.new = false }
      let wing
      if (b.sit > 0) { b.sit -= dt; wing = 0.95 + 0.45 * Math.sin(t * 1.8 + b.ph); if (b.sit <= 0) { b.flower = null; b.t = 3 } }
      else {
        b.t -= dt
        if (b.t < 0) { b.t = 0.6 + Math.random() * 1.4; b.want = b.a + (Math.random() - 0.5) * 2.6; b.h = 0.35 + Math.random() * 1.5; if (!b.flower && Math.random() < 0.3) { const L = cells.get(cell(b.x, b.z)); if (L) b.flower = L[Math.floor(Math.random() * L.length)] } }
        let gy
        if (b.flower) { const fx = b.flower.x - b.x, fz = b.flower.z - b.z, D = Math.hypot(fx, fz); b.want = Math.atan2(fx, fz); gy = b.flower.y + Math.min(1, D) * 0.5; if (D < 0.06 && Math.abs(b.y - b.flower.y) < 0.05) { b.sit = 4 + Math.random() * 8; b.x = b.flower.x; b.z = b.flower.z; b.y = b.flower.y } }
        else gy = world.ground(b.x, b.z) + b.h + 0.18 * Math.sin(t * 3.1 + b.ph)
        b.a += gap(b.want - b.a) * Math.min(1, dt * 3.5)
        const sp = (0.55 + 0.3 * Math.sin(t * 2.3 + b.ph)) * (b.flower ? Math.min(1, 0.15 + Math.hypot(b.flower.x - b.x, b.flower.z - b.z)) : 1)
        b.x += Math.sin(b.a) * sp * dt; b.z += Math.cos(b.a) * sp * dt; b.y += (gy - b.y) * Math.min(1, dt * 2.2) + 0.1 * dt * Math.sin(t * 11 + b.ph)
        const glide = Math.sin(t * 1.3 + b.ph) > 0.72
        wing = glide ? 0.35 : 0.35 + 0.95 * Math.sin(t * 15 + b.ph)
      }
      pose.setX(i, wing)
      mesh.setMatrixAt(i, M.compose(v.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.sit > 0 ? -0.35 : -0.15 + 0.12 * Math.sin(t * 3 + b.ph), b.a, 0.2 * Math.sin(t * 2.2 + b.ph), 'YXZ')), sc.setScalar(b.s)))
    })
    mesh.instanceMatrix.needsUpdate = pose.needsUpdate = true
  } }
}
