// 潜水湾（第九轮）：海湾外面一小片珊瑚礁，水面上漂着一个木头平台，插一面潜水旗。
//   从平台下水，穿上潜水服就能潜下去：分枝的、扇子一样的、圆桌一样的珊瑚，海葵，随水摇的海草，
//   一群群小鱼（小丑鱼、蓝吊、黄鱼）绕着人游，一只海龟慢慢飞过去；头顶是晃动的水面，光从上面一道道照下来，呼出的泡泡往上飘。
// 全部自己用代码拼的。这个文件是自己新写的。
import * as T from 'three'
import { rng, glowTexture } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { LAYOUT, SEA_TURN, coastR } from '../../config/layout.js'

const TAU = Math.PI * 2
function fishGeometry(stripes) {
  // 一条小鱼：扁扁的身子、尾巴、背鳍，朝 +z
  const P = [], C = [], I = [], c = new T.Color(), v = (x, y, z, k) => { P.push(x, y, z); c.set(k); C.push(c.r, c.g, c.b); return P.length / 3 - 1 }, seg = 8, n = 9, rows = []
  for (let i = 0; i <= n; i++) { const t = i / n, r = Math.sin(Math.min(1, t * 0.97 + 0.03) * Math.PI) ** 0.7, z = (t - 0.5) * 0.2, col = t > 0.9 ? stripes[0] : stripes[1 + Math.floor(t * 8.99) % (stripes.length - 1)]; rows.push(Array.from({ length: seg }, (_, k) => { const a = k / seg * TAU; return v(Math.cos(a) * 0.024 * r, Math.sin(a) * 0.056 * r, z, col) })) }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const j = (k + 1) % seg; I.push(rows[i][k], rows[i + 1][k], rows[i + 1][j], rows[i][k], rows[i + 1][j], rows[i][j]) }
  const f = stripes[0], a = v(0, 0, -0.085, f), b = v(0, 0.055, -0.155, f), d = v(0, -0.055, -0.155, f), m = v(0, 0, -0.125, f); I.push(a, b, m, a, m, d)
  const e = v(0, 0.045, 0.03, f), g = v(0, 0.085, -0.03, f), h = v(0, 0.04, -0.06, f); I.push(e, g, h)
  for (const s of [-1, 1]) { const p = v(s * 0.022, -0.01, 0.035, f), q = v(s * 0.06, -0.03, -0.0, f), r = v(s * 0.022, -0.03, 0.01, f); I.push(p, q, r); const o = v(s * 0.0225, 0.014, 0.066, 0x101010), o2 = v(s * 0.0225, 0.014, 0.078, 0x101010), o3 = v(s * 0.0225, 0.026, 0.072, 0x101010); I.push(o, o2, o3) }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('color', new T.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); return q
}

export function makeReef({ scene, grain, world }) {
  const draw = rng('reef-9'), group = new T.Group(); scene.add(group)
  const ang = SEA_TURN + 0.1, dir = { x: Math.sin(ang), z: Math.cos(ang) }, cr = coastR(dir.x * 80, dir.z * 80), mid = cr + 10.5, sea = LAYOUT.sea
  const C = { x: dir.x * mid, z: dir.z * mid }, raft = { x: dir.x * (cr + 6), z: dir.z * (cr + 6), r: 1.15, turn: ang }
  const bed = (x, z) => world.ground(x, z, -1e9)
  // ---------- 漂着的木头平台 ----------
  {
    const K = new Kit(), w = 0xb88a58
    for (let i = 0; i < 9; i++) K.put(G.box, shade(w, 0.9 + 0.05 * (i % 3)), (i - 4) * 0.25, 0.1, 0, 0.23, 0.06, 2.2)
    for (const z of [-0.85, 0.85]) K.put(G.box, shade(w, 0.7), 0, 0.04, z, 2.2, 0.08, 0.14)
    for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) K.put(G.cyl, 0x3a8ac8, x * 0.85, -0.08, z * 0.85, 0.2, 0.26, 0.2)
    K.put(G.cyl8, 0xf4f0e8, -0.95, 0.85, -0.95, 0.025, 1.5, 0.025); K.put(G.box, 0xe83a2e, -0.67, 1.4, -0.95, 0.54, 0.36, 0.02)
    K.beam(0xffffff, [-0.93, 1.57, -0.937], [-0.41, 1.23, -0.937], 0.025); K.beam(0xffffff, [-0.93, 1.57, -0.963], [-0.41, 1.23, -0.963], 0.025)
    K.put(new T.TorusGeometry(0.2, 0.06, 8, 20), 0xff7a3a, 0.85, 0.2, -0.8, 1, 1, 1, 0, Math.PI / 2); K.put(G.box, 0x4a90c0, 0.8, 0.25, 0.75, 0.4, 0.24, 0.3)
    const m = K.mesh(grain.apply(lambert9(), 'walls')); m.position.set(raft.x, sea, raft.z); m.rotation.y = ang; m.castShadow = m.receiveShadow = true; group.add(m); raft.mesh = m; raft.y = sea + 0.13
    world.decks.push({ x: raft.x, z: raft.z, r: raft.r, top: raft.y })
  }
  function lambert9() { return new T.MeshLambertMaterial({ vertexColors: true }) }
  // ---------- 珊瑚 ----------
  const under = new T.Group(); group.add(under)
  const K = new Kit(), HUES = [0xff7a8a, 0xffa04a, 0xf85ab0, 0xa878f0, 0xffd04a, 0x4ad0c0, 0xff6a5a, 0x7ab0ff]
  const branch = (c, p, a, up, l, r, n) => { const q = [p[0] + Math.sin(a) * l * (1 - up), p[1] + l * up, p[2] + Math.cos(a) * l * (1 - up)]; K.beam(c, p, q, r); if (n) for (let i = 0; i < 2 + (draw() < 0.4 ? 1 : 0); i++) branch(shade(c, 1.07), q, a + (draw() - 0.5) * 2.6, 0.5 + draw() * 0.4, l * 0.74, r * 0.72, n - 1); else K.put(G.ball, shade(c, 1.3), q[0], q[1], q[2], r * 1.35) }
  const spots = []
  for (let k = 0; k < 500 && spots.length < 88; k++) { const a = draw() * TAU, r = 5.4 * Math.sqrt(draw()), x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r, y = bed(x, z), s = 0.55 + 0.6 * draw(); if (sea - y < 0.75 || spots.some(p => Math.hypot(p.x - x, p.z - z) < 0.4)) continue; spots.push({ x, y, z, s }) }
  spots.forEach((p, i) => {
    const c = HUES[Math.floor(draw() * HUES.length)], { x, y, z, s } = p, top = Math.min(0.85, sea - y - 0.45)
    switch (i % 6) {
      case 0: for (let j = 0; j < 4; j++) branch(c, [x, y - 0.03, z], j * 1.6 + draw(), 0.6, Math.min(0.17 * s, top * 0.3), 0.028 * s, 2); break
      case 1: K.put(G.ball, shade(c, 0.85), x, y + 0.04, z, 0.2 * s, 0.15 * s, 0.19 * s); for (let j = 0; j < 12; j++) { const a = j * 2.4, q = 0.16 * s * Math.sqrt(j / 12); K.put(G.ball, shade(c, 1 + 0.2 * (j % 2)), x + Math.sin(a) * q, y + 0.04 + Math.sqrt(Math.max(0, 0.0225 * s * s - q * q * 0.6)), z + Math.cos(a) * q, 0.045 * s) } break
      case 2: K.put(G.cyl8, shade(c, 0.7), x, y + 0.1 * s, z, 0.05 * s, 0.2 * s, 0.05 * s); for (let j = 0; j < 3; j++) { const a = j * 2.1, q = 0.1 * s; K.put(G.cyl, shade(c, 0.95 + 0.1 * j), x + Math.sin(a) * q, y + (0.17 + 0.05 * j) * s, z + Math.cos(a) * q, 0.2 * s, 0.03, 0.19 * s, 0, 0.1 * Math.sin(a), 0.1) } break
      case 3: { const a0 = draw() * TAU; for (let j = 0; j < 9; j++) { const u = (j / 8 - 0.5) * 2, hh = Math.min(0.5 * s, top) * (1 - 0.35 * u * u); let q = [x, y, z]; for (let v = 1; v <= 3; v++) { const t = v / 3, e = [x + Math.cos(a0) * u * 0.28 * s * t, y + hh * t, z + Math.sin(a0) * u * 0.28 * s * t]; K.beam(shade(c, 0.9 + 0.1 * v), q, e, 0.012 * s); q = e } } for (let v = 1; v <= 4; v++) { const t = v / 4.4, w = 0.26 * s * t; K.beam(shade(c, 1.1), [x - Math.cos(a0) * w, y + Math.min(0.5 * s, top) * t * 0.88, z - Math.sin(a0) * w], [x + Math.cos(a0) * w, y + Math.min(0.5 * s, top) * t * 0.88, z + Math.sin(a0) * w], 0.008 * s) } break }
      case 4: K.put(G.cyl8, shade(c, 0.8), x, y + 0.05, z, 0.1 * s, 0.1, 0.1 * s); for (let j = 0; j < 14; j++) { const a = j * 2.4, q = 0.1 * s * Math.sqrt(j / 14); K.beam(shade(c, 1.15), [x + Math.sin(a) * q, y + 0.09, z + Math.cos(a) * q], [x + Math.sin(a) * q * 1.8, y + 0.22 * s, z + Math.cos(a) * q * 1.8], 0.012); K.put(G.ball, 0xfff0e0, x + Math.sin(a) * q * 1.8, y + 0.22 * s, z + Math.cos(a) * q * 1.8, 0.017) } break
      default: { const g = 0x8f9aa2; K.put(G.ball, g, x, y, z, 0.24 * s, 0.15 * s, 0.2 * s, draw() * 3); const b = draw() * TAU; for (let j = 0; j < 5; j++) K.beam(0xff8a3a, [x, y + 0.155 * s, z], [x + Math.sin(b + j * TAU / 5) * 0.09, y + 0.135 * s, z + Math.cos(b + j * TAU / 5) * 0.09], 0.018) }
    }
  })
  const coral = K.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x203038 })); coral.receiveShadow = true; under.add(coral)
  // ---------- 海草：着色器里左右摇 ----------
  const time = { value: 0 }
  {
    const P = [], Cc = [], I = []; for (let b = 0; b < 5; b++) { const a = b * 1.3, ox = Math.sin(a) * 0.05, oz = Math.cos(a) * 0.05, h = 0.35 + 0.08 * b; for (let i = 0; i <= 6; i++) { const t = i / 6, w = 0.016 * (1 - t * 0.85); for (const s of [-1, 1]) { P.push(ox + Math.cos(a) * w * s, h * t, oz - Math.sin(a) * w * s); Cc.push(0.2 + 0.3 * t, 0.5 + 0.35 * t, 0.25) } if (i) { const k = P.length / 3 - 4; I.push(k, k + 1, k + 3, k, k + 3, k + 2) } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals()
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.wt = time; s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float k = position.y * position.y, p = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z; transformed.x += sin(wt * 1.4 + p) * 0.5 * k; transformed.z += cos(wt * 1.1 + p) * 0.3 * k; }') }
    const N = 150, I2 = new T.InstancedMesh(g, m, N), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0); for (let i = 0; i < N; i++) { const a = draw() * TAU, r = 6.5 * Math.sqrt(draw()), x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r, y = bed(x, z), s = Math.min(1.1, (sea - y - 0.2) / 0.67) * (0.6 + 0.4 * draw()); I2.setMatrixAt(i, M.compose(new T.Vector3(x, y - 0.01, z), q.setFromAxisAngle(up, a * 7), new T.Vector3(s, Math.max(0, s), s))) } I2.frustumCulled = false; under.add(I2)
  }
  // ---------- 鱼群 ----------
  const schools = [[[0xff7a1e, 0xff7a1e, 0xffffff, 0xff7a1e, 0xff8a2a, 0xffffff, 0xff7a1e], 14, 0.9, 0.45], [[0xffd83a, 0x2a6af0, 0x3a82ff, 0x1c4ac8, 0x3a82ff], 22, 1.25, 0.75], [[0xffc81e, 0xffe04a, 0xfff08a, 0xffd83a], 26, 1.1, 0.62], [[0xd8e8f4, 0xc8dcec, 0xf4fafe, 0xa8c4dc], 36, 0.75, 0.95]].map(([cols, n, size, hi], k) => {
    const g = fishGeometry(cols), m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x202830 }); m.onBeforeCompile = s => { s.uniforms.wt = time; s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += sin(wt * 11.0 + position.z * 26.0 + instanceMatrix[3].x * 9.0) * 0.016 * smoothstep(0.06, -0.15, position.z);') }
    const I = new T.InstancedMesh(g, m, n); I.frustumCulled = false; under.add(I)
    return { I, n, size, hi, k, f: Array.from({ length: n }, () => ({ a: draw() * 0.9, r: (draw() - 0.5) * 0.9, y: (draw() - 0.5) * 0.3, s: 0.8 + 0.4 * draw(), ph: draw() * 6 })) }
  })
  // ---------- 海龟 ----------
  const turtle = new T.Group(), flippers = []; under.add(turtle)
  {
    const B = new Kit(); B.put(G.ball, 0x6a8a4a, 0, 0.03, 0, 0.23, 0.11, 0.29); B.put(G.ball, 0xe8dca8, 0, -0.01, 0, 0.21, 0.08, 0.27); for (let i = 0; i < 7; i++) { const a = i * TAU / 6; B.put(G.ball, 0x4f6f34, i < 6 ? Math.sin(a) * 0.12 : 0, i < 6 ? 0.1 : 0.125, i < 6 ? Math.cos(a) * 0.15 : 0, 0.065, 0.025, 0.07) } B.put(G.ball, 0x9ab878, 0, 0.03, 0.35, 0.07, 0.065, 0.085); for (const s of [-1, 1]) B.put(G.ball, 0x141210, s * 0.045, 0.05, 0.4, 0.013)
    const m = lambert9(); turtle.add(B.mesh(m)); for (const [s, z, l] of [[-1, 0.17, 0.34], [1, 0.17, 0.34], [-1, -0.22, 0.18], [1, -0.22, 0.18]]) { const F = new Kit(); F.put(G.ball, 0x8aa868, s * l * 0.5, 0, -0.06, l * 0.55, 0.018, 0.075, s * 0.4); const f = new T.Group(); f.add(F.mesh(m)); f.position.set(s * 0.15, 0.01, z); turtle.add(f); flippers.push([f, s, z > 0 ? 1 : 0.4]) } turtle.scale.setScalar(1.25)
  }
  // ---------- 从水下往上看的水面、一道道光、海底的光网 ----------
  const top = new T.Mesh(new T.CircleGeometry(90, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: time, day: { value: 1 } }, side: T.DoubleSide, transparent: true, depthWrite: true, fog: false,
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform float t, day; varying vec3 w; const vec3 fogc = vec3(0.0116, 0.239, 0.371); void main(){ vec2 p = w.xz * 1.3; float n = sin(p.x * 2.1 + t + 1.6 * sin(p.y * 1.7 - t * 0.8)) + cos(p.y * 2.6 - t * 1.2 + 1.4 * sin(p.x * 1.3 + t * 0.6)); float d = length(cameraPosition.xz - w.xz); vec3 c = mix(vec3(0.08, 0.42, 0.55), vec3(0.62, 0.95, 0.96), pow(clamp(n * 0.25 + 0.5, 0.0, 1.0), 3.0) * smoothstep(9.0, 0.3, d)); c = mix(c, fogc, smoothstep(2.0, 12.0, d)); gl_FragColor = vec4(c * mix(0.35, 1.0, day), 1.0); }' }))
  // 远处的海水：一个大罩子，十几步外就只剩蓝绿色
  const veil = new T.Mesh(new T.SphereGeometry(13.5, 24, 16), new T.MeshBasicMaterial({ color: 0x1c86a4, side: T.BackSide, fog: false })); veil.renderOrder = -3; veil.frustumCulled = false; under.add(veil)
  top.renderOrder = -2; under.add(top)
  const net = (() => { const P = [], I = [], n = 34, R = 8.5; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = C.x + (i / n - 0.5) * 2 * R, z = C.z + (j / n - 0.5) * 2 * R; P.push(x, bed(x, z) + 0.025, z) } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I)
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { t: time, day: { value: 1 }, c: { value: new T.Vector2(C.x, C.z) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 w; void main(){ w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float t, day; uniform vec2 c; varying vec2 w; void main(){ vec2 p = w * 2.0; float s = 0.0; for (int i = 0; i < 3; i++) { float a = float(i) * 2.1; vec2 q = p + vec2(cos(t * 0.9 - p.x * 0.9 + a), sin(t * 0.8 + p.y * 0.8 - a)) * 0.6; s += 1.0 / (0.7 + 10.0 * abs(sin(q.x * 1.3 + t * 0.4) + cos(q.y * 1.2 - t * 0.3))); } float k = clamp(s * 0.5, 0.0, 1.2) * smoothstep(8.4, 5.0, distance(w, c)); gl_FragColor = vec4(vec3(0.5, 0.85, 0.8) * k * 0.28 * day, 1.0); }' })); m.frustumCulled = false; return m })(); under.add(net)
  const rays = []; { const m = new T.ShaderMaterial({ uniforms: { t: time, day: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'varying vec2 u0; void main(){ u0 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float t, day; varying vec2 u0; void main(){ float a = smoothstep(0.0, 0.5, u0.x) * smoothstep(1.0, 0.5, u0.x) * smoothstep(0.0, 0.9, u0.y); gl_FragColor = vec4(vec3(0.6, 0.95, 0.9) * a * 0.13 * day, 1.0); }' }); for (let i = 0; i < 14; i++) { const a = draw() * TAU, r = 5 * Math.sqrt(draw()), p = new T.Mesh(new T.PlaneGeometry(0.5 + draw() * 0.5, 1.75), m); p.position.set(C.x + Math.sin(a) * r, sea - 0.82, C.z + Math.cos(a) * r); p.rotation.z = 0.3; under.add(p); rays.push(p) } }
  // ---------- 泡泡 ----------
  const bub = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhongMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.42, shininess: 120, specular: 0xffffff, depthWrite: false }), 60); bub.frustumCulled = false; under.add(bub)
  const B = Array.from({ length: 60 }, () => ({ y: 99, x: 0, z: 0, s: 0, ph: 0 })); let next = 0
  const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3()
  const out = { center: C, raft, sea, deep: (x, z) => { const w = world.water(x, z); return w === null ? 0 : w - bed(x, z) } }
  out.puff = (x, y, z, n = 5) => { for (let i = 0; i < n; i++) { Object.assign(B[next], { x: x + (Math.random() - 0.5) * 0.06, y: y + i * 0.04, z: z + (Math.random() - 0.5) * 0.06, s: 0.009 + Math.random() * 0.018, ph: Math.random() * 6 }); next = (next + 1) % B.length } }
  let t = 0
  out.update = (dt, me, camera, night) => {
    const near = me.on && Math.hypot(me.x - C.x, me.z - C.z) < 40; group.visible = true; t += dt
    raft.mesh.position.y = sea + 0.012 * Math.sin(t * 1.3); raft.mesh.rotation.x = 0.012 * Math.sin(t * 1.1)
    under.visible = near; if (!near) return
    time.value = t; top.visible = veil.visible = !!me.diving; veil.position.copy(camera.position); veil.material.color.set(0x1c86a4).multiplyScalar(1 - 0.6 * night); net.visible = !!me.diving; rays.forEach((r, i) => { r.visible = !!me.diving; r.rotation.y = Math.atan2(camera.position.x - r.position.x, camera.position.z - r.position.z); r.position.x += Math.sin(t * 0.3 + i) * 0.0015 })
    const day = 1 - 0.8 * night; top.material.uniforms.day.value = net.material.uniforms.day.value = rays[0].material.uniforms.day.value = day; top.position.set(me.x, sea - 0.01, me.z)
    for (const S of schools) { S.f.forEach((f, i) => { const way = S.k % 2 ? -1 : 1, a = way * t * (0.16 + 0.03 * S.k) + S.k * 1.7 + f.a, R = 1.5 + S.k * 0.85 + f.r + 0.4 * Math.sin(a * 2), x = C.x + Math.sin(a) * R - dir.x * 0.6, z = C.z + Math.cos(a) * R - dir.z * 0.6, g = bed(x, z), y = Math.min(sea - 0.15, g + 0.14 + (sea - g) * (0.12 + 0.55 * S.hi * 0.8) + f.y * 0.8 + 0.04 * Math.sin(t * 1.5 + f.ph)); S.I.setMatrixAt(i, M.compose(v.set(x, y, z), q.setFromEuler(e.set(0.1 * Math.sin(t + f.ph), a + way * Math.PI / 2, 0, 'YXZ')), s3.setScalar(S.size * f.s))) }); S.I.instanceMatrix.needsUpdate = true }
    { const a = -t * 0.11, R = 3.9, x = C.x + Math.sin(a) * R - dir.x, z = C.z + Math.cos(a) * R - dir.z; turtle.position.set(x, Math.min(sea - 0.3, bed(x, z) + 0.55 + 0.1 * Math.sin(t * 0.6)), z); turtle.rotation.set(0.1 * Math.sin(t * 0.6), a - Math.PI / 2, 0.14, 'YXZ'); for (const [f, s, k] of flippers) f.rotation.z = s * (0.1 + 0.55 * k * Math.sin(t * 1.9)) }
    B.forEach((b, i) => { if (b.y < sea - 0.03) { b.y += dt * (0.45 + b.s * 8); b.x += Math.sin(t * 5 + b.ph) * 0.03 * dt; bub.setMatrixAt(i, M.makeScale(b.s, b.s, b.s).setPosition(b.x + 0.012 * Math.sin(t * 6 + b.ph), b.y, b.z)) } else bub.setMatrixAt(i, M.makeScale(0, 0, 0)) }); bub.instanceMatrix.needsUpdate = true
  }
  return out
}
