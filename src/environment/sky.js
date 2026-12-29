// 天上的云（第九轮）。原来夏天有九朵固定在岛外的圆球云，别的季节没有，它们也从来不动。
// 现在一共三十来朵，样子都不一样：平底鼓顶的大云、矮矮的小绵羊云、拉得长长的云带、一片鱼鳞云，
// 还混着几朵像香蕉、像爱心、像兔子的。它们顺着风慢慢飘，边飘边变形，飘出去就从另一头再进来。
// 阴天和下雨时云变多、变灰。俯看全岛时，挡住岛的云会淡掉。
// 每朵云是几十片柔软的小云絮，永远朝着镜头，受光的一侧白、背光的一侧带一点天的颜色。这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../kit/tools.js'

const TAU = Math.PI * 2, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** 一片云絮的图：边上毛茸茸的。 */
function puffTexture() {
  const N = 128, d = new Uint8Array(N * N * 4), draw = rng('puff'), grid = Array.from({ length: 4 }, (_, o) => Array.from({ length: (4 << o) ** 2 }, () => draw()))
  const noise = (x, y) => { let s = 0, a = 0.5; for (let o = 0; o < 4; o++) { const n = 4 << o, u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => grid[o][((b + n) % n) * n + (a + n) % n], F = f * f * (3 - 2 * f), G = g * g * (3 - 2 * g); s += a * ((q(i, j) * (1 - F) + q(i + 1, j) * F) * (1 - G) + (q(i, j + 1) * (1 - F) + q(i + 1, j + 1) * F) * G); a *= 0.5 } return s }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1, r = Math.hypot(u, v), n = noise(x / N, y / N), a = smooth(0.98, 0.3, r + (n - 0.47) * 0.75) * smooth(1, 0.86, r), o = (y * N + x) * 4; d[o] = d[o + 1] = d[o + 2] = n * 255; d[o + 3] = a * 255 }
  const t = new T.DataTexture(d, N, N); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}
// 每种形状：给第 i 片（共 n 片）返回 [x, y, 大小]，z 另外随机。单位大约是云的半宽
const SHAPES = {
  heap: (i, n, r) => { const u = (i / (n - 1)) * 2 - 1, top = r() ** 0.7 * (1 - u * u) * 0.62; return [u * (0.95 - top * 0.35), top, 0.3 + 0.16 * r() - 0.12 * Math.abs(u)] },
  sheep: (i, n, r) => { const a = i / n * TAU, q = i % 3 ? 0.4 : 0.1; return [Math.cos(a) * q * 1.25, Math.max(-0.04, Math.sin(a) * q * 0.55 + 0.08), 0.3 + 0.1 * r()] },
  band: (i, n, r) => { const u = (i / (n - 1)) * 2 - 1; return [u * 1.9, 0.09 * Math.sin(u * 4) + 0.05 * r(), 0.2 * (1.15 - u * u) + 0.04] },
  scales: (i, n, r) => [((i % 7) / 3 - 1) * 1.5 + 0.1 * r(), (Math.floor(i / 7) / 2 - 0.7) * 0.75 + 0.07 * r(), 0.15 + 0.05 * r()],
  tower: (i, n, r) => { const v = i / (n - 1); return [(r() - 0.5) * (1.2 - v * 0.8), v * 1.05, 0.38 - v * 0.14 + 0.05 * r()] },
  banana: (i, n, r) => { const u = (i / (n - 1)) * 2 - 1; return [u * 0.95, u * u * 0.62 - 0.1, 0.24 * (1.05 - Math.abs(u) ** 3) + 0.05] },
  heart: (i, n, r) => { const a = i / n * TAU, q = i % 4 === 3 ? 0.4 : 1; return [0.052 * 16 * Math.sin(a) ** 3 * q, 0.052 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * q, 0.2 + (q < 1 ? 0.14 : 0)] },
  bunny: (i, n, r) => { const B = [[-0.3, 0, 0.42], [0.1, 0.02, 0.42], [0.5, 0.22, 0.32], [0.42, 0.52, 0.15], [0.38, 0.7, 0.13], [0.35, 0.86, 0.1], [0.62, 0.5, 0.15], [0.66, 0.68, 0.13], [0.7, 0.84, 0.1], [-0.72, 0.08, 0.2], [-0.1, 0.14, 0.4], [0.32, 0.05, 0.36]]; const b = B[i % B.length]; return [b[0] + 0.06 * (r() - 0.5), b[1] + 0.05 * (r() - 0.5), b[2]] },
}
const ORDER = ['heap', 'sheep', 'band', 'heap', 'tower', 'scales', 'sheep', 'banana', 'heap', 'band', 'heart', 'sheep', 'tower', 'heap', 'bunny', 'scales']
const FIELD = 250, WIND = { x: 0.94, z: 0.34 }

export function makeClouds(scene) {
  const draw = rng('clouds-9'), list = []
  for (let k = 0; k < 34; k++) {
    const kind = ORDER[k % ORDER.length], next = ['heap', 'sheep', 'band', 'heap'][k % 4], n = { sheep: 10, scales: 21, heap: 22, band: 18, tower: 18, banana: 16, heart: 24, bunny: 24 }[kind], size = { sheep: 9, scales: 17, heap: 24, band: 17, tower: 20, banana: 15, heart: 12, bunny: 14 }[kind] * (0.75 + 0.6 * draw())
    const C = { x: (draw() * 2 - 1) * FIELD, z: (draw() * 2 - 1) * FIELD, y: 44 + draw() * 40 + (kind === 'scales' || kind === 'band' ? 18 : 0), size, kind, a: kind === 'banana' || kind === 'heart' || kind === 'bunny' ? 0 : (draw() - 0.5) * 1.4, sp: 1.1 + 0.9 * draw(), ph: draw() * TAU, rate: 0.015 + 0.02 * draw(), extra: k >= 20, puffs: [] }
    for (let i = 0; i < n; i++) { const A = SHAPES[kind](i, n, draw), B = SHAPES[next](i, n, draw); C.puffs.push({ A, B, z: (draw() - 0.5) * (kind === 'heart' || kind === 'banana' || kind === 'bunny' ? 0.15 : 0.7), spin: draw() * TAU, ph: draw() * TAU, w: 0.06 + 0.1 * draw() }) }
    list.push(C)
  }
  const N = list.reduce((s, c) => s + c.puffs.length, 0)
  const at = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), look = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4)
  const geo = new T.InstancedBufferGeometry(); geo.index = new T.PlaneGeometry(2, 2).index; geo.setAttribute('position', new T.PlaneGeometry(2, 2).attributes.position); geo.setAttribute('at', at); geo.setAttribute('look', look); geo.instanceCount = N
  const u = { map: { value: puffTexture() }, lit: { value: new T.Color() }, shade: { value: new T.Color() }, sun: { value: new T.Vector3(0, 1, 0) }, far: { value: 1 } }
  const mat = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec4 at, look; varying vec2 u0; varying vec3 vL; varying vec3 vN; varying vec4 vLook; uniform vec3 sun;
      void main(){ float c = cos(look.x), s = sin(look.x); u0 = mat2(c, s, -s, c) * position.xy; vec4 p = viewMatrix * vec4(at.xyz, 1.0); p.xy += position.xy * at.w; vL = normalize((viewMatrix * vec4(sun, 0.0)).xyz); vN = vec3(position.xy, 0.0); vLook = look; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 lit, shade; varying vec2 u0; varying vec3 vL, vN; varying vec4 vLook;
      void main(){ vec4 t = texture2D(map, u0 * 0.5 + 0.5); float a = t.a * vLook.y; if (a < 0.004) discard;
        vec3 n = normalize(vec3(vN.xy * 0.9, sqrt(max(0.05, 1.0 - dot(vN.xy, vN.xy)))));
        float l = clamp(dot(n, vL) * 0.32 + 0.56 + (1.0 - t.a) * 0.3 + vLook.z * 0.5 + (t.r - 0.47) * 0.5, 0.0, 1.0);
        gl_FragColor = vec4(mix(shade, lit, smoothstep(0.12, 0.85, l)), a); }` })
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = -5; scene.add(mesh)
  const c = new T.Color(), v = new T.Vector3(), rows = Array.from({ length: N }, () => ({ d: 0, v: new Float32Array(8) })), WHITE = new T.Color(0xffffff)
  let t = 0
  return { mesh, list, update(dt, cover, camera, play, L, sunDir, gust = 1, pour = 0, flash = 0) {
    t += dt
    const dir = camera.getWorldDirection(v).clone(), cam = camera.position, seen = play ? 1 : smooth(0.34, 0.2, camera.zoom)
    mesh.visible = seen > 0.01; if (!mesh.visible) return
    u.lit.value.copy(WHITE).lerp(L.sun, 0.35).multiplyScalar((1.02 - 0.72 * L.night) * (1 - 0.42 * cover)); u.shade.value.copy(L.bg).lerp(c.set(0xc4d4ec), 0.5).lerp(WHITE, 0.42 * (1 - L.night) * (1 - cover)).multiplyScalar((0.94 - 0.58 * L.night) * (1 - 0.36 * cover)); u.sun.value.copy(sunDir)
    // 暴雨的云压得又低又暗，带一点青；闪电一亮，云从里面透出淡紫的光（第十轮）
    if (pour > 0.01) { u.lit.value.multiply(c.setRGB(1 - 0.5 * pour, 1 - 0.45 * pour, 1 - 0.36 * pour)); u.shade.value.multiply(c.setRGB(1 - 0.58 * pour, 1 - 0.52 * pour, 1 - 0.42 * pour)) } if (flash > 0.01) { u.lit.value.lerp(c.setRGB(1, 0.98, 1.1), 0.6 * flash); u.shade.value.lerp(c.setRGB(0.8, 0.8, 1), 0.45 * flash) }
    let k = 0
    for (const C of list) {
      C.x += WIND.x * C.sp * gust * dt; C.z += WIND.z * C.sp * gust * dt
      if (C.x > FIELD) { C.x -= 2 * FIELD; C.z = (Math.random() * 2 - 1) * FIELD } if (C.z > FIELD) C.z -= 2 * FIELD
      const m = 0.5 - 0.5 * Math.cos(t * C.rate + C.ph), edge = Math.min(smooth(FIELD, FIELD - 50, Math.abs(C.x)), smooth(FIELD, FIELD - 50, Math.abs(C.z)))
      let alpha = edge * seen * (C.extra ? smooth(0.1, 0.7, cover) : 1), y = C.y
      if (!play) { y = C.y * 0.4; const s = y / dir.y, px = C.x - dir.x * s, pz = C.z - dir.z * s; alpha *= smooth(122, 160, Math.hypot(px, pz) - C.size * 0.5) }
      // 云的横向总是对着看它的人，侧着看也认得出形状
      const ry = play ? Math.atan2(C.x - cam.x, C.z - cam.z) : Math.atan2(dir.x, dir.z), rx = Math.cos(ry + C.a * 0.5), rz = -Math.sin(ry + C.a * 0.5), dx = Math.sin(ry), dz = Math.cos(ry)
      for (const p of C.puffs) {
        const q = 1 + p.w * Math.sin(t * 0.11 + p.ph), X = -(p.A[0] + (p.B[0] - p.A[0]) * m) * C.size, Y = (p.A[1] + (p.B[1] - p.A[1]) * m) * C.size * (1 + 0.08 * Math.sin(t * 0.07 + p.ph)), Z = p.z * C.size, S = (p.A[2] + (p.B[2] - p.A[2]) * m) * C.size * q * (1 + 0.25 * cover), R = rows[k++], o = R.v
        o[0] = C.x + rx * X + dx * Z; o[1] = y + Y; o[2] = C.z + rz * X + dz * Z; o[3] = S; o[4] = p.spin + 0.02 * t * (p.w > 0.11 ? 1 : -1); o[5] = alpha * (C.kind === 'band' || C.kind === 'scales' ? 0.6 : 0.88); o[6] = Math.min(1, Y / C.size * 1.3) - 0.35; o[7] = 0
        R.d = (o[0] - cam.x) * dir.x + (o[1] - cam.y) * dir.y + (o[2] - cam.z) * dir.z
      }
    }
    rows.sort((a, b) => b.d - a.d)
    for (let i = 0; i < N; i++) { const o = rows[i].v; at.setXYZW(i, o[0], o[1], o[2], o[3]); look.setXYZW(i, o[4], o[5], o[6], 0) }
    at.needsUpdate = look.needsUpdate = true
  } }
}
