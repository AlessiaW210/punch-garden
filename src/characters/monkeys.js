// 岛上的猴子们：九个品种，每种一个坐着的小模型，同种的成批画。每只猴子慢慢地点头、转头、偶尔挠挠，各有各的节奏。
// 坐高约 0.4，和 Punch 差不多（长臂猿大一点）。
// 这个文件是自己新写的。
import * as T from 'three'
import { Kit, G, shade } from '../world/architecture/houses.js'
import { MONKEY } from '../config/palette.js'

// 每个品种和别的品种不一样的地方
export const SPECIES = {
  macaque:   { name: '日本猕猴', fur: 0x9a8a78, belly: 0xb8aa96, face: 0xe08a86, tail: 0.08 },
  golden:    { name: '金丝猴', fur: 0xe0a03c, belly: 0xf2c870, face: 0x8fb6d8, cap: 0x7a5a3a, tail: 0.5, cape: true },
  capuchin:  { name: '卷尾猴', fur: 0x5a4230, belly: 0xf0dcbc, face: 0xf0d2b0, cap: 0x2e2018, tail: 0.45, curl: true },
  squirrel:  { name: '松鼠猴', fur: 0x9c9a5a, belly: 0xf0d870, face: 0xffffff, muzzle: 0x2a2018, tail: 0.6, arms: 0xf0c040 },
  gibbon:    { name: '长臂猿', fur: 0xe8dcc0, belly: 0xf0e6d0, face: 0x2a2420, tail: 0, longArms: true, big: 1.15 },
  mandrill:  { name: '山魈', fur: 0x6a6a48, belly: 0xc8c0a0, face: 0x3f7fd0, muzzle: 0xd8323a, tail: 0.06, big: 1.1 },
  proboscis: { name: '长鼻猴', fur: 0xc07a48, belly: 0xf0e0c8, face: 0xe8b090, nose: true, tail: 0.5, legs: 0xf0e8d8 },
  langur:    { name: '白头叶猴', fur: 0x24201e, belly: 0x2c2826, face: 0x2a2420, cap: 0xf4f0e8, whiteHead: true, tail: 0.6 },
  spider:    { name: '蜘蛛猴', fur: 0x6a4a34, belly: 0x8a6a4c, face: 0x3a2c24, tail: 0.75, longArms: true, curl: true },
}

function build(sp) {
  const K = new Kit()
  const f = sp.fur, b = sp.belly, s = sp.big ?? 1
  K.frame = new T.Matrix4().makeScale(s, s, s)
  // 身子、胸口、腿
  K.put(G.ball, f, 0, 0.15, -0.01, 0.13, 0.16, 0.12)
  K.put(G.ball, b, 0, 0.16, 0.06, 0.085, 0.11, 0.06)
  for (const x of [-1, 1]) {
    K.put(G.ball, sp.legs ?? f, x * 0.08, 0.06, 0.06, 0.06, 0.055, 0.09)
    K.put(G.ball, shade(MONKEY.hand, 1), x * 0.08, 0.025, 0.14, 0.035, 0.025, 0.04)
  }
  // 手臂：长臂猿和蜘蛛猴的手臂长长地垂到地上
  const arm = sp.longArms ? 0.3 : 0.2
  for (const x of [-1, 1]) {
    K.beam(sp.arms ?? f, [x * 0.11, 0.25, 0.0], [x * 0.13, 0.25 - arm, 0.07], 0.032)
    K.put(G.ball, MONKEY.hand, x * 0.13, 0.25 - arm, 0.08, 0.03)
  }
  if (sp.cape) for (const x of [-1, 1]) K.put(G.ball, shade(f, 1.1), x * 0.07, 0.27, -0.03, 0.1, 0.07, 0.09)   // 金丝猴肩上的长毛
  // 头、脸、耳朵、眼睛
  const hy = 0.37
  K.put(G.ball, sp.whiteHead ? sp.cap : f, 0, hy, 0, 0.1, 0.095, 0.095)
  if (sp.cap && !sp.whiteHead) K.put(G.ball, sp.cap, 0, hy + 0.05, -0.01, 0.08, 0.05, 0.08)
  K.put(G.ball, sp.face, 0, hy - 0.01, 0.065, 0.065, 0.07, 0.04)
  if (sp.muzzle) K.put(G.ball, sp.muzzle, 0, hy - 0.035, 0.095, 0.03, 0.025, 0.025)
  if (sp.nose) K.put(G.ball, MONKEY.nose, 0, hy - 0.03, 0.12, 0.028, 0.045, 0.03)
  for (const x of [-1, 1]) {
    K.put(G.ball, MONKEY.eye, x * 0.026, hy + 0.012, 0.1, 0.013)
    K.put(G.ball, sp.whiteHead ? sp.cap : shade(sp.face, 0.9), x * 0.095, hy + 0.01, 0, 0.022, 0.03, 0.015)
  }
  // 尾巴：从屁股后面拖出去，有的卷起来
  if (sp.tail > 0) {
    let p = [0, 0.06, -0.1]
    const n = 6
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const q = sp.curl
        ? [Math.sin(t * 3.4) * 0.1 * sp.tail * 2, 0.04 + t * sp.tail * 0.5, -0.12 - Math.cos(t * 3.4) * 0.05 - t * 0.05]
        : [Math.sin(t * 1.5) * 0.12 * sp.tail, 0.03, -0.1 - t * sp.tail * 0.7]
      K.beam(f, p, q, 0.02 * (1 - t * 0.4))
      p = q
    }
  }
  return K.mesh(null).geometry
}

export const monkeyGeo = sp => build(SPECIES[sp])

/** 四脚着地走路的样子（第九轮）：四条腿各是一段，带着自己的转轴，走路时在着色器里前后摆，不用一蹦一蹦地挪。 */
export function walkGeo(name) {
  const sp = SPECIES[name], K = new Kit(), f = sp.fur, s = sp.big ?? 1, tags = []
  const tag = (t, fn) => { const n = K.parts.length; fn(); for (let i = n; i < K.parts.length; i++) tags[i] = t }
  K.frame = new T.Matrix4().makeScale(s, s, s)
  const still = [0, 0, 0, 0]
  tag(still, () => {
    K.put(G.ball, f, 0, 0.215, -0.05, 0.095, 0.092, 0.125); K.put(G.ball, f, 0, 0.225, 0.075, 0.088, 0.085, 0.1); K.put(G.ball, sp.belly, 0, 0.185, 0.02, 0.07, 0.06, 0.13)
    if (sp.cape) K.put(G.ball, shade(f, 1.1), 0, 0.27, 0.03, 0.1, 0.05, 0.12)
  })
  tag([0.16, 0, 0.26, 0.14], () => {
    const y = 0.31, z = 0.185
    K.put(G.ball, sp.whiteHead ? sp.cap : f, 0, y, z, 0.092, 0.088, 0.088); if (sp.cap && !sp.whiteHead) K.put(G.ball, sp.cap, 0, y + 0.046, z - 0.01, 0.075, 0.045, 0.075)
    K.put(G.ball, sp.face, 0, y - 0.012, z + 0.06, 0.06, 0.062, 0.038); if (sp.muzzle) K.put(G.ball, sp.muzzle, 0, y - 0.035, z + 0.09, 0.028, 0.023, 0.023); if (sp.nose) K.put(G.ball, MONKEY.nose, 0, y - 0.03, z + 0.11, 0.026, 0.042, 0.028)
    for (const x of [-1, 1]) { K.put(G.ball, MONKEY.eye, x * 0.024, y + 0.01, z + 0.094, 0.012); K.put(G.ball, sp.whiteHead ? sp.cap : shade(sp.face, 0.9), x * 0.088, y + 0.01, z, 0.02, 0.028, 0.014) }
  })
  for (const x of [-1, 1]) {
    tag([1, x > 0 ? 0 : Math.PI, 0.22, 0.11], () => { K.beam(sp.arms ?? f, [x * 0.062, 0.23, 0.11], [x * 0.068, 0.12, 0.1], 0.032); K.beam(sp.arms ?? f, [x * 0.068, 0.12, 0.1], [x * 0.066, 0.025, 0.125], 0.025); K.put(G.ball, MONKEY.hand, x * 0.066, 0.02, 0.14, 0.028, 0.018, 0.036) })
    tag([1, x > 0 ? Math.PI : 0, 0.21, -0.12], () => { K.beam(sp.legs ?? f, [x * 0.064, 0.22, -0.12], [x * 0.076, 0.12, -0.085], 0.042); K.beam(sp.legs ?? f, [x * 0.076, 0.12, -0.085], [x * 0.07, 0.025, -0.13], 0.027); K.put(G.ball, MONKEY.hand, x * 0.07, 0.02, -0.11, 0.028, 0.018, 0.042) })
  }
  if (sp.tail > 0) tag([0.3, 1, 0.26, -0.16], () => { let p = [0, 0.26, -0.16]; for (let i = 1; i <= 6; i++) { const t = i / 6, L = sp.tail * 0.62, q = sp.curl ? [0, 0.26 + 0.17 * Math.sin(t * 3.4), -0.16 - L * Math.sin(t * 2)] : [0, 0.26 + 0.09 * Math.sin(t * 2.6), -0.16 - t * L]; K.beam(f, p, q, 0.019 * (1 - t * 0.4)); p = q } })
  const at = []
  K.parts.forEach((p, i) => { const t = tags[i]; for (let k = 0; k < p[0].attributes.position.count; k++) at.push(t[0], t[1], t[2] * s, t[3] * s) })
  const g = K.mesh(null).geometry; g.setAttribute('limb', new T.Float32BufferAttribute(at, 4)); return g
}
/** 让材质会摆腿：每只猴子一个 gait（走到第几步、摆多大）。 */
export function gaitMaterial(grain) {
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 limb; attribute vec2 gait;\n' + s.vertexShader.replace('#include <project_vertex>', `{ float a = gait.y * limb.x * sin(gait.x + limb.y), c = cos(a), n = sin(a); vec2 d = transformed.yz - limb.zw; transformed.yz = limb.zw + vec2(c * d.x - n * d.y, n * d.x + c * d.y); }
  #include <project_vertex>`) }
  grain.apply(m, 'live'); m.customProgramCacheKey = () => 'grain-leaf-gait'
  return m
}

/** spots: [{ species, x, y, z, turn }] */
export function makeMonkeys(grain, spots) {
  const group = new T.Group()
  const mat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'live')
  const bySp = {}
  for (const s of spots) (bySp[s.species] ||= []).push(s)
  const herds = []
  for (const [sp, list] of Object.entries(bySp)) {
    const mesh = new T.InstancedMesh(build(SPECIES[sp]), mat, list.length)
    mesh.castShadow = true
    mesh.receiveShadow = true
    list.forEach((s, i) => { s.phase = (i * 2.399) % 6.28; s.rate = 0.5 + ((i * 37) % 10) / 12 })
    group.add(mesh)
    herds.push({ mesh, list })
  }
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), sc = new T.Vector3(1, 1, 1)
  let t = 0
  function update(dt, focus, reach) {
    t += dt
    for (const { mesh, list } of herds) {
      list.forEach((s, i) => {
        // 看不见的远处就不动了，省力气
        if (!s.held && i > 0 && t > 0.1 && Math.abs(s.x - focus.x) + Math.abs(s.z - focus.z) > reach) return
        const k = t * s.rate + s.phase
        const look = 0.5 * Math.sin(k * 0.37) + 0.25 * Math.sin(k * 0.91)
        e.set(0.08 * Math.max(0, Math.sin(k * 1.3)), s.turn + look, 0.05 * Math.sin(k * 0.6))
        // 第九轮：玩耍的猴子大多坐着摇摇晃晃，高兴了才轻轻跳两三下，不再从早跳到晚
        const glad = s.play ? Math.max(0, Math.sin(k * 0.45 + s.phase) - 0.72) / 0.28 : 0
        const hop = 0.09 * glad * Math.abs(Math.sin(t * 5.2 + s.phase)) + 0.01 * Math.max(0, Math.sin(k * 2.1))
        if (s.held) { e.set(s.held.tip || 0, s.held.turn, 0); m.compose(at.set(s.held.x, s.held.y, s.held.z), q.setFromEuler(e), sc) }
        else m.compose(at.set(s.x, s.y + hop, s.z), q.setFromEuler(e), sc)
        mesh.setMatrixAt(i, m)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  update(0.01, { x: 0, z: 0 }, 1e9)
  return { group, update, spots }
}
