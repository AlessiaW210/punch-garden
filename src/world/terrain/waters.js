// 江河湖海（第四轮，2026-12-18）：
//   河：北河从花果山水帘洞流出来，经过镜湖，流进中心秘境的睡莲池；南河从睡莲池流出去，到码头入海。河面慢慢流动，闪着光。
//   湖：花果山脚下两个浅浅的镜湖，湖面颜色跟着天色变，像把天光倒映下来。
//   海：朝镜头那面是一片海湾，海水漫过岛边，化成一道宽宽的水幕落进下面的云海。
//   桥：路过河的地方架一座拱起来的蜜色木桥。码头：木栈道伸进海里，几条小帆船轻轻晃。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { Kit, G, shade } from '../architecture/houses.js'
import { WETLAND, LAYOUT, LAKES, RIVER_LINES, ROAD_LINES, DOCK, SEA_TURN, coastR, riverDist, riverNearest, lakeDist } from '../../config/layout.js'
import { islandY, inSea } from './island.js'
import { COLOR, GARDEN } from '../../config/palette.js'

const R = LAYOUT.island

// 桥：沿每条路（和花环路）走一遍，压到河或湖的那一段就是一座桥
export const BRIDGES = []
{
  const lines = ROAD_LINES.map(r => r.line)
  const ring = []
  for (let i = 0; i <= 260; i++) { const a = i / 260 * Math.PI * 2; ring.push({ x: Math.sin(a) * LAYOUT.rings[0], z: Math.cos(a) * LAYOUT.rings[0] }) }
  lines.push(ring)
  // 河岸是斜着升上来的：岸边低过水面以上 0.35 的地方也算在桥下
  const wet = p => {
    const n = riverNearest(p.x, p.z), rd = riverDist(p.x, p.z)
    if (n && (rd < n.w + 1.0 || (rd < n.w + 5 && islandY(p.x, p.z) < n.level + 0.35))) return true
    const { d, lake } = lakeDist(p.x, p.z)
    return d < 0.6 || (d < 4 && lake && islandY(p.x, p.z) < lake.level + 0.3)
  }
  for (const L of lines) {
    let start = -1
    for (let i = 0; i < L.length; i++) {
      if (wet(L[i]) && start < 0) start = i
      if ((!wet(L[i]) || i === L.length - 1) && start >= 0) {
        const i0 = Math.max(0, start - 2), i1 = Math.min(L.length - 1, i + 1)
        const a = L[i0], b = L[i1]
        const ya = islandY(a.x, a.z), yb = islandY(b.x, b.z)
        // 路贴着河岸拐弯时，一座直桥会离开路：按拐弯的地方切成几段，像一条沿河的栈道
        const cuts = [i0, i1]
        const split = (s0, s1) => {
          const p = L[s0], q = L[s1], len = Math.hypot(q.x - p.x, q.z - p.z) || 1e-6
          let worst = 0, at = -1
          for (let k = s0 + 1; k < s1; k++) {
            const dev = Math.abs((L[k].x - p.x) * (q.z - p.z) - (L[k].z - p.z) * (q.x - p.x)) / len
            if (dev > worst) { worst = dev; at = k }
          }
          if (worst > 0.35 && at > 0) { cuts.push(at); split(s0, at); split(at, s1) }
        }
        split(i0, i1)
        cuts.sort((m, n) => m - n)
        const yAtIdx = k => ya + (yb - ya) * (k - i0) / Math.max(1, i1 - i0)
        const many = cuts.length > 2
        for (let k = 1; k < cuts.length; k++) {
          const p = L[cuts[k - 1]], q = L[cuts[k]], len = Math.hypot(q.x - p.x, q.z - p.z)
          if (len > 0.3 && (many || len > 1)) BRIDGES.push({ a: p, b: q, len, ya: yAtIdx(cuts[k - 1]), yb: yAtIdx(cuts[k]),
            arch: many ? 0.05 : Math.min(0.9, 0.25 + len * 0.08), walk: many })
        }
        start = -1
      }
    }
  }
}

/** 走在桥上时脚下的高度；不在桥上返回 null。 */
export function bridgeY(x, z) {
  for (const B of BRIDGES) {
    const ux = (B.b.x - B.a.x) / B.len, uz = (B.b.z - B.a.z) / B.len
    const along = (x - B.a.x) * ux + (z - B.a.z) * uz, side = Math.abs((x - B.a.x) * uz - (z - B.a.z) * ux)
    if (along < 0 || along > B.len || side > 0.9) continue
    const t = along / B.len
    return B.ya + (B.yb - B.ya) * t + B.arch * Math.sin(Math.PI * t) + 0.12
  }
  return null
}

function flowMaterial(color, deep) {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, c0: { value: new T.Color(color) }, c1: { value: new T.Color(deep) }, sky: { value: new T.Color(0xdde8f0) }, glow: { value: 0 }, dim: { value: 1 } },
    vertexShader: `attribute float along; attribute float side; attribute float gone; varying float vF; varying float vA; varying float vS; varying vec3 vW;
      void main(){ vF = 1.0 - gone; vA = along; vS = side; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time; uniform vec3 c0; uniform vec3 c1; uniform vec3 sky; uniform float glow, dim; varying float vF; varying float vA; varying float vS; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float edge = abs(vS);
        vec3 col = mix(c1, c0, smoothstep(0.0, 0.9, edge));
        col = mix(col, sky, 0.28);
        // 顺着水流的细纹和亮点
        float f = n(vec2(vA * 0.7 - time * 0.9, vS * 3.0)) * n(vec2(vA * 2.3 - time * 1.6, vS * 7.0 + 3.0));
        col += vec3(1.0, 0.97, 0.9) * smoothstep(0.35, 0.7, f) * 0.35;
        col += vec3(0.9, 0.95, 1.0) * smoothstep(0.8, 1.0, edge) * 0.25;
        col += vec3(1.0, 0.8, 0.5) * glow * 0.12;
        if (vF < 0.04) discard;
        gl_FragColor = vec4(col * dim * mix(vec3(0.82, 0.92, 1.0), vec3(1.0), dim), 0.94 * vF);
      }`,
    // 第十轮：水面自己也算深度。原来不算，接触阴影会给水下的身子描一圈边，看起来像半透明的影子
    transparent: true, depthWrite: true,
  })
}

export function makeWaters(grain) {
  const group = new T.Group()
  const draw = rng('waters')

  // 河面：沿河的中线铺一条带子，两边比河宽多一点（伸进岸里，被岸遮住）
  const riverMat = flowMaterial(GARDEN.water, GARDEN.waterDeep)
  for (const L of RIVER_LINES) {
    const pos = [], along = [], side = [], idx = [], gone = []      // gone：出了海口就淡掉，融进海里（第十轮）
    L.line.forEach((p, i) => {
      const w = p.w + 0.55, nx = p.dz, nz = -p.dx
      for (const s of [-1, 1]) { pos.push(p.x + nx * w * s, p.level, p.z + nz * w * s); along.push(p.s); side.push(s); gone.push(Math.min(1, Math.max(0, (Math.hypot(p.x, p.z) - coastR(p.x, p.z) + 4) / 6, -0.15 - lakeDist(p.x, p.z).d / 2.6))) }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('along', new T.Float32BufferAttribute(along, 1))
    g.setAttribute('side', new T.Float32BufferAttribute(side, 1))
    g.setAttribute('gone', new T.Float32BufferAttribute(gone, 1))
    g.setIndex(idx)
    const m = new T.Mesh(g, riverMat)
    m.renderOrder = 1.5; m.position.y = 0.012      // 流进湖里的那一段慢慢淡掉，和湖接上
    group.add(m)
  }

  // 镜湖：颜色跟着天色走，像镜子
  // 第七轮：湖和河用同一种水，接在一起看不出缝；湖里流得慢，天光多一点
  const lakeMat = flowMaterial(GARDEN.water, GARDEN.waterDeep)
  for (const L of LAKES) {
    const g = new T.CircleGeometry(1, 64).rotateX(-Math.PI / 2)
    const P = g.attributes.position, along = [], side = []
    for (let i = 0; i < P.count; i++) { along.push(P.getX(i) * L.rx * 0.6); side.push(i ? 0.8 : 0) }
    g.setAttribute('along', new T.Float32BufferAttribute(along, 1)); g.setAttribute('side', new T.Float32BufferAttribute(side, 1))
    const m = new T.Mesh(g, lakeMat)
    m.renderOrder = 1
    m.scale.set(L.rx + 1.2, 1, L.rz + 1.2)
    m.rotation.y = L.turn
    m.position.set(L.x, L.level, L.z)
    group.add(m)
  }

  // 海：海湾那一边铺一大片海面，靠岸的地方被沙滩挡住
  const seaMat = new T.MeshPhongMaterial({ color: 0x5fb8cc, shininess: 110, specular: 0xf0f8ff, transparent: true, opacity: 0.94 })
  {
    const pos = [], idx = [], seg = 220
    const a0 = SEA_TURN - 1.6, a1 = SEA_TURN + 1.6
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (a1 - a0) * i / seg, sx = Math.sin(a), sz = Math.cos(a)
      const dw = Math.abs(((a - WETLAND.turn + Math.PI * 3) % (Math.PI * 2)) - Math.PI), inner = Math.min(R - 2, coastR(sx * 60, sz * 60) - 16, dw < 0.3 ? 65 : 999)      // 湿地那一段，水一直漫到里面
      pos.push(sx * inner, LAYOUT.sea, sz * inner, sx * (R + 0.05), LAYOUT.sea, sz * (R + 0.05))
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const sea = new T.Mesh(g, seaMat)
    sea.receiveShadow = true
    group.add(sea)
  }

  // 海水从岛边漫下去：一道很宽的水幕，往下越来越淡，落进云里
  const fallMat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time; varying vec2 vUv;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        float c = floor(vUv.x * 900.0), r = h(c);
        float flow = fract(vUv.y * (3.0 + 2.0 * r) + time * (0.5 + 0.4 * r) + r * 7.0);
        float a = (0.35 + 0.45 * smoothstep(0.4, 1.0, flow)) * smoothstep(0.0, 0.7, vUv.y);
        vec3 col = mix(vec3(0.75, 0.9, 0.97), vec3(1.0), smoothstep(0.6, 1.0, flow));
        gl_FragColor = vec4(col, a * 0.85);
      }`,
    transparent: true, depthWrite: false, side: T.DoubleSide,
  })
  {
    const pos = [], uv = [], idx = []
    const runs = []
    let cur = null
    for (let i = 0; i <= 720; i++) {
      const a = i / 720 * Math.PI * 2, x = Math.sin(a) * (R - 0.5), z = Math.cos(a) * (R - 0.5)
      if (inSea(x, z)) { if (!cur) runs.push(cur = []); cur.push(a) } else cur = null
    }
    for (const run of runs) {
      const base = pos.length / 3
      run.forEach((a, i) => {
        const sx = Math.sin(a), sz = Math.cos(a), t = i / (run.length - 1)
        pos.push(sx * (R + 0.15), LAYOUT.sea, sz * (R + 0.15), sx * (R + 1.2), LAYOUT.sea - 26, sz * (R + 1.2))
        uv.push(t, 1, t, 0)
        if (i) { const k = base + (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) }
      })
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    const m = new T.Mesh(g, fallMat)
    m.renderOrder = 2
    group.add(m)
  }

  // 桥和码头
  const S = new Kit(), Glow = new Kit()
  const honey = 0xd9a05a, honeyDark = 0xa8703a
  for (const B of BRIDGES) {
    const ux = (B.b.x - B.a.x) / B.len, uz = (B.b.z - B.a.z) / B.len, turn = Math.atan2(ux, uz)
    const n = Math.max(4, Math.ceil(B.len / 0.28))
    const yAt = t => B.ya + (B.yb - B.ya) * t + B.arch * Math.sin(Math.PI * t)
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = B.a.x + ux * B.len * t, z = B.a.z + uz * B.len * t
      const slope = Math.atan2(yAt(Math.min(1, t + 0.01)) - yAt(Math.max(0, t - 0.01)), B.len * 0.02)
      S.put(G.box, shade(honey, 0.9 + 0.2 * draw()), x, yAt(t) + 0.04, z, 1.3, 0.08, B.len / n - 0.02, turn, -slope)
      if (k % 3 === 0) for (const s of [-1, 1]) {
        const px = x + uz * s * 0.68, pz = z - ux * s * 0.68
        S.put(G.cyl8, honeyDark, px, yAt(t) + 0.25, pz, 0.035, 0.45, 0.035)
        if (k % 6 === 0) Glow.put(G.ball, GARDEN.glow, px, yAt(t) + 0.52, pz, 0.06)
      }
    }
    for (const s of [-1, 1]) {
      let prev = null
      for (let k = 0; k <= n; k += 3) {
        const t = k / n, p = [B.a.x + ux * B.len * t + uz * s * 0.68, yAt(t) + 0.45, B.a.z + uz * B.len * t - ux * s * 0.68]
        if (prev) S.beam(honeyDark, prev, p, 0.025)
        prev = p
      }
    }
    // 栈道下面是一根根木桩；真正的桥下面是石拱
    const mx = (B.a.x + B.b.x) / 2, mz = (B.a.z + B.b.z) / 2
    if (B.walk) {
      for (const t of [0, 0.5]) { const x = B.a.x + ux * B.len * t, z = B.a.z + uz * B.len * t, y = yAt(t); for (const s of [-1, 1]) S.put(G.cyl8, honeyDark, x + uz * s * 0.55, y - 0.8, z - ux * s * 0.55, 0.06, 1.6, 0.06) }
      continue
    }
    S.put(new T.TorusGeometry(B.len * 0.46, 0.1, 6, 20, Math.PI), shade(honey, 0.8), mx, (B.ya + B.yb) / 2 + B.arch - 0.05, mz, 1, 0.75, 1, turn + Math.PI / 2, 0, Math.PI)
  }
  // 码头：木栈道伸进海里，两边系着小帆船
  const boats = []
  {
    const dx = Math.sin(DOCK.turn), dz = Math.cos(DOCK.turn)
    const start = coastR(DOCK.x, DOCK.z) - 3
    for (let k = 0; k < 26; k++) {
      const r = start + k * 0.5, x = dx * r, z = dz * r
      S.put(G.box, shade(honey, 0.85 + 0.25 * draw()), x, LAYOUT.sea + 0.55, z, 1.6, 0.08, 0.46, DOCK.turn)
      if (k % 4 === 0) for (const s of [-1, 1]) {
        S.put(G.cyl8, honeyDark, x + dz * s * 0.8, LAYOUT.sea + 0.1, z - dx * s * 0.8, 0.07, 1.4, 0.07)
        Glow.put(G.ball, GARDEN.glow, x + dz * s * 0.8, LAYOUT.sea + 0.95, z - dx * s * 0.8, 0.07)
      }
    }
    for (let i = 0; i < 4; i++) {
      const r = start + [3.2, 4.2, 8.4, 12.6][i], s = i ? 1 : -1      // 左边靠外的位置留给乌篷船（第八轮）
      boats.push({ x: dx * r + dz * s * 2.0, z: dz * r - dx * s * 2.0, turn: DOCK.turn + (draw() - 0.5) * 0.4, ph: draw() * 6, sail: [0xfff2df, 0xf6c0c8, 0xd8e8f8, 0xf2d898][i] })
    }
  }
  const boatGroup = []
  for (const b of boats) {
    const K = new Kit()
    K.put(G.ball, honeyDark, 0, 0, 0, 0.45, 0.22, 1.2)
    K.put(G.box, honey, 0, 0.14, 0, 0.6, 0.04, 1.8)
    K.put(G.cyl8, COLOR.woodDark, 0, 1.0, 0.1, 0.035, 1.8, 0.035)
    K.put(G.cone, b.sail, 0, 1.05, -0.25, 0.04, 1.5, 0.55, 0, 0, 0)
    const m = K.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls'))
    m.position.set(b.x, LAYOUT.sea + 0.12, b.z)
    m.rotation.y = b.turn
    group.add(m)
    boatGroup.push({ m, b })
  }
  const solid = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')
  group.add(S.mesh(solid))
  const glowMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(GARDEN.glow), emissiveIntensity: 0.1 })
  const lights = Glow.mesh(glowMat)
  lights.castShadow = false
  group.add(lights)

  let t = 0
  function update(dt, night, sky, gloom = 0) {
    t += dt
    riverMat.uniforms.dim.value = lakeMat.uniforms.dim.value = 1 - gloom      // 阴天、暴雨时水面跟着天色暗下来
    riverMat.uniforms.time.value = t
    riverMat.uniforms.glow.value = night
    lakeMat.uniforms.time.value = t * 0.35
    lakeMat.uniforms.glow.value = night
    fallMat.uniforms.time.value = t
    glowMat.emissiveIntensity = 0.1 + night * 0.95
    if (sky) {
      riverMat.uniforms.sky.value.copy(sky)
      lakeMat.uniforms.sky.value.copy(sky)
      seaMat.color.set(0x4fb0c8).lerp(sky, 0.25).multiplyScalar(1 - 0.6 * gloom)
    }
    for (const { m, b } of boatGroup) {
      m.position.y = LAYOUT.sea + 0.12 + 0.05 * Math.sin(t * 1.1 + b.ph)
      m.rotation.z = 0.05 * Math.sin(t * 0.9 + b.ph)
    }
  }
  return { group, update, boats, boatMeshes: boatGroup.map(b => b.m) }
}
