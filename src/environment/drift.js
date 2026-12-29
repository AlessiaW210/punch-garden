// 全岛飘落的东西（第六轮，2026-12-18，替掉第五轮跟着镜头的那一小团）：
//   春天粉白的花瓣、小花和柳絮；秋天的枫叶、银杏叶和干叶；冬天细细的雪花和碎雪粒。
// 做法：每片都是一个点（Points），位置、下落、随风漂移、左右摆、翻转和自转都在着色器里按时间算，
// 所以全岛撒上万片也不费力。点在整座岛上空均匀随机地撒开，风向慢慢转，风一阵一阵，所有东西都顺着风飘。
// 每片的样子从一张 4×4 的小图集里挑：都是画布上自己画的。
//   花瓣：三种不规则的弧形瓣（宽圆的、细长打卷的、一边缺口的），还有五瓣小花和柳絮。
//   叶子：五裂的枫叶、七裂的鸡爪槭、银杏的小扇子、卵形的干叶。
//   雪：两种枝状六角冰晶、一种六角薄片、一种星形，加上圆圆的碎雪粒。
// 每片的大小、透明度、转速、翻转快慢、下落快慢都各不一样：雪大多是很小的碎粒，偶尔一片稍大的冰晶。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../kit/tools.js'
import { LAYOUT } from '../config/layout.js'

const CELL = 128, GRID = 4

// ---------- 图集：16 格，每格一样东西，都画成白色或者自带颜色 ----------
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = CELL * GRID
  const g = c.getContext('2d')
  const cell = (i, draw) => { g.save(); g.translate((i % GRID) * CELL + CELL / 2, Math.floor(i / GRID) * CELL + CELL / 2); draw(); g.restore() }
  const pinkGrad = (r) => { const gr = g.createLinearGradient(0, r, 0, -r); gr.addColorStop(0, '#f08aa6'); gr.addColorStop(0.55, '#fbc8d8'); gr.addColorStop(1, '#fff6f8'); return gr }
  // 0 宽圆的樱花瓣：一边鼓一边收，顶上一道浅缺口
  cell(0, () => { g.fillStyle = pinkGrad(50); g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-46, 20, -40, -44, -8, -46); g.lineTo(2, -36); g.lineTo(10, -48); g.bezierCurveTo(44, -40, 38, 18, 0, 50); g.fill() })
  // 1 细长打卷的花瓣：歪歪的月牙
  cell(1, () => { g.rotate(0.5); g.fillStyle = pinkGrad(54); g.beginPath(); g.moveTo(-6, 54); g.bezierCurveTo(-34, 10, -20, -46, 8, -52); g.bezierCurveTo(-2, -20, 4, 20, -6, 54); g.fill(); g.fillStyle = 'rgba(240,140,170,0.35)'; g.beginPath(); g.ellipse(-8, 0, 5, 30, 0.1, 0, 6.28); g.fill() })
  // 2 一边缺口的心形花瓣（像桃花瓣），白一点
  cell(2, () => { const gr = g.createRadialGradient(0, 30, 4, 0, 0, 56); gr.addColorStop(0, '#f6a8bc'); gr.addColorStop(1, '#fffafc'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-50, 6, -34, -48, -4, -30); g.bezierCurveTo(10, -50, 46, -34, 30, 4); g.bezierCurveTo(24, 22, 10, 34, 0, 46); g.fill() })
  // 3 五瓣小花
  cell(3, () => { for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 2 / 5); const gr = g.createRadialGradient(0, -22, 2, 0, -22, 26); gr.addColorStop(0, '#fffafc'); gr.addColorStop(1, '#f6b4c8'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -24, 16, 22, 0, 0, 6.28); g.fill() } g.fillStyle = '#f6d24a'; g.beginPath(); g.arc(0, 0, 7, 0, 6.28); g.fill() })
  // 4 柳絮：一小团白绒和细丝
  cell(4, () => {
    for (let k = 0; k < 30; k++) { const a = k * 2.4, r = 18 + (k * 37 % 30); g.strokeStyle = `rgba(255,255,255,${0.3 + (k % 5) * 0.1})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.5) * r * 0.5, Math.sin(a + 0.5) * r * 0.5, Math.cos(a) * r, Math.sin(a) * r); g.stroke() }
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 18); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 18, 0, 6.28); g.fill()
  })
  // 叶子：先画轮廓（白），再画深一点的叶脉；颜色由每片自己的色乘上去
  const leaf = (tips, notch, stem) => {
    g.fillStyle = '#ffffff'; g.beginPath()
    tips.forEach(([a, r], k) => {
      const ra = a * Math.PI / 180, next = tips[(k + 1) % tips.length][0]
      let mid = (a + (next < a ? next + 360 : next)) / 2
      g.lineTo(Math.cos(ra - 0.14) * r * 0.62, Math.sin(ra - 0.14) * r * 0.62)
      g.lineTo(Math.cos(ra - 0.05) * r * 0.86, Math.sin(ra - 0.05) * r * 0.86)
      g.lineTo(Math.cos(ra) * r, Math.sin(ra) * r)
      g.lineTo(Math.cos(ra + 0.05) * r * 0.86, Math.sin(ra + 0.05) * r * 0.86)
      g.lineTo(Math.cos(ra + 0.14) * r * 0.62, Math.sin(ra + 0.14) * r * 0.62)
      const rm = mid * Math.PI / 180, nr = k === tips.length - 1 ? 10 : notch
      g.lineTo(Math.cos(rm) * nr, Math.sin(rm) * nr)
    })
    g.closePath(); g.fill()
    g.fillRect(-2, 6, 4, stem)
    g.strokeStyle = 'rgba(90,30,10,0.4)'; g.lineWidth = 2
    for (const [a, r] of tips) { const ra = a * Math.PI / 180; g.beginPath(); g.moveTo(0, 4); g.lineTo(Math.cos(ra) * r * 0.85, Math.sin(ra) * r * 0.85); g.stroke() }
  }
  // 5 五裂的枫叶（上面三个大裂片，下面两个小的）
  cell(5, () => { g.translate(0, 6); leaf([[-90, 56], [-36, 50], [16, 36], [164, 36], [216, 50]], 20, 44) })
  // 6 七裂的鸡爪槭：裂得很深，裂片细长
  cell(6, () => { g.translate(0, 8); leaf([[-90, 54], [-52, 52], [-14, 48], [24, 36], [156, 36], [194, 48], [232, 52]], 12, 40) })
  // 7 银杏叶：一把小扇子，扇边中间一道缺口
  cell(7, () => {
    g.translate(0, 42); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-46, -70); g.quadraticCurveTo(-20, -92, -3, -78); g.lineTo(0, -66); g.lineTo(3, -78); g.quadraticCurveTo(20, -92, 46, -70); g.lineTo(3, 0); g.fill()
    g.strokeStyle = 'rgba(140,100,10,0.3)'; g.lineWidth = 1; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(0, -4); g.lineTo(k * 10, -76); g.stroke() }
  })
  // 8 卵形的干叶：一边微微卷起，中脉和几道侧脉
  cell(8, () => {
    g.rotate(0.4); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-34, 24, -30, -30, 0, -52); g.bezierCurveTo(34, -26, 26, 26, 0, 50); g.fill()
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-34, 24, -30, -30, 0, -52); g.bezierCurveTo(-10, -20, -8, 20, 0, 50); g.fill()
    g.strokeStyle = 'rgba(90,50,10,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 50); g.lineTo(0, -46); g.stroke()
    for (let k = -3; k <= 2; k++) { g.beginPath(); g.moveTo(0, k * 12); g.lineTo(-18, k * 12 - 10); g.moveTo(0, k * 12); g.lineTo(18, k * 12 - 10); g.stroke() }
  })
  // 雪：白色，边上带一点冰蓝
  const arm = (len, branch) => {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len)
    for (const [at, bl] of branch) { g.moveTo(0, -len * at); g.lineTo(-bl, -len * at - bl * 0.9); g.moveTo(0, -len * at); g.lineTo(bl, -len * at - bl * 0.9) }
    g.stroke()
  }
  const crystal = (len, branch, width) => {
    g.strokeStyle = 'rgba(210,230,255,0.7)'; g.lineWidth = width + 3; g.lineCap = 'round'
    for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); arm(len, branch) }
    g.strokeStyle = '#ffffff'; g.lineWidth = width
    for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); arm(len, branch) }
  }
  // 9 枝状冰晶（枝多）
  cell(9, () => crystal(50, [[0.35, 12], [0.6, 14], [0.82, 8]], 4))
  // 10 枝状冰晶（枝少、臂粗）
  cell(10, () => crystal(46, [[0.5, 16]], 6))
  // 11 六角薄片：一块六边形，里面一圈细纹
  cell(11, () => {
    g.fillStyle = 'rgba(235,245,255,0.85)'; g.strokeStyle = '#ffffff'; g.lineWidth = 3
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(Math.cos(a) * 40, Math.sin(a) * 40) } g.closePath(); g.fill(); g.stroke()
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.moveTo(0, 0); g.lineTo(Math.cos(a) * 26, Math.sin(a) * 26) } g.stroke()
  })
  // 12 星形冰晶：六个尖尖的瓣
  cell(12, () => { g.fillStyle = '#ffffff'; g.beginPath(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, r = k % 2 ? 14 : 46; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill() })
  // 13 圆圆的碎雪粒：中间实、边上软
  cell(13, () => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 40); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(240,248,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 40, 0, 6.28); g.fill() })
  // 14 一小撮几粒粘在一起的雪
  cell(14, () => { for (const [x, y, r] of [[-12, 4, 22], [12, -6, 20], [2, 14, 16], [-4, -16, 14]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(240,248,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill() } })
  // 15 金色的桂花：四片小瓣
  cell(15, () => { g.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -16, 12, 16, 0, 0, 6.28); g.fill() } })
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  // 不用多级缩小图：点只有几个像素大，缩小图会把格子边上的透明混进来，雪粒就淡得看不见
  t.generateMipmaps = false; t.minFilter = T.LinearFilter
  return t
}

// ---------- 每个季节飘什么 ----------
// [图集格子们, 数量, 大小（单位）, 下落速度, 自转快慢, 翻转快慢, 透明度, 颜色们, 随风的程度]
const KINDS = {
  spring: [
    [[0, 1, 2], 5200, [0.1, 0.24], [0.25, 0.55], [0.4, 2.2], [0.6, 2.4], [0.7, 1], [0xffffff, 0xfff4f6, 0xffeaf0], 1.0],
    [[3], 900, [0.14, 0.24], [0.3, 0.5], [0.2, 1.0], [0.3, 1.2], [0.8, 1], [0xffffff], 0.8],
    [[4], 1400, [0.16, 0.34], [0.05, 0.16], [0.1, 0.5], [0.1, 0.4], [0.35, 0.8], [0xffffff], 1.6],
  ],
  summer: [],
  autumn: [
    [[5], 2600, [0.22, 0.42], [0.45, 0.95], [0.6, 2.6], [0.8, 3.0], [0.85, 1], [0xd8402a, 0xe8582a, 0xc83030, 0xf07a2a, 0xb82820], 0.9],
    [[6], 1600, [0.18, 0.34], [0.5, 1.0], [0.8, 3.0], [1.0, 3.4], [0.85, 1], [0xe8382a, 0xf0a030, 0xd84a6a], 0.9],
    [[7], 2400, [0.16, 0.3], [0.4, 0.85], [0.8, 3.2], [1.2, 3.8], [0.85, 1], [0xf6cc2c, 0xf2b820, 0xfbe060], 1.0],
    [[8], 1200, [0.16, 0.3], [0.6, 1.1], [0.5, 2.0], [0.6, 2.2], [0.8, 1], [0xb87a3a, 0xc89a4a, 0x9a6a3a], 0.9],
    [[15], 2400, [0.035, 0.06], [0.06, 0.18], [0.5, 1.5], [0.2, 0.8], [0.7, 1], [0xf6a030, 0xf2c040], 1.2],
  ],
  winter: [
    [[13], 9000, [0.05, 0.11], [0.35, 0.9], [0, 0.4], [0, 0.2], [0.7, 1], [0xffffff, 0xf2f8ff], 1.0],
    [[14], 2200, [0.09, 0.16], [0.4, 0.8], [0.1, 0.8], [0.1, 0.6], [0.5, 0.95], [0xffffff], 1.0],
    [[9, 10, 11, 12], 1800, [0.14, 0.3], [0.25, 0.55], [0.3, 1.6], [0.3, 1.4], [0.6, 1], [0xffffff, 0xeef6ff, 0xe4f0ff], 1.1],
  ],
}
const R = LAYOUT.island + 4, LOW = -3, HIGH = 26

const VERT = /* glsl */`
  attribute vec4 seed;     // x, z, 起始高度, 相位
  attribute vec4 motion;   // 下落速度, 自转快慢, 翻转快慢, 随风程度
  attribute vec3 look;     // 大小, 透明度, 图集格子
  attribute vec3 tint;
  uniform float time, ppu, minPx, R, low, high, pr;
  uniform vec2 wind;       // 风吹走的总路程（随时间累积，在 JS 里算）
  uniform float gustSway;
  varying vec3 vTint;
  varying float vAlpha, vAngle, vFlip, vCell;
  void main(){
    float t = time;
    float span = high - low;
    float y = low + mod(seed.z - t * motion.x, span);
    // 顺着风漂，再加左右摆：摆的方向和风垂直，快慢每片不同
    vec2 side = normalize(vec2(-wind.y, wind.x) + 1e-4);
    float sway = sin(t * (0.6 + motion.y * 0.3) + seed.w) * (0.4 + gustSway) + 0.3 * sin(t * 1.7 + seed.w * 3.0);
    vec2 p = seed.xy + wind * motion.w + side * sway;
    // 在岛上空的方框里绕回来
    p = mod(p + R, 2.0 * R) - R;
    vec4 mv = modelViewMatrix * vec4(p.x, y, p.y, 1.0);
    gl_Position = projectionMatrix * mv;
    float outside = step(R - 3.0, length(p));
    gl_PointSize = outside > 0.5 ? 0.0 : pr * max(look.x * ppu, minPx * (0.6 + look.x * 4.0));
    // 第三人称的透视镜头：近大远小（ppu 按离镜头 10 的地方算）；贴着镜头的不画，免得糊住画面
    if (projectionMatrix[3][3] < 0.5) gl_PointSize = gl_Position.w < 0.9 || outside > 0.5 ? 0.0 : pr * max(look.x * ppu * 10.0 / gl_Position.w, minPx * 0.6);
    vTint = tint;
    vAlpha = look.y;
    vAngle = seed.w + t * motion.y;
    vFlip = cos(seed.w * 2.0 + t * motion.z);
    vCell = look.z;
  }`
const FRAG = /* glsl */`
  uniform sampler2D map;
  uniform float fade, dim;
  varying vec3 vTint;
  varying float vAlpha, vAngle, vFlip, vCell;
  void main(){
    vec2 uv = gl_PointCoord - 0.5;
    float c = cos(vAngle), s = sin(vAngle);
    uv = mat2(c, -s, s, c) * uv;
    // 翻转：横向压扁，翻到背面颜色暗一点
    float f = max(0.18, abs(vFlip));
    uv.x /= f;
    if (abs(uv.x) > 0.5 || abs(uv.y) > 0.5) discard;
    vec2 cell = vec2(mod(vCell, 4.0), floor(vCell / 4.0));
    // 画布贴图上下是翻过来的（第 0 行在贴图的最上面）；点的坐标 y 往下是正
    vec2 tuv = vec2((cell.x + uv.x + 0.5) / 4.0, 1.0 - (cell.y + uv.y + 0.5) / 4.0);
    vec4 tex = texture2D(map, tuv);
    float a = tex.a * vAlpha * fade;
    if (a < 0.2) discard;
    vec3 col = tex.rgb * vTint * (vFlip < 0.0 ? 0.82 : 1.0) * dim;
    gl_FragColor = vec4(col, a);
  }`

export function makeDrift(scene) {
  const draw = rng('drift')
  const map = atlas()
  const sets = {}
  const uniforms = {
    time: { value: 0 }, ppu: { value: 30 }, pr: { value: 1 }, minPx: { value: 2 }, R: { value: R }, low: { value: LOW }, high: { value: HIGH },
    wind: { value: new T.Vector2() }, gustSway: { value: 0 }, map: { value: map }, fade: { value: 0 }, dim: { value: 1 },
  }
  const mat = new T.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true })
  // 要写深度：镜头的景深按深度来虚化，不写深度的小点会被当成远处的天空糊掉，雪就看不见了
  const pick = (a) => a[0] + (a[1] - a[0]) * draw()
  for (const [season, list] of Object.entries(KINDS)) {
    const seed = [], motion = [], look = [], tint = []
    for (const [cells, n, size, fall, spin, flip, alpha, colors, windK] of list) {
      for (let i = 0; i < n; i++) {
        // 全岛均匀：在圆里按面积均匀撒
        const a = draw() * Math.PI * 2, r = Math.sqrt(draw()) * R
        seed.push(Math.cos(a) * r, Math.sin(a) * r, draw() * (HIGH - LOW), draw() * 6.28)
        // 大小偏向小的那一头：雪大多是细碎的
        const k = Math.pow(draw(), season === 'winter' ? 2.2 : 1.3)
        const sz = size[0] + (size[1] - size[0]) * k
        // 大的落得慢一点（被风托着），小的快一点
        motion.push(pick(fall) * (1.15 - 0.4 * k), pick(spin) * (draw() < 0.5 ? -1 : 1), pick(flip), windK * (0.7 + 0.6 * draw()))
        look.push(sz, pick(alpha), cells[Math.floor(draw() * cells.length)])
        const c = new T.Color(colors[Math.floor(draw() * colors.length)])
        tint.push(c.r, c.g, c.b)
      }
    }
    if (!seed.length) continue
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(seed.length / 4 * 3), 3))
    g.setAttribute('seed', new T.Float32BufferAttribute(seed, 4))
    g.setAttribute('motion', new T.Float32BufferAttribute(motion, 4))
    g.setAttribute('look', new T.Float32BufferAttribute(look, 3))
    g.setAttribute('tint', new T.Float32BufferAttribute(tint, 3))
    const pts = new T.Points(g, mat)
    pts.frustumCulled = false
    pts.renderOrder = 4
    pts.visible = false
    scene.add(pts)
    sets[season] = pts
  }

  // 风：方向慢慢转，力气一阵一阵；冬天风大一些，雪会斜着飞
  let time = 0, windAngle = 0.8, current = null, fade = 0
  const travel = new T.Vector2()
  function update(dt, night, season, pixelsPerUnit, pixelRatio = 1) {
    time += dt
    if (season !== current) { if (current && sets[current]) sets[current].visible = false; current = season; fade = 0 }
    fade = Math.min(1, fade + dt * 0.5)
    const pts = sets[season]
    if (!pts) return
    pts.visible = true
    windAngle += dt * 0.03 * Math.sin(time * 0.05)
    const gust = Math.pow(Math.max(0, Math.sin(time * 0.21)), 5)
    const strength = (season === 'winter' ? 0.5 : 0.35) + (season === 'winter' ? 1.6 : 0.9) * gust
    travel.x += Math.cos(windAngle) * strength * dt
    travel.y += Math.sin(windAngle) * strength * dt
    uniforms.time.value = time
    uniforms.wind.value.copy(travel)
    uniforms.gustSway.value = gust * 0.8
    uniforms.ppu.value = pixelsPerUnit
    uniforms.pr.value = pixelRatio      // 点的大小按实际像素算，2 倍屏要乘 2
    uniforms.minPx.value = season === 'winter' ? 2 : 2.6
    uniforms.fade.value = fade
    uniforms.dim.value = 1 - 0.55 * night
  }
  return { update }
}
