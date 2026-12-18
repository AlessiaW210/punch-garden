// 中心花园：把神树脚下的高台做成一座小小的巴比伦空中花园。
// 第四轮（2026-12-18）：去掉清冷的石阶，改成暖木和蜜糖色的拱廊、一条贴着高台绕下来的螺旋缓坡、夜里会发柔光的水幕；花换成真叶片的花，一丛丛自然散开。
//   高台的外墙：一圈琥珀色的拱廊，拱洞里黄昏和夜里透出暖光；腰上一道蓝釉砖带，嵌着金色的小花；顶上一排阶梯形的雉堞，长春藤从檐口垂下来。
//   墙脚：一圈睡莲池，开着蓝睡莲；四段台阶从池上过。
//   雨幕：水从檐口落进池里，像一道道银丝，池面上浮着淡淡的七彩水雾。
//   四架螺旋水车（阿基米德螺旋）从池里把水送回高台顶上，一直在转。
//   花园：池外到花环路之间，矮树篱围出一块块花床，四座亭子，海枣、香柏、柏树、石榴、无花果夹道，桃树开花；鸟在上面绕着飞。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng, glowTexture } from './kit/tools.js'
import { Kit, G, shade } from './houses.js'
import { COLOR, GARDEN } from './palette.js'
import { SIZE } from './scale.js'
import { LAYOUT, RIVER_LINES, riverDist } from './layout.js'
import { makeBlooms, scatterClumps } from './blooms.js'
import { turnGap } from './stage.js'
import { islandY } from './island.js'

const WATER = LAYOUT.water               // 池面
const TIERS = LAYOUT.terraces             // 三层：半径和台面高度
const [M0, M1] = LAYOUT.moat
// 每层的外墙：从这层的台面一直到下一层的台面（最下一层到池面）
const WALLS = TIERS.map((t, i) => ({ r: t.r, top: t.top, bottom: i + 1 < TIERS.length ? TIERS[i + 1].top : WATER - 0.1 }))

const PAV = (LAYOUT.moat[1] + LAYOUT.garden) / 2       // 亭子所在的半径
const nearPath = (a, k = 0.2) => LAYOUT.paths.some(p => turnGap(a, p) < k)
// 螺旋缓坡：第 i 段贴着第 i 层墙外面绕半圈
const RAMPS = LAYOUT.ramps
const TAU = Math.PI * 2
const wrapA = a => ((a % TAU) + TAU) % TAU
const onRamp = (i, a) => wrapA(a - RAMPS[i].a0) <= RAMPS[i].a1 - RAMPS[i].a0
const rampYAt = (p, a) => p.y0 + (p.y1 - p.y0) * wrapA(a - p.a0) / (p.a1 - p.a0)
const EXIT = RAMPS[2].a1
// 两条河流进、流出睡莲池的方向
const INLETS = RIVER_LINES.map(L => { const p = L.id === 'north' ? L.line[L.line.length - 1] : L.line[0]; return { a: Math.atan2(p.x, p.z), w: p.w } })
const nearInlet = (a, r, pad = 0.6) => INLETS.some(q => turnGap(a, q.a) * r < q.w + pad)
// 螺旋水车在缓坡没占的那半圈上：每层两架
const SCREWS = [0, 1, 2].map(k => { const w = 2 - k, i = w; const free = RAMPS[i].a1 + Math.PI / 2; return [free - 0.5, free + 0.5].map(a => ({ k, a })) }).flat()
// 台阶两边的矮墙在 0.82 以内，水池和树篱在这个宽度以外
const pathGap = r => Math.asin(Math.min(1, 1.0 / r))

/** 在半径 r、角 a 的立面上的一点（t 沿切线，y 高度，o 往外）。 */
function onWall(r, a, t, y, o = 0) {
  const ox = Math.sin(a), oz = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a)
  return [ox * (r + o) + tx * t, y, oz * (r + o) + tz * t]
}

function arcade(S, L, draw, W, wi) {
  const RA = W.r + 0.06, TOP = W.top, BOT = W.bottom, H = TOP - BOT
  const bays = Math.round(W.r * 9), bayA = Math.PI * 2 / bays, bayW = bayA * RA
  const rad = bayW * 0.34, spring = BOT + Math.max(0.15, H - 0.45 - rad)
  // 墙身：一圈砂岩
  S.put(new T.CylinderGeometry(W.r, W.r + 0.05, H + 0.1, Math.round(W.r * 16), 1, true), shade(GARDEN.amberDark, 0.85), 0, BOT + H / 2 - 0.05, 0)
  for (let i = 0; i < bays; i++) {
    const a = (i + 0.5) * bayA
    const P = (t, y, o) => onWall(RA, a, t, y, o)
    const opening = turnGap(a, RAMPS[wi].a0 + 0.1) < 0.22     // 缓坡从这里起步，墙头不砌
    // 拱洞：深色的凹进去，黄昏和夜里透出琥珀色的光
    L.put(G.box, GARDEN.recess, ...P(0, (BOT + spring + rad) / 2, -0.04), bayW * 0.68, spring + rad - BOT, 0.04, a)
    // 两边的墩子
    for (const sgn of [-1, 1]) S.put(G.box, shade(GARDEN.amber, 0.92 + 0.12 * draw()), ...P(sgn * bayW * 0.42, (BOT + TOP) / 2, 0), bayW * 0.18, H, 0.16, a)
    // 拱券：九块楔石排成半圆
    for (let k = 0; k <= 8; k++) {
      const th = Math.PI * k / 8
      S.put(G.box, shade(GARDEN.amberDark, 1 + 0.1 * (k % 2)), ...P(Math.cos(th) * rad, spring + Math.sin(th) * rad, 0.01), rad * 0.42, 0.08, 0.14, a, 0, th + Math.PI / 2)
    }
    // 拱上面的墙、蓝釉砖带和金花
    S.put(G.box, shade(GARDEN.amber, 0.96), ...P(0, (spring + rad + TOP) / 2, -0.01), bayW * 0.7, TOP - spring - rad, 0.12, a)
    S.put(G.box, GARDEN.glaze, ...P(0, TOP - 0.13, 0.02), bayW * 1.02, 0.1, 0.1, a)
    S.put(G.ball, GARDEN.gold, ...P(0, TOP - 0.13, 0.08), 0.03, 0.03, 0.015, a)
    // 檐口、檐口上一条花槽、阶梯形的雉堞
    S.put(G.box, shade(GARDEN.amberDark, 1.05), ...P(0, TOP + 0.03, 0.05), bayW * 1.02, 0.07, 0.3, a)
    if (opening) continue
    S.put(G.box, GARDEN.terracotta, ...P(0, TOP + 0.1, -0.12), bayW * 0.98, 0.1, 0.22, a)
    for (let f = 0; f < 3; f++) S.put(G.ball, f % 2 ? shade(GARDEN.ivyLight, 1) : GARDEN.beds[Math.floor(draw() * GARDEN.beds.length)], ...P((f - 1) * bayW * 0.3, TOP + 0.2, -0.12), 0.09, 0.07, 0.09, a)
    if (i % 2) S.put(G.box, shade(GARDEN.amber, 1.08), ...P(0, TOP + 0.13, 0.08), bayW * 0.3, 0.14, 0.1, a)
    // 长春藤：一串串从檐口垂下来，像空中花园往下溢出来的绿
    if (draw() < 0.75) {
      const n = 1 + Math.floor(draw() * 3)
      for (let st = 0; st < n; st++) {
        const t0 = (draw() - 0.5) * bayW * 0.9, len = Math.min(H * 0.95, 0.3 + draw() * H)
        for (let k = 0; k < len / 0.07; k++) {
          const y = TOP - k * 0.07, sway = Math.sin(k * 0.7 + st) * 0.03
          S.put(G.ball, shade(k % 3 ? GARDEN.ivy : GARDEN.ivyLight, 0.85 + 0.3 * draw()), ...P(t0 + sway, y, 0.11 + draw() * 0.04), 0.05 + draw() * 0.025, 0.045, 0.03, a)
          if (draw() < 0.06) S.put(G.ball, GARDEN.beds[Math.floor(draw() * 3)], ...P(t0 + sway, y, 0.15), 0.025, 0.025, 0.02, a)
        }
      }
    }
  }
}

/** 一层台地的台面：一圈草地，靠里一圈花，夹着小路。返回台面上要种的树。 */
function terrace(S, Fl, draw, rIn, rOut, y, ri) {
  const pos = [], col = [], idx = []
  const rows = 6, seg = Math.round(rOut * 20)
  const grass = new T.Color(COLOR.grass), light = new T.Color(COLOR.grassLight), paving = new T.Color(COLOR.path)
  for (let i = 0; i <= rows; i++) {
    const r = rIn + (rOut - rIn) * i / rows
    for (let j = 0; j < seg; j++) {
      const a = j / seg * Math.PI * 2
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r)
      const c = grass.clone().lerp(light, 0.3 + 0.3 * Math.sin(a * 7 + r))
      // 台面中间一圈铺石小路
      if (Math.abs(r - (rIn + rOut) / 2) < (rOut - rIn) * 0.12) c.lerp(paving, 0.85)
      col.push(c.r, c.g, c.b)
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg
    idx.push(a, c, b, b, c, d)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  S.parts.push([g, new T.Color(0xffffff), new T.Matrix4()])
  // 花：靠墙根一圈，靠外沿一圈
  const trees = []
  for (const [r, w, inner] of [[rIn + 0.4, 0.5, true], [rOut - 0.38, 0.4, false]]) {
    const clumps = scatterClumps(draw, () => { const a = draw() * TAU; return [Math.sin(a) * (r + (draw() - 0.5) * w), Math.cos(a) * (r + (draw() - 0.5) * w)] },
      Math.round(r * 22), GARDEN.beds, (x, z) => !(inner && onRamp(ri, Math.atan2(x, z))) && Math.abs(Math.hypot(x, z) - r) < w / 2 + 0.05)
    for (const [x, z, c] of clumps) Fl.push([x, y + 0.02, z, c])
  }
  // 小树：每层一圈，柏树、海枣、石榴、无花果轮着种，躲开台阶和水车
  const n = Math.round(rOut * 1.3), kinds = ['cypress', 'pomegranate', 'palm', 'fig', 'cypress', 'peach']
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) / n * Math.PI * 2
    if (SCREWS.some(q => turnGap(a, q.a) < 0.22)) continue
    const r = rOut - 0.5
    trees.push({ kind: kinds[k % kinds.length], x: Math.sin(a) * r, y, z: Math.cos(a) * r, s: 0.42 + 0.12 * draw(), turn: draw() * 6.28 })
  }
  return trees
}

/** 螺旋缓坡：每段贴着一层墙外绕半圈往下。坡面是蜜糖色的砂岩，外沿一道暖木扶手，隔几步一盏小灯；
 *  外侧是一排小拱，最后一段架在睡莲池上，像一座弯弯的拱桥。 */
function spiralRamps(S, L, draw) {
  const honey = new T.Color(GARDEN.amber), wood = new T.Color(GARDEN.amberDark), deck = new T.Color(GARDEN.deck)
  RAMPS.forEach((p, i) => {
    const floor = i < 2 ? LAYOUT.terraces[i + 1].top : WATER - 0.2
    const sweep = p.a1 - p.a0, n = Math.ceil(sweep * p.r1 / 0.25)
    const pos = [], col = [], idx = []
    for (let k = 0; k <= n; k++) {
      const a = p.a0 + sweep * k / n, y = p.y0 + (p.y1 - p.y0) * k / n
      const sx = Math.sin(a), sz = Math.cos(a)
      const tone = 0.92 + 0.1 * ((k % 4) < 2 ? 1 : 0)
      const cd = deck.clone().multiplyScalar(tone), cw = honey.clone().multiplyScalar(0.9)
      // 坡面（里沿、外沿）和外侧的墙面（上、下）
      pos.push(sx * p.r0, y + 0.02, sz * p.r0, sx * p.r1, y + 0.02, sz * p.r1, sx * p.r1, y + 0.02, sz * p.r1, sx * p.r1, floor, sz * p.r1)
      col.push(cd.r, cd.g, cd.b, cd.r, cd.g, cd.b, cw.r, cw.g, cw.b, cw.r * 0.8, cw.g * 0.8, cw.b * 0.8)
      if (k) {
        const b = (k - 1) * 4, c = k * 4
        idx.push(b, c, b + 1, b + 1, c, c + 1, b + 2, c + 2, b + 3, b + 3, c + 2, c + 3)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    S.parts.push([g, new T.Color(0xffffff), new T.Matrix4()])
    // 外侧一排小拱（深色的拱洞，夜里透暖光），扶手、灯和花盆
    const steps = Math.floor(sweep * p.r1 / 0.7)
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, a = p.a0 + sweep * t, y = p.y0 + (p.y1 - p.y0) * t
      const h = y - floor
      if (h > 0.35) L.put(G.box, GARDEN.recess, ...onWall(p.r1, a, 0, floor + Math.min(h - 0.12, 0.55) / 2 + 0.02, 0.01), 0.36, Math.min(h - 0.12, 0.55), 0.03, a)
      if (h > 0.35) L.put(G.cyl, GARDEN.recess, ...onWall(p.r1, a, 0, floor + Math.min(h - 0.12, 0.55) + 0.02, 0.01), 0.18, 0.03, 0.18, a, Math.PI / 2)
      const post = onWall(p.r1 - 0.06, a, 0, y + 0.22, 0)
      S.put(G.cyl8, wood, ...post, 0.035, 0.42, 0.035)
      if (k % 3 === 0) L.put(G.ball, GARDEN.glow, post[0], y + 0.48, post[2], 0.06)
      else if (k % 3 === 1 && draw() < 0.7) {
        S.put(G.cyl8, GARDEN.terracotta, ...onWall(p.r0 + 0.15, a, 0, y + 0.09, 0), 0.08, 0.14, 0.08)
        S.put(G.ball, GARDEN.beds[k % GARDEN.beds.length], ...onWall(p.r0 + 0.15, a, 0, y + 0.22, 0), 0.1)
      }
    }
    let prev = null
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, a = p.a0 + sweep * t, y = p.y0 + (p.y1 - p.y0) * t
      const q = onWall(p.r1 - 0.06, a, 0, y + 0.42, 0)
      if (prev) S.beam(wood, prev, q, 0.022)
      prev = q
    }
    // 最后一段架在池上：下面几根墩子
    if (i === 2) for (let k = 0; k <= 8; k++) {
      const a = p.a0 + sweep * k / 8, y = p.y0 + (p.y1 - p.y0) * k / 8
      S.put(G.box, honey.clone().multiplyScalar(0.85), ...onWall((p.r0 + p.r1) / 2, a, 0, (y + floor) / 2, 0), 0.3, y - floor, 0.8, a)
    }
  })
  // 最后一段走下来以后，一小段栈道跨过睡莲池上岸
  const p = RAMPS[2], land = LAYOUT.moat[1] + 0.6, y1 = islandY(Math.sin(EXIT) * land, Math.cos(EXIT) * land)
  for (let k = 0; k < 6; k++) {
    const r = p.r1 + (land - p.r1) * (k + 0.5) / 6, y = p.y1 + (y1 - p.y1) * (k + 0.5) / 6
    S.put(G.box, shade(GARDEN.deck, 0.95 + 0.08 * (k % 2)), Math.sin(EXIT) * r, y, Math.cos(EXIT) * r, 1.4, 0.08, (land - p.r1) / 6 + 0.02, EXIT)
  }
}

function moatGeometry() {
  // 四段弧形水面，台阶两边留出来
  const pos = [], col = [], idx = []
  const deep = new T.Color(GARDEN.waterDeep), light = new T.Color(GARDEN.water)
  const rows = 8, cols = 48
  for (let q = 0; q < 4; q++) {
    const a0 = LAYOUT.paths[q], a1 = LAYOUT.paths[(q + 1) % 4] + (q === 3 ? Math.PI * 2 : 0)
    const first = pos.length / 3
    for (let i = 0; i <= rows; i++) {
      const r = M0 - 0.2 + (M1 + 0.1 - M0) * i / rows, g = 0
      for (let j = 0; j <= cols; j++) {
        const a = a0 + g + (a1 - a0 - 2 * g) * j / cols
        pos.push(Math.sin(a) * r, WATER, Math.cos(a) * r)
        const c = deep.clone().lerp(light, Math.sin(Math.PI * i / rows) * 0.8)
        col.push(c.r, c.g, c.b)
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = first + i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function moatRim(S, Lily, draw) {
  // 池外沿一圈白石，台阶两头收口
  const n = 120
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2
    if (turnGap(a, EXIT) * M1 < 0.8 || nearInlet(a, M1)) continue
    S.put(G.box, shade(GARDEN.deck, 0.92 + 0.08 * draw()), Math.sin(a) * (M1 + 0.1), WATER + 0.06, Math.cos(a) * (M1 + 0.1), M1 * Math.PI * 2 / n + 0.02, 0.3, 0.26, a)
  }
  // 睡莲：圆叶子和蓝色的花
  for (let i = 0; i < 260; i++) {
    const a = draw() * Math.PI * 2, r = M0 + 0.3 + draw() * (M1 - M0 - 0.45)
    if (onRamp(2, a) && r > RAMPS[2].r0 - 0.1 && r < RAMPS[2].r1 + 0.1) continue
    const x = Math.sin(a) * r, z = Math.cos(a) * r, s = 0.1 + draw() * 0.09
    S.put(G.cyl, shade(GARDEN.lilyPad, 0.85 + 0.3 * draw()), x, WATER + 0.01, z, s, 0.012, s)
    if (draw() < 0.32) {
      for (let k = 0; k < 8; k++) {
        const t = k / 8 * Math.PI * 2, ring = k % 2 ? 0.05 : 0.035
        Lily.put(G.ball, shade(GARDEN.lily, 0.9 + 0.2 * (k % 2)), x + Math.cos(t) * ring, WATER + 0.05 + (k % 2) * 0.015, z + Math.sin(t) * ring, 0.045, 0.02, 0.022, -t, 0, 0.5)
      }
      Lily.put(G.ball, GARDEN.gold, x, WATER + 0.07, z, 0.022)
    }
  }
}

/** 雨幕：从檐口落进池里的银丝，一道道往下流。 */
function rainCurtain() {
  const pos = [], uv = [], seed = [], idx = []
  const quad = (r, a, w, top, bottom) => {
    const base = pos.length / 3, s = Math.random() * 50
    for (const [t, y, u, v] of [[-w, top, 0, 1], [w, top, 1, 1], [-w, bottom, 0, 0], [w, bottom, 1, 0]]) { pos.push(...onWall(r, a, t, y)); uv.push(u, v); seed.push(s) }
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3)
  }
  // 墙上：只在缓坡没贴着的那半圈落水幕
  WALLS.forEach((W, wi) => {
    const bays = Math.round(W.r * 9), bayA = Math.PI * 2 / bays
    for (let i = 0; i < bays; i++) {
      const a = (i + 0.5) * bayA
      if (onRamp(wi, a) || turnGap(a, RAMPS[wi].a0) < 0.3) continue
      if (wi === 2 && nearInlet(a, W.r, 0.4)) continue
      quad(W.r + 0.24, a, bayA * W.r * 0.48, W.top, W.bottom)
    }
  })
  // 架在池上的那段缓坡：水从外沿垂进池里
  const p = RAMPS[2], n = Math.floor((p.a1 - p.a0) * p.r1 / 0.9)
  for (let i = 1; i < n - 1; i++) {
    const a = p.a0 + (p.a1 - p.a0) * (i + 0.5) / n
    if (nearInlet(a, p.r1, 0.3)) continue
    quad(p.r1 + 0.08, a, 0.38, rampYAt(p, a) - 0.02, WATER)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('seed', new T.Float32BufferAttribute(seed, 1))
  g.setIndex(idx)
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, bright: { value: 0.6 } },
    vertexShader: `attribute float seed; varying vec2 vUv; varying float vSeed;
      void main(){ vUv = uv; vSeed = seed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time; uniform float bright; varying vec2 vUv; varying float vSeed;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        float cols = 11.0;
        float c = floor(vUv.x * cols);
        float fx = fract(vUv.x * cols);
        float r = h(c + vSeed);
        if (r < 0.3) discard;
        float line = 1.0 - smoothstep(0.0, 0.09 + 0.05 * r, abs(fx - 0.5));
        float drops = fract(vUv.y * (2.0 + 2.0 * r) + time * (0.9 + 0.8 * r) + r * 7.0);
        float a = line * (0.35 + 0.65 * smoothstep(0.55, 1.0, drops));
        a *= smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        // 落到下面时带一点七彩
        vec3 rainbow = 0.5 + 0.5 * cos(6.2832 * (vUv.x * 0.7 + time * 0.05 + vec3(0.0, 0.33, 0.67)));
        vec3 col = mix(vec3(0.92, 0.96, 1.0), rainbow, 0.35 * smoothstep(0.45, 0.0, vUv.y));
        gl_FragColor = vec4(col * a * bright, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  })
  return new T.Mesh(g, mat)
}

/** 池面上的七彩水雾：一圈很淡的光点。 */
function rainbowMist() {
  const n = 420, pos = [], col = []
  for (let i = 0; i < n; i++) {
    const W = WALLS[i % WALLS.length], a = Math.random() * Math.PI * 2, r = W.r + 0.2 + Math.random() * 0.7
    pos.push(Math.sin(a) * r, W.bottom + 0.15 + Math.random() * 0.5, Math.cos(a) * r)
    const c = new T.Color(GARDEN.mist[i % GARDEN.mist.length])
    col.push(c.r, c.g, c.b)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  const mat = new T.PointsMaterial({ size: 20, map: glowTexture(), vertexColors: true, transparent: true, opacity: 0.35,
    depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: false })
  return new T.Points(g, mat)
}

/** 一架螺旋水车：斜放的木轴、绕着轴的螺旋叶片，叶片里带着水。 */
function screw(group, solid, glow, a, from, to) {
  // from 和 to：{ r, y }，从下一层的水边斜着搭到上一层的檐口
  const bottom = new T.Vector3(Math.sin(a) * from.r, from.y, Math.cos(a) * from.r)
  const top = new T.Vector3(Math.sin(a) * to.r, to.y, Math.cos(a) * to.r)
  const axis = top.clone().sub(bottom), L = axis.length()
  // 支架（不动）
  const K = new Kit()
  for (const t of [0.15, 0.85]) {
    const p = bottom.clone().lerp(top, t)
    for (const s of [-1, 1]) {
      const side = new T.Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(0.38 * s)
      K.beam(COLOR.woodDark, [p.x + side.x, from.y - 0.05, p.z + side.z], [p.x + side.x * 0.8, p.y, p.z + side.z * 0.8], 0.04)
    }
  }
  // 顶上接水的小槽
  K.put(G.box, GARDEN.bronze, top.x, to.y - 0.12, top.z, 0.5, 0.08, 0.5, a)
  group.add(K.mesh(solid))
  // 转的部分：轴、螺旋叶片、几道箍、叶片里的水
  const spin = new T.Group()
  spin.position.copy(bottom).add(top).multiplyScalar(0.5)
  spin.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize())
  const R = new Kit(), Wt = new Kit()
  R.put(G.cyl, GARDEN.bronze, 0, 0, 0, 0.07, L, 0.07)
  const turns = 7, steps = 140, pts = []
  for (let k = 0; k <= steps; k++) {
    const t = k / steps, th = t * turns * Math.PI * 2
    pts.push(new T.Vector3(Math.cos(th) * 0.26, (t - 0.5) * L, Math.sin(th) * 0.26))
  }
  const helix = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 260, 0.045, 5)
  R.parts.push([helix, new T.Color(COLOR.wood), new T.Matrix4()])
  for (let k = 0; k < 5; k++) R.put(new T.TorusGeometry(0.31, 0.02, 4, 20), GARDEN.bronze, 0, (k / 4 - 0.5) * L * 0.9, 0, 1, 1, 1, 0, Math.PI / 2)
  for (let k = 0; k < 18; k++) {
    const t = (k + 0.5) / 18, th = t * turns * Math.PI * 2 + 2.6
    Wt.put(G.ball, GARDEN.water, Math.cos(th) * 0.18, (t - 0.5) * L, Math.sin(th) * 0.18, 0.08, 0.05, 0.08)
  }
  spin.add(R.mesh(solid), Wt.mesh(glow))
  group.add(spin)
  return spin
}

/** 一座亭子：六角白石台，六根琥珀色的柱子，绿釉的屋顶檐角翘起来，金顶，里面一圈长凳，檐下挂灯。 */
function pavilion(S, L) {
  const r = 1.15, h = 1.55
  S.put(new T.CylinderGeometry(1, 1, 1, 6), COLOR.marbleDark, 0, 0.1, 0, r + 0.35, 0.2, r + 0.35)
  S.put(new T.CylinderGeometry(1, 1, 1, 6), COLOR.marble, 0, 0.25, 0, r + 0.15, 0.12, r + 0.15)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2
    const x = Math.sin(a) * r, z = Math.cos(a) * r
    S.put(G.cyl, GARDEN.column, x, 0.3 + h / 2, z, 0.07, h, 0.07)
    S.put(G.cyl, GARDEN.gold, x, 0.32 + h, z, 0.1, 0.06, 0.1)
    S.put(G.cyl, GARDEN.gold, x, 0.34, z, 0.1, 0.06, 0.1)
    // 长凳（朝外的一边空着当门）
    if (i !== 0) {
      const b = (i + 0.5) / 6 * Math.PI * 2
      S.put(G.box, COLOR.wood, Math.sin(b) * (r - 0.25), 0.5, Math.cos(b) * (r - 0.25), r * 0.9, 0.05, 0.22, b)
    }
    L.put(G.ball, GARDEN.glow, Math.sin(a + 0.52) * (r + 0.05), 0.15 + h, Math.cos(a + 0.52) * (r + 0.05), 0.06, 0.09, 0.06)
  }
  S.put(new T.CylinderGeometry(1, 1, 1, 6), GARDEN.amberDark, 0, 0.4 + h, 0, r + 0.12, 0.14, r + 0.12)
  // 屋顶：一层层收小，檐口往上翘
  const prof = []
  for (let k = 0; k <= 12; k++) {
    const t = k / 12
    const rr = (r + 0.75) * (1 - t) ** 1.6 + 0.03
    const y = t * 1.1 + 0.12 * Math.max(0, 1 - t * 4) ** 2 * -1 + 0.14 * (1 - Math.min(1, t * 5))
    prof.push(new T.Vector2(rr, y))
  }
  const roof = new T.LatheGeometry(prof, 6)
  S.put(roof, GARDEN.roofGlaze, 0, 0.45 + h, 0, 1, 1, 1, Math.PI / 6)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + Math.PI / 6
    S.put(G.cone, GARDEN.gold, Math.sin(a) * (r + 0.72), 0.62 + h, Math.cos(a) * (r + 0.72), 0.05, 0.22, 0.05, 0, 0, 0)
  }
  S.put(G.ball, GARDEN.gold, 0, 1.62 + h, 0, 0.13)
  S.put(G.cone, GARDEN.gold, 0, 1.85 + h, 0, 0.05, 0.35, 0.05)
  // 中间一张石桌
  S.put(G.cyl, COLOR.marble, 0, 0.55, 0, 0.3, 0.06, 0.3)
  S.put(G.cyl, COLOR.marble, 0, 0.42, 0, 0.08, 0.26, 0.08)
}

/** 花园：树篱、花床、亭子的位置、夹道的树。返回要种的树。 */
function garden(S, Fl, draw) {
  const trees = []
  const hedgeAt = (r, h, w) => {
    const n = Math.round(r * 8)
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2
      if (LAYOUT.paths.some(p => turnGap(a, p) < pathGap(r) + 0.04)) continue
      const x = Math.sin(a) * r, z = Math.cos(a) * r
      if (riverDist(x, z) < 2.2) continue
      S.put(G.box, shade(GARDEN.hedge, 0.85 + 0.25 * draw()), x, islandY(x, z) + h / 2, z, r * Math.PI * 2 / n + 0.03, h, w, a)
    }
  }
  hedgeAt(M1 + 0.55, 0.3, 0.3)
  hedgeAt(LAYOUT.garden - 0.2, 0.42, 0.36)
  // 花床：每个象限里三条弧形的花带，一条一个颜色，中间留出去亭子的小路
  for (let q = 0; q < 4; q++) {
    const a0 = LAYOUT.paths[q], mid = a0 + Math.PI / 4
    for (const [r, width, ci] of [[M1 + 1.4, 0.8, q], [LAYOUT.garden - 1.3, 1.0, q + 2]]) {
      const g = pathGap(r) + 0.12
      const palette = [0, 1, 2].map(j => GARDEN.beds[(ci + j * 2) % GARDEN.beds.length])
      const clumps = scatterClumps(draw, () => { const a = a0 + g + draw() * (Math.PI / 2 - 2 * g), rr = r + (draw() - 0.5) * width; return [Math.sin(a) * rr, Math.cos(a) * rr] },
        Math.round(260 * width), palette, (x, z) => Math.abs(Math.hypot(x, z) - r) < width / 2 + 0.03 && Math.abs(Math.atan2(x, z) - mid) > 0.17 && riverDist(x, z) > 2)
      for (const [x, z, c] of clumps) Fl.push([x, islandY(x, z) + 0.02, z, c])
      // 花床的石边
      const n = Math.round(r * 5)
      for (const edge of [-1, 1]) for (let i = 0; i < n; i++) {
        const a = a0 + g + (i + 0.5) / n * (Math.PI / 2 - 2 * g)
        if (Math.abs(a - mid) < 0.17) continue
        const rr = r + edge * (width / 2 + 0.06), x = Math.sin(a) * rr, z = Math.cos(a) * rr
        if (riverDist(x, z) < 2) continue
        S.put(G.box, shade(GARDEN.deck, 0.85), x, islandY(x, z) + 0.04, z, rr * (Math.PI / 2 - 2 * g) / n + 0.01, 0.08, 0.08, a)
      }
    }
    // 去亭子的石板小路
    for (let r = M1 + 0.9; r < LAYOUT.garden - 0.5; r += 0.55) {
      const x = Math.sin(mid) * r, z = Math.cos(mid) * r
      S.put(G.cyl, shade(COLOR.path, 0.95 + 0.1 * draw()), x, islandY(x, z) + 0.02, z, 0.24, 0.04, 0.2, draw())
    }
    // 夹道的树：大路两边是海枣和香柏，象限里是石榴、无花果、桃树，池边是垂柳
    for (const side of [-1, 1]) {
      const pa = a0 + (side < 0 ? 0 : Math.PI / 2)
      for (const [r, kind] of [[M1 + 1.2, 'palm'], [M1 + 3.2, 'cypress'], [LAYOUT.garden - 0.9, 'palm']]) {
        const off = side < 0 ? 1.35 : -1.35
        trees.push({ kind, x: Math.sin(pa) * r + Math.cos(pa) * off, z: Math.cos(pa) * r - Math.sin(pa) * off })
      }
    }
    for (const [da, r, kind] of [[-0.42, PAV, 'pomegranate'], [0.42, PAV, 'fig'], [-0.24, LAYOUT.garden - 0.6, 'peach'], [0.24, LAYOUT.garden - 0.6, 'peach'], [-0.16, M1 + 0.9, 'willow'], [0.16, M1 + 0.9, 'willow'], [0, LAYOUT.garden - 0.5, 'cedar']]) {
      if (kind === 'cedar' && q % 2) continue
      trees.push({ kind, x: Math.sin(mid + da) * r, z: Math.cos(mid + da) * r })
    }
  }
  return trees.filter(t => riverDist(t.x, t.z) > 2.5).map(t => ({ ...t, y: islandY(t.x, t.z), s: 0.85 + 0.25 * draw(), turn: draw() * 6.28 }))
}

/** 让一群鸟绕着自己的中心飞、扇翅膀。 */
export function flap(flock, t) {
  for (const b of flock) {
    const a = b.ph + t * b.sp
    const y = b.h + Math.sin(t * 0.7 + b.ph) * 0.6
    b.bird.position.set(b.cx + Math.sin(a) * b.r * (1 + 0.25 * Math.sin(a * 2 + b.ph)), y, b.cz + Math.cos(a) * b.r)
    b.bird.rotation.y = a + (b.sp > 0 ? Math.PI / 2 : -Math.PI / 2)
    for (const [w, s] of b.wings) w.rotation.z = s * Math.sin(t * b.flap + b.ph) * 0.7
  }
}

/** 一群绕着花园飞的鸟。 */
export function birds(group, o = {}) {
  const list = []
  const n = o.n ?? 16, cx = o.x ?? 0, cz = o.z ?? 0, y0 = o.y ?? 0
  for (let i = 0; i < n; i++) {
    const K = new Kit()
    const c = GARDEN.birds[i % GARDEN.birds.length]
    K.put(G.ball, c, 0, 0, 0, 0.07, 0.06, 0.14)
    K.put(G.ball, c, 0, 0.03, 0.12, 0.05)
    K.put(G.cone, GARDEN.gold, 0, 0.03, 0.18, 0.015, 0.05, 0.015, 0, Math.PI / 2)
    const body = K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))
    const wings = []
    const bird = new T.Group()
    bird.add(body)
    for (const s of [-1, 1]) {
      const w = new T.Group()
      const KW = new Kit()
      KW.put(G.box, c, s * 0.13, 0, 0, 0.24, 0.01, 0.1)
      w.add(KW.mesh(new T.MeshLambertMaterial({ vertexColors: true })))
      bird.add(w)
      wings.push([w, s])
    }
    bird.scale.setScalar(1.4)
    group.add(bird)
    list.push({ bird, wings, cx, cz, r: (o.r0 ?? 6) + Math.random() * (o.r1 ?? 9), h: y0 + (o.h0 ?? 3.5) + Math.random() * (o.h1 ?? 4), sp: (0.25 + Math.random() * 0.2) * (i % 3 ? 1 : -1), ph: Math.random() * 6.28, flap: 8 + Math.random() * 4 })
  }
  return list
}

export function makeCentre(grain, treeBase) {
  const group = new T.Group()
  const draw = rng('centre')
  const solid = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')
  const amberGlow = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(GARDEN.glow), emissiveIntensity: 0 })
  const lilyMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(GARDEN.lily), emissiveIntensity: 0.1 })
  const S = new Kit(), Lw = new Kit(), Lily = new Kit()

  const flowers = []
  const terraceTrees = []
  WALLS.forEach((W, i) => arcade(S, Lw, draw, W, i))
  for (let i = 1; i < TIERS.length; i++) terraceTrees.push(...terrace(S, flowers, draw, TIERS[i - 1].r + 0.06, TIERS[i].r, TIERS[i].top, i - 1))
  spiralRamps(S, Lw, draw)
  moatRim(S, Lily, draw)
  const water = new T.Mesh(moatGeometry(), new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x9fc8d8 }))
  water.receiveShadow = true
  group.add(water)

  // 亭子在四个象限中间
  for (let q = 0; q < 4; q++) {
    const a = LAYOUT.paths[q] + Math.PI / 4, r = PAV
    const x = Math.sin(a) * r, z = Math.cos(a) * r
    S.frame = new T.Matrix4().compose(new T.Vector3(x, islandY(x, z), z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a + Math.PI), new T.Vector3(1, 1, 1))
    Lw.frame = S.frame
    pavilion(S, Lw)
  }
  S.frame = new T.Matrix4(); Lw.frame = S.frame

  const treeSpots = [...garden(S, flowers, draw), ...terraceTrees]

  group.add(S.mesh(solid))
  const lights = Lw.mesh(amberGlow)
  lights.castShadow = false
  group.add(lights, Lily.mesh(lilyMat))

  // 花床里的花：真叶片的小花，一丛丛
  group.add(makeBlooms(grain, flowers, 1.15, 'centre-blooms'))

  const curtain = rainCurtain()
  const mist = rainbowMist()
  group.add(curtain, mist)

  // 螺旋水车一级级往上：池里到第三层、第三层到第二层、第二层到顶层，都在缓坡没占的那半圈
  const screws = []
  for (const { k, a } of SCREWS) {
    const levels = [{ r: M0 + 0.9, y: WATER - 0.05 }, ...TIERS.slice().reverse().map(t => ({ r: t.r, y: t.top }))]
    const lo = levels[k], hi = levels[k + 1]
    const from = k === 0 ? lo : { r: lo.r - 0.35, y: lo.y + 0.02 }
    const to = { r: hi.r - 0.25, y: hi.y + 0.25 }
    screws.push(screw(group, solid, lilyMat, a, from, to))
  }
  const flock = birds(group, { h0: 8, h1: 10, r0: 8, r1: 10 })

  // 神树周围往上旋的金色光点
  const motes = 160, mp = new Float32Array(motes * 3), seeds = []
  for (let i = 0; i < motes; i++) seeds.push([Math.random(), Math.random() * 6.28, 0.6 + Math.random() * 0.8])
  const mg = new T.BufferGeometry()
  mg.setAttribute('position', new T.BufferAttribute(mp, 3))
  const motesMat = new T.PointsMaterial({ size: 10, map: glowTexture(), color: GARDEN.gold, transparent: true, opacity: 0.8,
    depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: false })
  const spiral = new T.Points(mg, motesMat)
  spiral.frustumCulled = false
  group.add(spiral)

  let t = 0
  function update(dt, night, hour, pixelsPerUnit) {
    t += dt
    // 拱洞的琥珀光：黄昏最亮（光线斜照进来像被点燃），夜里留一盏盏暖灯
    const dusk = Math.max(Math.exp(-((hour - 18.3) ** 2) / 1.2), Math.exp(-((hour - 6.2) ** 2) / 0.8))
    amberGlow.emissiveIntensity = 0.1 + 0.9 * dusk + 0.7 * night
    lilyMat.emissiveIntensity = 0.08 + 0.45 * night
    curtain.material.uniforms.time.value = t
    curtain.material.uniforms.bright.value = 0.55 + 0.25 * night
    mist.material.size = 0.5 * pixelsPerUnit
    mist.material.opacity = 0.22 + 0.25 * dusk + 0.15 * night
    for (const s of screws) s.rotateY(dt * 1.6)
    flap(flock, t)
    // 光点从树脚绕着树干旋上去，越高越散，升到树冠就淡掉再从下面开始
    for (let i = 0; i < motes; i++) {
      const [p0, a0, sp] = seeds[i]
      const k = (p0 + t * 0.05 * sp) % 1
      const a = a0 + k * 9 + t * 0.3 * sp
      const r = 0.9 + k * 3.4
      mp[i * 3] = treeBase.x + Math.sin(a) * r
      mp[i * 3 + 1] = treeBase.y + 0.2 + k * 22
      mp[i * 3 + 2] = treeBase.z + Math.cos(a) * r
    }
    mg.attributes.position.needsUpdate = true
    motesMat.size = Math.max(3, 0.18 * pixelsPerUnit)
    motesMat.opacity = 0.45 + 0.45 * night
  }
  return { group, update, treeSpots }
}
