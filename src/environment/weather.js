// 第十轮：春天是细细的微雨；夏天有两种，说来就来的阵雨，和带雷的暴雨（雨一阵大一阵小，闪电先亮，隔几秒雷才滚过来，越远隔得越久）。
//   躲在树下、伞下、亭子里，头顶那一小圈就不落雨。夏天晴天的正午，远处的热气会微微晃。
// 天气（第九轮）：岛上不会永远风和日丽。晴一阵，云慢慢聚起来，天暗一点，下一场雨，雨停了地上汪着水，天边挂一道虹。
//   春天的雨细，夏天的雨急，秋天的雨凉；冬天不下雨，下雪的事归 drift.js，这里只让天阴一点。
//   雨丝、落地溅开的水圈、地面变湿、虹，都在这里；阴天的程度 overcast 给灯光、天空、云和镜头后期用。
// 面板里「天气」可以选随它变、一直晴、一直下雨。虹和雨丝的做法原来写在 autumn.js，这一轮搬过来重写。这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../kit/tools.js'

const RAIN = 3800, RINGS = 220, TAU = Math.PI * 2
export function makeWeather({ scene, world }) {
  const draw = rng('weather-9')
  const W = { mode: 'auto', rain: 0, overcast: 0, wetness: 0, rainbow: 0, phase: 'fair', left: 70 + Math.random() * 60, gust: 1, kind: 'drizzle', pour: 0, flash: 0, heat: 0, cover: new T.Vector4(0, 0, 0, 0), eye: null, onFlash: null }
  // 雨丝：在着色器里往下落，落到底从上面再来
  const seed = [], end = []
  for (let i = 0; i < RAIN; i++) { const s = [draw() - 0.5, draw(), draw() - 0.5, 0.8 + 0.5 * draw()]; seed.push(...s, ...s); end.push(0, 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(RAIN * 6), 3)); g.setAttribute('seed', new T.Float32BufferAttribute(seed, 4)); g.setAttribute('end', new T.Float32BufferAttribute(end, 1))
  const u = { t: { value: 0 }, k: { value: 0 }, at: { value: new T.Vector3() }, span: { value: 26 }, fall: { value: 15 }, cover: { value: W.cover }, slant: { value: 0.07 }, streak: { value: 1 } }
  const rain = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec4 seed; attribute float end; uniform float t, span, fall, slant, streak; uniform vec3 at; uniform vec4 cover; varying float a;
      void main(){ float H = span * 0.62, y = H * (1.0 - fract(seed.y + t * fall * seed.w / H)); vec3 p = vec3(seed.x * span, y, seed.z * span); p.xz = mod(p.xz - at.xz + span * 0.5, span) - span * 0.5 + at.xz; p.y += at.y - 1.5 + end * span * 0.02 * streak * seed.w; p.x += (y + end * span * 0.02 * streak) * -slant; a = end; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); if (p.y < cover.w && distance(p.xz, cover.xy) < cover.z) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'uniform float k; varying float a; void main(){ gl_FragColor = vec4(0.86, 0.93, 1.0, k * (0.12 + 0.5 * a)); }' }))
  rain.frustumCulled = false; rain.renderOrder = 7; rain.visible = false; scene.add(rain)
  // 落地的水圈
  const rings = new T.InstancedMesh(new T.RingGeometry(0.72, 1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.5, depthWrite: false }), RINGS); rings.frustumCulled = false; rings.renderOrder = 4; scene.add(rings)
  const R = Array.from({ length: RINGS }, () => ({ t: 9, x: 0, y: 0, z: 0, s: 1 })), M = new T.Matrix4(); let next = 0, owe = 0
  const bowMat = new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float k; varying vec2 u; void main(){ float t = (length(u) - 82.0) / 9.0; vec3 c = clamp(abs(mod(t * -0.78 + vec3(0.0, 0.66, 0.33), 1.0) * 6.0 - 3.0) - 1.0, 0.0, 1.0); float a = smoothstep(0.0, 0.25, t) * smoothstep(1.0, 0.75, t) * smoothstep(0.0, 25.0, u.y); gl_FragColor = vec4(c * a * k * 0.34, 1.0); }' })
  const bow = new T.Mesh(new T.RingGeometry(82, 91, 96, 1, 0, Math.PI), bowMat); bow.frustumCulled = false; bow.renderOrder = 4; scene.add(bow)

  // 闪电：很远的地方一道分叉的亮线，外面一层柔光。每次重新画一道
  const BP = new Float32Array(90 * 18), bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(BP, 3)); const boltMat = new T.MeshBasicMaterial({ color: 0xe8e4ff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false }), bolt = new T.Mesh(bg, boltMat); bolt.frustumCulled = false; bolt.visible = false; bolt.renderOrder = 3; scene.add(bolt)
  function strike() {
    let n = 0; const seg = (x0, y0, x1, y1, w) => { if (n >= 90) return; BP.set([x0 - w, y0, 0, x0 + w, y0, 0, x1 - w, y1, 0, x0 + w, y0, 0, x1 + w, y1, 0, x1 - w, y1, 0], n * 18); n++ }
    const run = (x, y, end, w, lean, deep) => { while (y > end) { const nx = x + (Math.random() - 0.5) * 7 + lean, ny = y - 2.5 - Math.random() * 3; seg(x, y, nx, ny, w); if (deep && Math.random() < 0.28) run(nx, ny, ny - 12 - Math.random() * 14, w * 0.45, (Math.random() < 0.5 ? -1 : 1) * 2.4, false); x = nx; y = ny; w *= 0.965 } }
    run(0, 74, 2, 0.42, (Math.random() - 0.5) * 1.5, true); bg.setDrawRange(0, n * 6); bg.attributes.position.needsUpdate = true
  }
  let nextBolt = 6, beat = 9, power = 0, drawn = false, heavy = 1
  /** 打一个闪。km 是多远：越远越淡，雷来得越晚。 */
  W.bolt = km => { beat = 0; power = Math.min(1, 0.55 + 0.45 / km); drawn = km < 2.6; strike(); W.boltAt = null; if (W.onFlash) W.onFlash(km) }

  const go = (phase, left) => { W.phase = phase; W.left = left; if (phase === 'rain') heavy = 1; if (W.onPhase) W.onPhase(phase) }
  /** 马上下一阵（刚入秋那场雨用）。 */
  W.shower = sec => go('rain', sec)
  W.set = mode => { W.mode = mode; if (mode === 'rain' || mode === 'storm') go('cloudy', 4); else if (mode === 'fair') go('fair', 1e9); else go('fair', 60 + Math.random() * 60) }
  let was = null, t = 0, wet0 = 0
  W.update = (dt, season, night, me, focus, look, zoom) => {
    t += dt
    const winter = season === 'winter'
    if (W.mode === 'storm') W.kind = 'storm'; else if (W.mode === 'rain') W.kind = season === 'spring' ? 'drizzle' : season === 'autumn' ? 'cool' : 'shower'
    const storm = W.kind === 'storm' && W.phase === 'rain' && !winter
    if (season !== was) { if (season === 'autumn' && W.mode === 'auto') W.shower(11); was = season }
    W.left -= dt
    if (W.left <= 0) {
      if (W.phase === 'fair') { W.kind = season === 'spring' ? 'drizzle' : season === 'autumn' ? 'cool' : Math.random() < 0.5 ? 'shower' : 'storm'; go('cloudy', W.kind === 'shower' ? 7 : 16) }
      else if (W.phase === 'cloudy') go('rain', W.mode === 'rain' || W.mode === 'storm' ? 1e9 : W.kind === 'shower' ? 26 + Math.random() * 18 : 55 + Math.random() * 45)
      else { if (!winter) { W.rainbow = 75; if (W.onClear) W.onClear() } go('fair', 110 + Math.random() * 130) }
    }
    const wantRain = W.phase === 'rain' && !winter ? { drizzle: 0.42, shower: 0.85 + 0.15 * Math.sin(t * 0.5), cool: 0.66, storm: 1 }[W.kind] : 0
    // 暴雨一阵紧一阵松
    W.pour += ((storm ? 0.62 + 0.38 * Math.sin(t * 0.23) * Math.sin(t * 0.071 + 1) : 0) - W.pour) * Math.min(1, dt * 0.5)
    W.rain += (wantRain - W.rain) * Math.min(1, dt * 0.7)
    const wantCast = W.phase === 'fair' ? 0 : winter ? 0.45 : W.phase === 'rain' ? { drizzle: 0.72, shower: 0.6, cool: 0.9, storm: 1 }[W.kind] : W.kind === 'storm' ? 0.8 : 0.55
    W.overcast += (wantCast - W.overcast) * Math.min(1, dt * 0.22)
    W.gust = 1 + 1.6 * W.overcast + 1.4 * W.pour
    const keep = season === 'autumn' ? 0.72 : 0; wet0 = Math.max(0, wet0 - dt * 0.016); if (W.rain > 0.3) wet0 = Math.min(1, wet0 + dt * 0.14)
    W.wetness += ((winter ? 0 : Math.max(keep, wet0)) - W.wetness) * Math.min(1, dt * 0.8)
    // 闪电和雷
    nextBolt -= dt; beat += dt
    if (storm && W.rain > 0.5 && nextBolt < 0) { nextBolt = 8 + Math.random() * 12; W.bolt(0.8 + Math.random() * 3.4) }
    const env = (x, up, down) => x < 0 ? 0 : x < up ? x / up : Math.exp(-(x - up) / down)
    W.flash = beat < 3 ? power * Math.max(env(beat, 0.07, 0.16), 0.7 * env(beat - 0.42, 0.09, 0.4)) : 0
    if (W.flash > 0.01 && drawn && me.on && !me.diving) {
      if (!W.boltAt) { const a = (W.eye ? W.eye() : 0) + Math.PI + (Math.random() - 0.5) * 1.1; W.boltAt = [focus.x + Math.sin(a) * 160, focus.y - 4, focus.z + Math.cos(a) * 160, a + Math.PI] }
      bolt.visible = true; bolt.position.set(W.boltAt[0], W.boltAt[1], W.boltAt[2]); bolt.rotation.y = W.boltAt[3]; boltMat.opacity = W.flash
    } else bolt.visible = false
    const noon = me.hour === undefined ? 0 : Math.max(0, 1 - Math.abs(me.hour - 13) / 3.2); W.heat += ((season === 'summer' && W.phase === 'fair' ? noon : 0) * (1 - W.overcast) - W.heat) * Math.min(1, dt * 0.5)
    // 雨丝
    u.slant.value = 0.05 + 0.05 * W.rain + 0.16 * W.pour; u.streak.value = 0.6 + 0.5 * W.rain + 0.9 * W.pour; u.fall.value = 15 + 6 * W.pour * 0
    u.t.value = t; u.k.value = W.rain * (me.diving ? 0 : 1); u.at.value.copy(focus); u.span.value = me.on ? 22 : Math.min(150, 30 / zoom); rain.visible = u.k.value > 0.01
    g.setDrawRange(0, Math.floor(RAIN * Math.min(1, 0.12 + 0.46 * W.rain + 0.42 * W.pour)) * 2)
    owe += dt * (120 * W.rain + 220 * W.pour) * (me.on ? 1 : 0)
    while (owe > 1) { owe--; const a = Math.random() * TAU, r = 9 * Math.sqrt(Math.random()), x = focus.x + Math.sin(a) * r, z = focus.z + Math.cos(a) * r, w = world.water(x, z), q = R[next]; if (Math.hypot(x - W.cover.x, z - W.cover.y) < W.cover.z) continue; next = (next + 1) % RINGS; q.t = 0; q.x = x; q.z = z; q.y = Math.max(world.ground(x, z), w ?? -99) + 0.025; q.s = w !== null ? 0.2 : 0.075 }
    let alive = false
    R.forEach((q, i) => { q.t += dt; const k = q.t / 0.5, s = k < 1 ? q.s * (0.25 + k) : 0; if (s) alive = true; rings.setMatrixAt(i, M.makeScale(s, 1, s).setPosition(q.x, q.y, q.z)) }); rings.visible = alive; if (alive) rings.instanceMatrix.needsUpdate = true
    // 虹总在太阳的对面
    W.rainbow = Math.max(0, W.rainbow - dt)
    bowMat.uniforms.k.value += ((me.on && W.rainbow > 0 && night < 0.3 && !me.diving ? 1 : 0) - bowMat.uniforms.k.value) * Math.min(1, dt * 0.5); bow.visible = bowMat.uniforms.k.value > 0.01
    if (bow.visible) { const a = Math.atan2(-look.x, -look.z); bow.position.set(focus.x + Math.sin(a) * 150, -22, focus.z + Math.cos(a) * 150); bow.rotation.y = a + Math.PI }
  }
  return W
}
