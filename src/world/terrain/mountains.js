// 群山（第四轮，2026-12-18；第五轮改：不要喀斯特石峰，每座山一个样子）：
//   花果山：全岛最高峰，山顶是一堆叠起来的大山石，长着松树和桃树。
//     朝中心的那面是一整块崖壁，正中一道宽宽的水帘（占崖面一半）悄悄垂进深潭，水帘后面是水帘洞，
//     潭边一片桃林，鸟在绿荫里穿梭，光点沿着水汽轻轻闪；山腰一块小草坪是群猴玩耍的地方，Punch 腾云驾雾来这里找它们玩。
//   外圈十四座山（第五轮）：形状和山上的东西都不一样，见 layout.js 的 MOUNTAIN_THEMES；
//     山和山之间种满花草，几条索道把山顶连起来，小吊厢一直在走；云梯岭、松鼠坡、长尾峰各有一条长滑梯。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng, smooth, glowTexture } from '../../kit/tools.js'
import { Kit, G } from '../architecture/houses.js'
import { PEAK, GARDEN } from '../../config/palette.js'
import { MOUNTAINS, MOUNTAIN_THEMES, HUAGUO, LAKES, pathDist, placeDist, riverDist, lakeDist } from '../../config/layout.js'
import { makeBlooms, scatterClumps } from '../vegetation/blooms.js'
import { islandY, shapeH, ROCKS } from './island.js'
import { SPECIES } from '../../characters/monkeys.js'

// 外圈的山名和住的猴子（花果山另算）
// 每座山上种什么树、种多少，山脚开什么颜色的花
const FOREST = {
  ginkgo: [26, ['ginkgo', 'ginkgo', 'ginkgo', 'ginkgo', 'pine', 'maple']],
  mesa: [16, ['cypress', 'fig', 'pomegranate', 'pine']],
  meadow: [6, ['magnolia', 'sakura', 'peach']],
  pines: [36, ['pine', 'pine', 'cedar', 'cedar', 'pine']],
  danxia: [12, ['cypress', 'pine', 'cypress']],
  tea: [6, ['osmanthus', 'bamboo']],
  snow: [26, ['pine', 'cedar', 'cedar']],
  twin: [22, ['pine', 'maple', 'pine', 'sakura']],
  sakura: [32, ['sakura', 'sakura', 'sakura', 'peach', 'peach']],
  magnolia: [24, ['magnolia', 'magnolia', 'magnolia', 'pine', 'sakura']],
  rice: [8, ['willow', 'bamboo', 'osmanthus']],
  orchard: [30, ['osmanthus', 'osmanthus', 'pomegranate', 'fig', 'greenplum', 'peach']],
  maple: [32, ['maple', 'maple', 'maple', 'maple', 'pine']],
  bamboo: [36, ['bamboo', 'bamboo', 'bamboo', 'bamboo', 'pine']],
}
const FLOWERS = {
  meadow: [0xf6d84a, 0xf28aa8, 0xffffff, 0xb08ae0, 0xf6a04a, 0x8ac0f0],
  magnolia: [0xb898e8, 0x9a7ad8, 0xe0c8f6, 0xffffff],
  sakura: [0xf8c0d0, 0xffffff, 0xf6a0b8],
  default: [0xf6d84a, 0xf28aa8, 0xffffff, 0xb08ae0, 0xf6a04a],
}
const HILL_SPECIES = ['macaque', 'squirrel', 'capuchin', 'langur', 'macaque', 'golden', 'squirrel', 'proboscis']

/** 一块大山石（第五轮，替掉原来的石峰柱子）：歪歪的圆石头，表面起伏，一层层石纹，朝上的面长青苔。 */
function boulderGeometry(draw, moss = 0.85) {
  const g = new T.IcosahedronGeometry(1, 3)
  const p = g.attributes.position
  const o = [draw() * 10, draw() * 10, draw() * 10]
  for (let k = 0; k < p.count; k++) {
    const v = new T.Vector3(p.getX(k), p.getY(k), p.getZ(k))
    const n = 1 + 0.16 * Math.sin(v.x * 3.1 + o[0]) * Math.sin(v.y * 2.7 + o[1]) + 0.1 * Math.sin(v.z * 5.3 + v.x * 2 + o[2])
    v.multiplyScalar(n)
    if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.3     // 底下压平一点，好坐在地上
    p.setXYZ(k, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  const nrm = g.attributes.normal, col = []
  const rock = new T.Color(PEAK.rock), warm = new T.Color(PEAK.rockWarm), dark = new T.Color(PEAK.rockDark)
  const mossC = new T.Color(PEAK.moss), mossL = new T.Color(PEAK.mossLight)
  for (let k = 0; k < p.count; k++) {
    const y = p.getY(k), up = nrm.getY(k)
    const band = 0.5 + 0.5 * Math.sin(y * 6 + o[0])
    const c = rock.clone().lerp(warm, band * 0.55).lerp(dark, smooth(0, -0.4, y) * 0.45)
    c.lerp(k % 3 ? mossC : mossL, smooth(0.5, 0.85, up) * moss)
    col.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  return g
}
const BOULDERS = []
function boulder(draw) {
  if (BOULDERS.length < 6) BOULDERS.push(boulderGeometry(draw))
  return BOULDERS[Math.floor(draw() * BOULDERS.length)]
}

/** 水帘洞的崖壁：一块微微凹进去的大石壁，石纹一层层，青苔和小草挂在石缝里。 */
function cliffGeometry(w, h, draw) {
  const nx = 40, ny = 24, pos = [], col = [], idx = []
  const rock = new T.Color(PEAK.rockWarm), dark = new T.Color(PEAK.rockDark), moss = new T.Color(PEAK.moss), mossL = new T.Color(PEAK.mossLight)
  const o = draw() * 10
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx - 0.5, v = j / ny
    // 凹进去的弧面，上沿往后收，石面一层层凸凹
    const depth = -1.6 * (1 - (2 * u) ** 2) - v * v * 2.5 + 0.35 * Math.sin(v * 22 + o) * (0.6 + 0.4 * Math.sin(u * 9)) + 0.25 * Math.sin(u * 31 + v * 7)
    const edge = smooth(0.38, 0.5, Math.abs(u))
    pos.push(u * w, v * h * (1 - 0.35 * edge) , depth - edge * 2.5)
    const layer = 0.5 + 0.5 * Math.sin(v * 22 + o)
    const c = rock.clone().lerp(dark, 0.35 * layer + 0.25 * (1 - v))
    c.lerp(j % 3 ? moss : mossL, smooth(0.7, 0.95, v) * 0.9 + 0.3 * smooth(0.6, 0.9, Math.sin(u * 17 + v * 11 + o)))
    col.push(c.r, c.g, c.b)
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
    idx.push(a, b, c, b, d, c)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** 瀑布和水帘：一条条往下流的白水。wide 时是一整片细细的水帘，透过去能看见后面的洞。 */
function fallMaterial(wide = false) {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time; varying vec2 vUv;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      void main(){
        // 第七轮：近看不再是一根根硬条。粗细两层水线，边上柔着过渡，越往下越散
        float cols = ${wide ? '54.0' : '9.0'}, flow = 0.0;
        for (int k = 0; k < 2; k++) {
          float u = vUv.x * cols * (k == 0 ? 1.0 : 2.7) + 0.25 * sin(vUv.y * 9.0 + float(k) * 2.0), c = floor(u), f = fract(u);
          for (int e = 0; e < 2; e++) {
            float r = h(c + float(e) + float(k) * 91.0), w = e == 0 ? 1.0 - smoothstep(0.0, 1.0, f) : smoothstep(0.0, 1.0, f);
            float p = fract(vUv.y * (1.2 + r) + time * (0.7 + 0.5 * r) + r * 5.0);
            flow += w * smoothstep(0.0, 0.55, p) * smoothstep(1.0, 0.6, p) * (0.35 + 0.65 * r) * (k == 0 ? 0.62 : 0.5);
          }
        }
        float edge = smoothstep(0.0, ${wide ? '0.06' : '0.2'}, vUv.x) * smoothstep(1.0, ${wide ? '0.94' : '0.8'}, vUv.x);
        float a = edge * (${wide ? '0.3' : '0.45'} + 0.4 * smoothstep(0.12, 0.75, flow)) * smoothstep(0.0, 0.08, vUv.y);
        vec3 col = mix(vec3(0.78, 0.92, 0.98), vec3(1.0), smoothstep(0.2, 0.75, flow));
        // 底下水汽里一点七彩
        float low = smoothstep(0.25, 0.0, vUv.y);
        col = mix(col, 0.75 + 0.25 * cos(6.28 * (vUv.x * 2.0 + vec3(0.0, 0.33, 0.67))), low * 0.35);
        gl_FragColor = vec4(col, a * 0.9);
      }`,
    transparent: true, depthWrite: false, side: T.DoubleSide,
  })
}

export function makeMountains(grain) {
  const group = new T.Group()
  const draw = rng('mountains')
  const K = new Kit(), Glow = new Kit()
  const treeSpots = [], monkeySpots = [], labels = []
  const falls = []
  // 能爬上去的大石头 [x, y, z, 横, 高, 纵]，和悬在空中的桥板、站台（第七轮：Punch 自己走的时候用）
  const bumps = [], decks = []
  const rock = (...a) => { bumps.push([a[2], a[3], a[4], a[5], a[6], a[7]]); K.put(...a) }
  const fallMat = fallMaterial(), curtainMat = fallMaterial(true)
  const pondMat = new T.MeshPhongMaterial({ color: GARDEN.water, shininess: 80, specular: 0x9fc8d8 })

  const wet = (x, z, pad) => riverDist(x, z) < 2 + pad || lakeDist(x, z).d < 1 + pad
  const free = (x, z, pad = 1) => pathDist(x, z) > 1.2 * pad && placeDist(x, z).d > 1 * pad && !wet(x, z, pad)
  const peaks = []    // 已经放了的石峰：[x, z, r]，树和猴子躲开它们
  const clear = (x, z, pad) => peaks.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > pr + pad)

  // ---------------- 花果山 ----------------
  const H = HUAGUO, dir = H.dir, side = { x: dir.z, z: -dir.x }
  const cliffW = 22, cliffH = 15
  const pool = LAKES.find(l => l.pool)
  const cliffBase = pool.level - 0.3
  {
    // 山顶：一堆叠起来的大山石，石缝里长松树和桃树（第五轮，替掉原来的石峰）
    const top = islandY(H.x, H.z) - 0.8
    const crag = [[0, 0, 3.4, 3.0], [2.4, 1.2, 2.3, 2.0], [-2.1, 1.6, 2.6, 1.8], [0.8, -2.4, 2.2, 1.6], [-1.4, -1.8, 1.8, 1.4], [0.4, 0.6, 1.9, 4.4]]
    for (const [u, v, r, lift] of crag) {
      const x = H.x + u, z = H.z + v
      rock(boulder(draw), 0xffffff, x, top + lift, z, r, r * 0.8, r * 0.9, draw() * 6)
      peaks.push([x, z, r])
    }
    H.peakY = top + 4.4 + 1.9 * 0.8
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * 6.28 + draw() * 0.5, d = 2.6 + draw() * 1.2
      treeSpots.push({ kind: k % 3 ? 'pine' : 'peach', x: H.x + Math.cos(a) * d, y: top + 2.2 + draw() * 0.8, z: H.z + Math.sin(a) * d, s: 0.6 + draw() * 0.3, turn: draw() * 6 })
    }
    monkeySpots.push({ species: 'macaque', x: H.x + 0.3, y: H.peakY - 0.15, z: H.z + 0.2, turn: Math.atan2(dir.x, dir.z) })
    // 山坡上散着几堆山石，石头上坐着猴子
    for (let s2 = 0; s2 < 9; s2++) {
      const a = s2 / 9 * Math.PI * 2 + draw() * 0.4, d = H.r * (0.35 + 0.5 * draw())
      const x = H.x + Math.cos(a) * d, z = H.z + Math.sin(a) * d
      const toward = (x - H.x) * dir.x + (z - H.z) * dir.z
      if (toward > H.r * 0.45) continue
      const r = 0.9 + draw() * 1.0, y = islandY(x, z) - 0.2
      rock(boulder(draw), 0xffffff, x, y + r * 0.3, z, r * 1.3, r, r * 1.1, draw() * 6)
      rock(boulder(draw), 0xffffff, x + r * 0.9, y, z + r * 0.4, r * 0.7, r * 0.55, r * 0.7, draw() * 6)
      peaks.push([x, z, r * 1.3])
      treeSpots.push({ kind: draw() < 0.5 ? 'pine' : 'peach', x: x - r * 0.6, y: islandY(x - r * 0.6, z), z: z - r * 0.5, s: 0.7, turn: draw() * 6 })
      monkeySpots.push({ species: 'macaque', x, y: y + r * 1.05, z, turn: Math.atan2(dir.x, dir.z) })
    }
    // 水帘洞的崖壁
    const cg = cliffGeometry(cliffW, cliffH, draw)
    const cliff = new T.Mesh(cg, grain.apply(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'walls'))
    cliff.position.set(H.cliff.x, cliffBase, H.cliff.z)
    cliff.rotation.y = Math.atan2(dir.x, dir.z)
    cliff.castShadow = cliff.receiveShadow = true
    group.add(cliff)
    // 水帘后面的洞口：深色的拱，夜里洞里透出暖光
    const cave = new T.Mesh(new T.CircleGeometry(1, 32, 0, Math.PI), new T.MeshLambertMaterial({ color: 0x2a2018, emissive: new T.Color(GARDEN.glow), emissiveIntensity: 0.05 }))
    cave.scale.set(cliffW * 0.24, cliffH * 0.55, 1)
    cave.position.set(H.cliff.x - dir.x * 1.2, cliffBase + 0.2, H.cliff.z - dir.z * 1.2)
    cave.rotation.y = Math.atan2(dir.x, dir.z)
    group.add(cave)
    H.caveMat = cave.material
    // 水帘：占崖面一半宽，从崖顶悄悄垂进深潭
    const cw = cliffW * 0.5, ch = cliffH * 0.86
    const curtain = new T.Mesh(new T.PlaneGeometry(cw, ch, 1, 1), curtainMat)
    curtain.position.set(H.cliff.x + dir.x * 0.1, cliffBase + ch / 2, H.cliff.z + dir.z * 0.1)
    curtain.rotation.y = Math.atan2(dir.x, dir.z)
    curtain.renderOrder = 3
    group.add(curtain)
    // 崖顶伸出来的一道石檐，水从这里落下
    for (let k = 0; k < 14; k++) {
      const u = (k / 13 - 0.5) * cw * 1.05
      K.put(G.ball, PEAK.rock, H.cliff.x + side.x * u - dir.x * 0.6, cliffBase + ch + 0.1, H.cliff.z + side.z * u - dir.z * 0.6, 0.9, 0.35, 0.8)
      K.put(G.ball, PEAK.mossLight, H.cliff.x + side.x * u - dir.x * 0.6, cliffBase + ch + 0.4, H.cliff.z + side.z * u - dir.z * 0.6, 0.6, 0.2, 0.6)
    }
    // 潭边的石头和崖上挂下来的藤蔓
    for (let k = 0; k < 26; k++) {
      const u = (draw() - 0.5) * pool.rx * 2.3, v = 0.8 + draw() * 4
      const x = H.cliff.x + side.x * u + dir.x * v, z = H.cliff.z + side.z * u + dir.z * v
      if (lakeDist(x, z).d < -0.3) continue
      const s = 0.3 + draw() * 0.5
      K.put(G.ball, PEAK.rock, x, islandY(x, z) + s * 0.2, z, s * 1.4, s, s * 1.2, draw() * 6); ROCKS.push([x, islandY(x, z) + s * 0.2, z, s * 1.3, s, s * 1.3])
    }
    for (let k = 0; k < 22; k++) {
      const u = (draw() - 0.5) * cliffW * 0.9
      if (Math.abs(u) < cw * 0.5) continue
      const len = 2 + draw() * 6, x = H.cliff.x + side.x * u + dir.x * 0.4, z = H.cliff.z + side.z * u + dir.z * 0.4
      // 垂下来的藤：一根细藤，两边长着一片片心形的叶子（第九轮，原来是一串绿球）
      for (let j = 0; j < len / 0.3; j++) {
        const y0 = cliffBase + cliffH * 0.9 - j * 0.3, sway = k => x + Math.sin(k * 0.6) * 0.08, taper = 1 - 0.5 * j / (len / 0.3)
        K.beam(0x5a6a34, [sway(j), y0 + 0.15, z], [sway(j + 1), y0 - 0.15, z], 0.022)
        for (let q = 0; q < 4; q++) { const a = j * 1.9 + q * 1.57; K.put(G.ball, (j + q) % 3 ? GARDEN.ivy : GARDEN.ivyLight, sway(j) + Math.sin(a) * 0.14, y0 - q * 0.07, z + Math.cos(a) * 0.14, 0.12 * taper, 0.17 * taper, 0.022, a, 0.6) }
      }
    }
    // 崖上石缝里坐着几只猴子，隔着水帘往外看
    for (let k = 0; k < 10; k++) {
      const u = (draw() - 0.5) * cliffW * 0.85, v = 2 + draw() * (cliffH - 4)
      if (Math.abs(u) < cw * 0.55) continue
      const x = H.cliff.x + side.x * u + dir.x * 0.6, z = H.cliff.z + side.z * u + dir.z * 0.6
      K.put(G.box, PEAK.rockWarm, x, cliffBase + v - 0.08, z, 0.8, 0.16, 0.6, Math.atan2(dir.x, dir.z))
      monkeySpots.push({ species: 'macaque', x, y: cliffBase + v, z, turn: Math.atan2(dir.x, dir.z) })
    }
    // 桃林：潭边和山脚一大片
    for (let k = 0, tries = 0; k < 120 && tries < 1200; tries++) {
      const a = draw() * Math.PI * 2, d = H.r * (0.9 + draw() * 1.5)
      const x = H.x + Math.cos(a) * d, z = H.z + Math.sin(a) * d
      const front = (x - H.cliff.x) * dir.x + (z - H.cliff.z) * dir.z
      if (!free(x, z, 1.2) || !clear(x, z, 0.8) || Math.hypot(x, z) > 114) continue
      if (front > -2 && Math.abs((x - H.cliff.x) * side.x + (z - H.cliff.z) * side.z) < cliffW * 0.55 && front < 8) continue   // 潭前留出来
      if (Math.hypot(x - H.play.x, z - H.play.z) < 6) continue
      treeSpots.push({ kind: draw() < 0.82 ? 'peach' : 'pine', x, y: islandY(x, z), z, s: 0.8 + draw() * 0.5, turn: draw() * 6.28 })
      k++
    }
    // 群猴玩耍的草坪：一圈猴子围着，中间空出来给 Punch；有的在蹦
    const ring = [['macaque', 1], ['golden', 1], ['macaque', 1], ['squirrel', 0], ['capuchin', 1], ['macaque', 0], ['golden', 1], ['langur', 0], ['macaque', 1], ['squirrel', 1], ['macaque', 0], ['gibbon', 1]]
    ring.forEach(([sp, play], k) => {
      const a = k / ring.length * Math.PI * 2, d = 2.3 + (k % 2) * 0.6
      const x = H.play.x + Math.cos(a) * d, z = H.play.z + Math.sin(a) * d
      monkeySpots.push({ species: sp, x, y: islandY(x, z), z, turn: Math.atan2(H.play.x - x, H.play.z - z), play: !!play })
    })
    // 草坪边几个桃子堆、一根秋千藤
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + 0.4, x = H.play.x + Math.cos(a) * 4.2, z = H.play.z + Math.sin(a) * 4.2, y = islandY(x, z)
      for (let j = 0; j < 6; j++) K.put(G.ball, j % 2 ? 0xf6a0a0 : 0xf2c0a0, x + (j % 3 - 1) * 0.12, y + 0.07 + Math.floor(j / 3) * 0.1, z, 0.08)
    }
    labels.push({ text: '花果山', sub: '水帘洞 · 群猴在这里玩', at: new T.Vector3(H.x, H.peakY + 2, H.z), size: 0.8 })
    labels.push({ text: '水帘洞', sub: null, at: new T.Vector3(H.cliff.x + dir.x * 2, cliffBase + cliffH + 1.2, H.cliff.z + dir.z * 2), size: 0.5, near: 0.5 })
  }

  // ---------------- 外圈的十四座山（第五轮：各有各的样子）和平原上的小山包 ----------------
  const flowerSpots = []
  const summits = []        // 索道和滑梯用：每座外圈山的山顶
  const slides = []
  const cloudRings = []
  MOUNTAINS.forEach((m, i) => {
    const th = MOUNTAIN_THEMES.find(t => t.id === m.theme)
    const outer = !!th
    const species = outer ? th.species : HILL_SPECIES[i % HILL_SPECIES.length]
    const hr = (x, z) => outer ? shapeH(m, x, z) / m.h : 0
    const steep = (x, z) => (m.shape === 'mesa') && hr(x, z) > 0.22 && hr(x, z) < 0.86
    // 山顶
    let tops = [{ x: m.x, z: m.z }]
    if (m.shape === 'twin') {
      const ox = Math.cos(m.twist) * m.r * 0.55, oz = Math.sin(m.twist) * m.r * 0.55
      tops = [{ x: m.x + ox, z: m.z + oz }, { x: m.x - ox, z: m.z - oz }]
    }
    if (m.shape === 'ridge') {
      const ux = Math.cos(m.twist), uz = Math.sin(m.twist)
      tops = [{ x: m.x, z: m.z }, { x: m.x + ux * m.r * 0.9, z: m.z + uz * m.r * 0.9 }]
    }
    for (const t of tops) t.y = islandY(t.x, t.z)
    if (outer) summits.push({ m, ...tops[0], theme: m.theme })

    // 树
    const [nTrees, kinds] = outer ? FOREST[m.theme] : [5, ['peach', 'pine', 'maple', 'sakura', 'ginkgo', 'osmanthus']]
    for (let k = 0, tries = 0; k < nTrees && tries < nTrees * 8; tries++) {
      const a = draw() * 6.28, d = Math.sqrt(draw()) * m.r * (m.theme === 'orchard' ? 1.3 : 1.6)
      const x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d
      if (!free(x, z) || !clear(x, z, 0.8) || Math.hypot(x, z) > 112 || steep(x, z)) continue
      if (m.theme === 'snow' && hr(x, z) > 0.4) continue
      if ((m.theme === 'tea' || m.theme === 'rice') && hr(x, z) > 0.08) continue
      if (tops.some(t => Math.hypot(x - t.x, z - t.z) < 1.4)) continue
      let kind = kinds[Math.floor(draw() * kinds.length)]
      if (m.theme === 'pines' && hr(x, z) < 0.25 && draw() < 0.4) kind = 'maple'
      treeSpots.push({ kind, x, y: islandY(x, z), z, s: (kind === 'bamboo' ? 0.85 : 0.75) + draw() * 0.45, turn: draw() * 6.28 })
      k++
    }
    // 猴子
    const monkeys = outer ? 30 : 10
    for (let k = 0, tries = 0; k < monkeys && tries < 200; tries++) {
      const a = draw() * 6.28, d = Math.sqrt(draw()) * m.r * 1.3
      const x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d
      if (!free(x, z, 0.8) || !clear(x, z, 0.35) || Math.hypot(x, z) > 113 || steep(x, z)) continue
      monkeySpots.push({ species, x, y: islandY(x, z), z, turn: draw() * 6.28 })
      if (draw() < 0.5 && k < monkeys - 1) {
        const b = draw() * 6.28, x2 = x + Math.cos(b) * 0.45, z2 = z + Math.sin(b) * 0.45
        monkeySpots.push({ species, x: x2, y: islandY(x2, z2), z: z2, turn: Math.atan2(x - x2, z - z2) })
        k++
      }
      k++
    }
    // 山顶坐两只看风景的
    for (const t of tops) for (let k = 0; k < 2; k++) monkeySpots.push({ species, x: t.x + (k - 0.5) * 0.5, y: t.y, z: t.z + 0.2, turn: Math.atan2(-t.x, -t.z) + (draw() - 0.5) })
    if (!outer) return

    // 各座山自己的东西
    const T0 = tops[0]
    switch (m.theme) {
      case 'mesa': case 'danxia': {
        // 崖边一圈大石头，彩面岩的是红石头一片片叠着
        for (let k = 0; k < 14; k++) {
          const a = k / 14 * 6.28 + draw() * 0.3, d = m.r * (m.theme === 'danxia' ? 0.55 + 0.15 * draw() : 0.86)
          const x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d
          if (!free(x, z, 1)) continue
          const r = 0.5 + draw() * 0.6
          if (m.theme === 'danxia') { K.put(G.box, [0xc8644a, 0xd8805a, 0xb85a40][k % 3], x, islandY(x, z) + 0.1, z, r * 1.8, 0.26, r * 1.2, a); if (k % 3 === 0) K.put(G.box, 0xe6a07a, x, islandY(x, z) + 0.33, z, r * 1.1, 0.22, r * 0.8, a + 0.4) }
          else rock(boulder(draw), 0xffffff, x, islandY(x, z) + r * 0.2, z, r * 1.2, r * 0.8, r, draw() * 6)
        }
        if (m.theme === 'mesa') falls.push({ m, a: Math.atan2(-m.z, -m.x) })
        break
      }
      case 'snow': {
        // 雪顶上几块露出来的黑石头，戴着雪帽
        for (let k = 0; k < 7; k++) {
          const a = draw() * 6.28, d = m.r * (0.15 + draw() * 0.35)
          const x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d, r = 0.5 + draw() * 0.5
          rock(boulder(draw), 0xffffff, x, islandY(x, z), z, r, r * 0.7, r, draw() * 6)
          K.put(G.ball, 0xf4f6fb, x, islandY(x, z) + r * 0.55, z, r * 0.8, r * 0.3, r * 0.8)
        }
        break
      }
      case 'twin': {
        // 两个山头之间一座吊桥：木板一块块，两边麻绳扶手
        const [A, B] = tops
        const n = Math.ceil(Math.hypot(B.x - A.x, B.z - A.z) / 0.32)
        const sag = 1.4, ang = Math.atan2(B.x - A.x, B.z - A.z)
        const pt = t => [A.x + (B.x - A.x) * t, A.y + 0.9 + (B.y - A.y) * t - 4 * sag * t * (1 - t), A.z + (B.z - A.z) * t]
        decks.push({ ax: A.x, az: A.z, bx: B.x, bz: B.z, half: 0.5, y: t => pt(t)[1] + 0.04 })
        for (let k = 0; k <= n; k++) {
          const [x, y, z] = pt(k / n)
          K.put(G.box, k % 2 ? 0xb8864e : 0xa8764a, x, y, z, 0.9, 0.06, 0.24, ang)
        }
        for (const sd of [-1, 1]) {
          const ox = Math.cos(ang) * 0.45 * sd, oz = -Math.sin(ang) * 0.45 * sd
          for (let k = 0; k < n; k++) {
            const [x0, y0, z0] = pt(k / n), [x1, y1, z1] = pt((k + 1) / n)
            K.beam(GARDEN.rope ?? 0xcbb38a, [x0 + ox, y0 + 0.55, z0 + oz], [x1 + ox, y1 + 0.55, z1 + oz], 0.025)
            if (k % 3 === 0) K.beam(GARDEN.rope ?? 0xcbb38a, [x0 + ox, y0, z0 + oz], [x0 + ox, y0 + 0.55, z0 + oz], 0.015)
          }
          for (const E of [A, B]) K.put(G.cyl8, 0x7a5434, E.x + ox, E.y + 0.8, E.z + oz, 0.08, 1.6, 0.08)
        }
        slides.push({ m, from: B, turns: 0.9, color: 0x4f9fe0 })
        break
      }
      case 'maple': {
        // 山顶一座红柱子的小亭子，两层檐，顶上一颗金珠
        const y = T0.y
        for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; K.put(G.cyl8, 0xb8382e, T0.x + Math.cos(a) * 0.9, y + 0.7, T0.z + Math.sin(a) * 0.9, 0.08, 1.4, 0.08) }
        K.put(G.cyl, 0xd8c8a8, T0.x, y + 0.06, T0.z, 1.25, 0.12, 1.25)
        K.put(G.cone, 0x3a5a5a, T0.x, y + 1.75, T0.z, 1.55, 0.6, 1.55)
        K.put(G.cone, 0x3a5a5a, T0.x, y + 2.2, T0.z, 1.0, 0.55, 1.0)
        K.put(G.ball, 0xe8c050, T0.x, y + 2.55, T0.z, 0.14)
        break
      }
      case 'bamboo': {
        cloudRings.push({ x: m.x, z: m.z, y: islandY(m.x, m.z) * 0.55 + islandY(m.x + m.r * 1.2, m.z) * 0.45, r: m.r * 1.05 })
        falls.push({ m, a: Math.atan2(-m.z, -m.x) + 0.5 })
        break
      }
      case 'tea': case 'rice': {
        // 梯田：每一层的平台上一排排茶树（圆圆的深绿）或者稻子（一撮撮嫩绿）
        const step = m.h / 7
        for (let lv = 1; lv < 7; lv++) {
          const d = Math.sqrt(-Math.log((lv + 0.25) / 7) / 1.2) * m.r
          if (!(d > 0)) continue
          const n = Math.floor(d * 6.28 / 0.5)
          for (let k = 0; k < n; k++) {
            const a = k / n * 6.28, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d
            if (!free(x, z, 0.6)) continue
            const y = islandY(x, z)
            if (m.theme === 'tea') K.put(G.ball, k % 2 ? 0x3f7c3a : 0x4a8a40, x, y + 0.1, z, 0.28, 0.2, 0.28)
            else for (let j = 0; j < 3; j++) K.put(G.cone, 0x9ac850, x + (j - 1) * 0.12, y + 0.12, z, 0.05, 0.26, 0.05)
          }
        }
        if (m.theme === 'rice') slides.push({ m, from: T0, turns: 1.3, color: 0xf2c84a })
        break
      }
      case 'meadow': slides.push({ m, from: T0, turns: 0.35, color: 0xe8604a }); break
    }
    // 山脚和山上的花：松鼠坡和紫霞岭开满，别的山稀一点
    const many = m.theme === 'meadow' ? 260 : m.theme === 'magnolia' ? 160 : m.theme === 'sakura' ? 90 : 45
    const colors = FLOWERS[m.theme] || FLOWERS.default
    for (const [x, z, c] of scatterClumps(draw, () => { const a = draw() * 6.28, d = Math.sqrt(draw()) * m.r * 1.9; return [m.x + Math.cos(a) * d, m.z + Math.sin(a) * d] }, many, colors,
      (x, z) => free(x, z, 0.8) && clear(x, z, 0.3) && Math.hypot(x, z) < 113 && !steep(x, z) && !(m.theme === 'snow' && hr(x, z) > 0.38))) flowerSpots.push([x, islandY(x, z), z, c])
    labels.push({ text: th.name, sub: th.sub, at: new T.Vector3(T0.x, T0.y + (m.theme === 'maple' ? 3.6 : 2.2), T0.z), size: 0.55 })
  })

  // 山和山之间的空地：成片的野花和花灌木
  for (const [x, z, c] of scatterClumps(draw, () => { const a = draw() * 6.28, d = 70 + draw() * 42; return [Math.cos(a) * d, Math.sin(a) * d] }, 900, FLOWERS.default,
    (x, z) => free(x, z, 0.8) && clear(x, z, 0.3) && Math.hypot(x, z) < 113)) flowerSpots.push([x, islandY(x, z), z, c])
  for (let k = 0, tries = 0; k < 110 && tries < 900; tries++) {
    const a = draw() * 6.28, d = 72 + draw() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d
    if (!free(x, z, 1.2) || !clear(x, z, 0.8) || d > 112) continue
    treeSpots.push({ kind: ['sakura', 'ginkgo', 'osmanthus', 'magnolia', 'greenplum', 'maple', 'physalis', 'physalis'][k % 8], x, y: islandY(x, z), z, s: 0.7 + draw() * 0.4, turn: draw() * 6.28 })
    k++
  }
  group.add(makeBlooms(grain, flowerSpots, 1.05, 'mountain-blooms'))

  // ---------------- 索道：几座山顶之间拉着钢索，一个个小吊厢慢慢来回 ----------------
  const ropes = []
  {
    const used = new Set()
    const pairs = []
    for (const a of summits) {
      const b = summits.filter(o => o !== a).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]
      const key = [a.theme, b.theme].sort().join()
      const L = Math.hypot(b.x - a.x, b.z - a.z)
      if (used.has(key) || L > 42 || L < 10) continue
      used.add(key); pairs.push([a, b])
    }
    // 花果山山顶到最近的一座山也拉一条
    const hg = { x: H.x, z: H.z, y: H.peakY - 1.5 }
    const near = summits.slice().sort((p, q) => Math.hypot(p.x - H.x, p.z - H.z) - Math.hypot(q.x - H.x, q.z - H.z))[0]
    if (near) pairs.push([hg, near])
    for (const [a, b] of pairs.slice(0, 7)) {
      const ang = Math.atan2(b.x - a.x, b.z - a.z), L = Math.hypot(b.x - a.x, b.z - a.z)
      // 两头的小站：石台、木柱、尖顶
      const ends = [a, b].map(E => {
        const y = (E.y ?? islandY(E.x, E.z))
        K.put(G.box, 0xd8c8a8, E.x, y + 0.15, E.z, 1.4, 0.3, 1.4, ang)
        for (const [u, v] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) K.put(G.cyl8, 0x7a5434, E.x + Math.cos(ang) * u + Math.sin(ang) * v, y + 1.1, E.z - Math.sin(ang) * u + Math.cos(ang) * v, 0.07, 1.8, 0.07)
        K.put(G.cyl8, 0xa89a84, E.x, y - 0.7, E.z, 0.62, 1.5, 0.62, ang); for (let q = 0; q < 6; q++) K.put(G.ball, q % 2 ? 0x9a8c78 : 0xb0a28c, E.x + Math.sin(q * 1.05) * 0.6, y - 0.35 - 0.12 * (q % 3), E.z + Math.cos(q * 1.05) * 0.6, 0.4, 0.42, 0.4, q)
        K.put(G.cone, 0xc8644a, E.x, y + 2.3, E.z, 1.1, 0.7, 1.1, ang + Math.PI / 4)
        decks.push({ x: E.x, z: E.z, r: 0.95, top: y + 0.3 })
        return new T.Vector3(E.x, y + 1.9, E.z)
      })
      const sag = Math.min(3, L * 0.06)
      const side = new T.Vector3(Math.cos(ang), 0, -Math.sin(ang)).multiplyScalar(0.35)
      const pt = (t, sd) => new T.Vector3().lerpVectors(ends[0], ends[1], t).addScaledVector(side, sd).add(new T.Vector3(0, -4 * sag * t * (1 - t), 0))
      const n = Math.ceil(L / 1.2)
      for (const sd of [-1, 1]) for (let k = 0; k < n; k++) {
        const p0 = pt(k / n, sd), p1 = pt((k + 1) / n, sd)
        K.beam(0x4a4440, p0.toArray(), p1.toArray(), 0.025)
      }
      const nameOf = E => E.theme ? MOUNTAIN_THEMES.find(q => q.id === E.theme).name : '花果山'
      ropes.push({ pt, cars: Math.max(2, Math.round(L / 9)), speed: 0.9 / L, ang, L, ends: [a, b].map((E, i) => ({ x: E.x, z: E.z, y: ends[i].y - 1.6, name: nameOf(E) })) })
    }
  }
  // 吊厢：圆圆的小房子，彩色的壳，大窗户，顶上一个挂钩
  const CAR = [0xe8604a, 0xf2c84a, 0x4f9fe0, 0x6ac06a, 0xb07ae0, 0xf28aa8]
  const carGeo = (() => {
    const C = new Kit()
    C.put(G.box, 0xffffff, 0, -0.55, 0, 0.62, 0.5, 0.48)
    C.put(G.box, 0.35, 0, -0.5, 0, 0.64, 0.2, 0.5)
    C.put(G.dome, 0xffffff, 0, -0.3, 0, 0.34, 0.16, 0.26)
    C.beam(0x4a4440, [0, -0.25, 0], [0, 0, 0], 0.025)
    return C.mesh(null).geometry
  })()
  const carMat = new T.MeshLambertMaterial({ vertexColors: true })
  const totalCars = ropes.reduce((n, r) => n + r.cars * 2, 0)
  const carMesh = new T.InstancedMesh(carGeo, carMat, Math.max(1, totalCars))
  carMesh.castShadow = true
  {
    let i = 0
    for (const r of ropes) for (let k = 0; k < r.cars * 2; k++) carMesh.setColorAt(i++, new T.Color(CAR[(i * 5) % CAR.length]))
  }
  group.add(carMesh)

  // ---------------- 长滑梯：从山顶绕着山坡一圈滑到山脚 ----------------
  for (const sl of slides) {
    const m = sl.m, pts = []
    const a0 = Math.atan2(sl.from.z - m.z, sl.from.x - m.x) || 0
    const r0 = Math.hypot(sl.from.x - m.x, sl.from.z - m.z)
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, a = a0 + t * sl.turns * 6.28, r = r0 + 0.6 + t * (m.r * 1.5 - r0)
      const x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r
      pts.push(new T.Vector3(x, islandY(x, z) + 0.45 + 0.4 * Math.sin(t * Math.PI), z))
    }
    const curve = new T.CatmullRomCurve3(pts)
    sl.curve = curve
    const tube = new T.Mesh(new T.TubeGeometry(curve, 160, 0.3, 10, false), new T.MeshLambertMaterial({ color: sl.color }))
    tube.castShadow = true
    group.add(tube)
    // 底下的小柱子，和滑梯口的小台子
    for (let k = 2; k < 40; k += 3) K.put(G.cyl8, 0xf6f0e0, pts[k].x, pts[k].y - 0.35, pts[k].z, 0.05, 0.7, 0.05)
    K.put(G.cyl, 0xf6f0e0, pts[0].x, pts[0].y - 0.2, pts[0].z, 0.6, 0.2, 0.6)
    const end = pts[pts.length - 1]
    K.put(G.cyl, 0x8ac0f0, end.x, islandY(end.x, end.z) + 0.04, end.z, 0.9, 0.08, 0.9)
  }

  // 栖云岩山腰的一圈云
  const cloudMat = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25, transparent: true, opacity: 0.85, depthWrite: false })
  const cloudKit = new Kit()
  for (const c of cloudRings) for (let k = 0; k < 26; k++) {
    const a = k / 26 * 6.28 + draw() * 0.2, r = c.r * (0.95 + draw() * 0.2), s = 0.7 + draw() * 0.8
    cloudKit.put(G.ball, 0xffffff, c.x + Math.cos(a) * r, c.y + (draw() - 0.5) * 0.6, c.z + Math.sin(a) * r, s * 1.4, s * 0.6, s)
  }
  const cloudMesh = cloudKit.mesh(cloudMat)
  cloudMesh.renderOrder = 2
  group.add(cloudMesh)

  const rockMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')
  group.add(K.mesh(rockMat))

  // 瀑布：卷尾崖从平顶的崖边落下来，栖云岩从山腰的竹林里落下来
  for (const f of falls) {
    const m = f.m, dx = Math.cos(f.a), dz = Math.sin(f.a)
    let edge = m.r * 0.7
    while (edge < m.r * 1.6 && shapeH(m, m.x + dx * edge, m.z + dz * edge) > m.h * 0.75) edge += 0.1
    const tx = m.x + dx * edge, tz = m.z + dz * edge
    const top = islandY(tx - dx * 0.3, tz - dz * 0.3)
    let foot = edge
    while (foot < m.r * 2.2 && shapeH(m, m.x + dx * foot, m.z + dz * foot) > m.h * 0.12) foot += 0.1
    const bx = m.x + dx * foot, bz = m.z + dz * foot, bottom = islandY(bx, bz)
    if (top - bottom < 1) continue
    // 水贴着崖面斜着下来：一条带子，从崖边一直铺到山脚
    const n = 16, sx = -dz * 0.55, sz = dx * 0.55, pos = [], uv = [], idx = []
    for (let k = 0; k <= n; k++) {
      const t = k / n, d = edge + (foot - edge) * t
      const x = m.x + dx * d, z = m.z + dz * d
      const y = Math.max(islandY(x, z), top - (top - bottom) * t) + 0.12
      pos.push(x - sx, y, z - sz, x + sx, y, z + sz)
      uv.push(0, 1 - t, 1, 1 - t)
      if (k < n) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2)
    }
    const fg = new T.BufferGeometry()
    fg.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    fg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    fg.setIndex(idx)
    const strip = new T.Mesh(fg, fallMat)
    strip.renderOrder = 3
    group.add(strip)
    const pond = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 0.05, 24), pondMat)
    pond.position.set(bx + dx * 0.8, bottom + 0.06, bz + dz * 0.8)
    group.add(pond)
  }

  // 光点：水帘前的水汽里、桃林里轻轻闪
  const motes = 260, mp = new Float32Array(motes * 3), seeds = []
  for (let i = 0; i < motes; i++) {
    const u = (draw() - 0.5) * cliffW * 1.4, v = 0.5 + draw() * 11, up = draw() * cliffH
    seeds.push([H.cliff.x + side.x * u + dir.x * v, cliffBase + up, H.cliff.z + side.z * u + dir.z * v, draw() * 6.28])
  }
  const mg = new T.BufferGeometry()
  mg.setAttribute('position', new T.BufferAttribute(mp, 3))
  const moteMat = new T.PointsMaterial({ size: 8, map: glowTexture(), color: 0xfff0c0, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: false })
  const glowPts = new T.Points(mg, moteMat)
  glowPts.frustumCulled = false
  group.add(glowPts)

  const carM = new T.Matrix4(), carQ = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), ONE = new T.Vector3(1, 1, 1)
  let t = 0
  function update(dt, night = 0, pixelsPerUnit = 30) {
    t += dt
    fallMat.uniforms.time.value = t
    curtainMat.uniforms.time.value = t
    if (H.caveMat) H.caveMat.emissiveIntensity = 0.05 + night * 0.6
    seeds.forEach(([x, y, z, ph], i) => {
      mp[i * 3] = x + Math.sin(t * 0.3 + ph) * 0.4
      mp[i * 3 + 1] = y + Math.sin(t * 0.5 + ph * 2) * 0.3
      mp[i * 3 + 2] = z + Math.cos(t * 0.27 + ph) * 0.4
    })
    mg.attributes.position.needsUpdate = true
    {
      let i = 0
      for (const r of ropes) for (let k = 0; k < r.cars * 2; k++) {
        const out = k % 2, t0 = ((t * r.speed + Math.floor(k / 2) / r.cars) % 1)
        const tt = out ? t0 : 1 - t0
        const p = r.pt(tt, out ? -1 : 1)
        carM.compose(p, carQ.setFromAxisAngle(UP, r.ang + Math.PI / 2), ONE)
        carMesh.setMatrixAt(i++, carM)
      }
      carMesh.instanceMatrix.needsUpdate = true
    }
    moteMat.size = Math.max(3, 0.22 * pixelsPerUnit)
    moteMat.opacity = 0.45 + 0.4 * night + 0.15 * Math.sin(t * 2)
  }
  return { group, update, treeSpots, monkeySpots, labels, bumps, decks, ropes, slides, carGeo, pool, cliffBase, cliffH }
}
