// 田野和乡间：「土地平旷，屋舍俨然，有良田美池桑竹之属，阡陌交通，鸡犬相闻」。
//   四片田：在大路之间，一块块方田，田埂相隔；有稻田、麦田、油菜花、菜地、茶园、向日葵。每片田边一间小农舍、一个稻草人。
//   桃花林：四条大路两边夹道种桃树（「夹岸数百步，中无杂树」），草地上散种香柏、柏树、海枣、枫树、垂柳、无花果。
//   鸡和狗：田边、村口有几群鸡在啄食，狗趴着或坐着摇尾巴。
// 这个文件是自己新写的。
import * as T from 'three'
import { rng } from '../../kit/tools.js'
import { Kit, G, shade, cottage } from '../architecture/houses.js'
import { FARM, COLOR } from '../../config/palette.js'
import { LAYOUT, PLACES, FIELDS, ROAD_LINES, pathDist, placeDist, riverDist, lakeDist, coastR } from '../../config/layout.js'
import { islandY, mountainH } from '../terrain/island.js'

const CROPS = ['paddy', 'wheat', 'rape', 'veg', 'tea', 'sunflower']

// 一块田的地面：跟着地形起伏的小网格
function plot(pos, col, idx, frame, w, d, color, draw) {
  const nx = 6, nz = 5, first = pos.length / 3
  const c = new T.Color()
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
    const u = (j / nx - 0.5) * w, v = (i / nz - 0.5) * d
    const p = frame(u, v)
    pos.push(p.x, islandY(p.x, p.z) + 0.035, p.z)
    c.set(color).multiplyScalar(0.9 + 0.15 * draw())
    col.push(c.r, c.g, c.b)
  }
  for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) {
    const a = first + i * (nx + 1) + j, b = a + 1, cc = a + nx + 1, dd = cc + 1
    idx.push(a, cc, b, b, cc, dd, a, b, cc, b, dd, cc)    // 两面都画，免得朝向弄反
  }
}

function chickenGeo(color) {
  const K = new Kit()
  K.put(G.ball, color, 0, 0.09, 0, 0.07, 0.065, 0.09)
  K.put(G.ball, color, 0, 0.15, 0.06, 0.04)
  K.put(G.box, FARM.comb, 0, 0.195, 0.06, 0.012, 0.03, 0.04)
  K.put(G.cone, FARM.beak, 0, 0.145, 0.105, 0.012, 0.03, 0.012, 0, Math.PI / 2)
  K.put(G.ball, shade(color, 0.85), 0, 0.12, -0.08, 0.03, 0.05, 0.03, 0, -0.5)
  for (const x of [-0.025, 0.025]) K.put(G.cyl8, FARM.beak, x, 0.025, 0, 0.007, 0.05, 0.007)
  return K.mesh(null).geometry
}

function dogGeo() {
  // 一只柴犬样子的小狗，坐着
  const K = new Kit(), f = FARM.dog, w = FARM.dogBelly
  K.put(G.ball, f, 0, 0.13, -0.03, 0.09, 0.12, 0.12)
  K.put(G.ball, w, 0, 0.14, 0.05, 0.06, 0.09, 0.05)
  K.put(G.ball, f, 0, 0.27, 0.04, 0.075)
  K.put(G.ball, w, 0, 0.25, 0.1, 0.045, 0.035, 0.04)
  K.put(G.ball, FARM.nose, 0, 0.26, 0.135, 0.012)
  for (const x of [-1, 1]) {
    K.put(G.cone, f, x * 0.04, 0.34, 0.03, 0.025, 0.05, 0.02)
    K.put(G.ball, FARM.nose, x * 0.025, 0.285, 0.105, 0.009)
    K.put(G.cyl8, f, x * 0.04, 0.06, 0.07, 0.022, 0.12, 0.022)
    K.put(G.ball, f, x * 0.06, 0.05, -0.06, 0.05, 0.05, 0.07)
  }
  K.put(G.ball, f, 0, 0.17, -0.15, 0.035, 0.035, 0.06, 0, -0.9)
  return K.mesh(null).geometry
}

export function makeCountryside(grain) {
  const group = new T.Group()
  const draw = rng('countryside')
  const S = new Kit(), Glow = new Kit()
  const pos = [], col = [], idx = []
  const crops = []          // [x, y, z, 颜色, 大小, 形状]
  const treeSpots = [], hens = [], dogs = []

  const ok = (x, z, pad = 1.6) => pathDist(x, z) > pad && placeDist(x, z).d > pad && mountainH(x, z) < 0.35 && Math.hypot(x, z) > LAYOUT.garden + 1.5 && Math.hypot(x, z) < Math.min(110, coastR(x, z) - 6) && riverDist(x, z) > pad + 1.5 && lakeDist(x, z).d > pad

  // 四片田，在相邻两条大路中间，第一圈和第二圈环路之间
  for (const F of FIELDS) {
    const mid = F.turn
    const ru = [Math.cos(mid), -Math.sin(mid)], rv = [Math.sin(mid), Math.cos(mid)]
    const cx = F.x, cz = F.z
    const frameAt = (ox, oz) => (u, v) => ({ x: ox + ru[0] * u + rv[0] * v, z: oz + ru[1] * u + rv[1] * v })
    const W = 3.0, D = 2.4, gap = 0.55
    let placed = 0
    for (let i = -2; i <= 1; i++) for (let j = -2; j <= 2; j++) {
      const u = j * (W + gap), v = i * (D + gap)
      const px = cx + ru[0] * u + rv[0] * v, pz = cz + ru[1] * u + rv[1] * v
      // 四个角都要平、都不压路
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => frameAt(px, pz)(a * W / 2, b * D / 2))
      const ys = corners.map(p => islandY(p.x, p.z))
      if (Math.max(...ys) - Math.min(...ys) > 0.55 || !corners.every(p => ok(p.x, p.z))) continue
      const crop = CROPS[Math.floor(draw() * CROPS.length)]
      const f = frameAt(px, pz)
      plot(pos, col, idx, f, W, D, FARM.ground[crop], draw)
      placed++
      // 田埂：四边一圈低低的土坎，长着草
      for (const [eu, ev, ew, ed] of [[0, -D / 2, W, 0.12], [0, D / 2, W, 0.12], [-W / 2, 0, 0.12, D], [W / 2, 0, 0.12, D]]) {
        const p = f(eu, ev)
        S.put(G.box, shade(FARM.ridge, 0.9 + 0.2 * draw()), p.x, islandY(p.x, p.z) + 0.05, p.z, ew, 0.1, ed, mid)
      }
      // 庄稼：一行一行
      const rows = crop === 'tea' ? 4 : 6, per = crop === 'tea' ? 6 : 12
      for (let r = 0; r < rows; r++) for (let k = 0; k < per; k++) {
        const p = f(((k + 0.5) / per - 0.5) * (W - 0.3), ((r + 0.5) / rows - 0.5) * (D - 0.3))
        const y = islandY(p.x, p.z)
        crops.push([p.x, y, p.z, crop, draw()])
      }
    }
    if (!placed) continue
    // 田边一间小农舍、一个稻草人、一只狗、一群鸡
    const hu = 2.6 * (W + gap), hx = cx + ru[0] * hu, hz = cz + ru[1] * hu
    if (ok(hx, hz, 1.2)) {
      S.frame = new T.Matrix4().compose(new T.Vector3(hx, islandY(hx, hz), hz), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), mid + Math.PI / 2), new T.Vector3(0.9, 0.9, 0.9))
      Glow.frame = S.frame
      cottage(S, Glow, draw, { roof: FARM.thatch, chimney: true })
      S.frame = new T.Matrix4(); Glow.frame = S.frame
      dogs.push({ x: hx + ru[0] * 1.3 + rv[0] * 0.8, z: hz + ru[1] * 1.3 + rv[1] * 0.8, turn: mid })
    }
    const sx = cx + rv[0] * 0.2, sz = cz + rv[1] * 0.2
    const sy = islandY(sx, sz)
    S.put(G.cyl8, COLOR.woodDark, sx, sy + 0.5, sz, 0.025, 1.0, 0.025)
    S.put(G.cyl8, COLOR.woodDark, sx, sy + 0.75, sz, 0.02, 0.7, 0.02, mid, 0, Math.PI / 2)
    S.put(G.ball, FARM.straw, sx, sy + 0.62, sz, 0.12, 0.2, 0.09)
    S.put(G.ball, FARM.straw, sx, sy + 0.95, sz, 0.09)
    S.put(G.cone, FARM.hat, sx, sy + 1.05, sz, 0.2, 0.1, 0.2)
    for (let k = 0; k < 6; k++) {
      const a = draw() * 6.28, d = 1 + draw() * 1.5
      const x = hx - ru[0] * 0.5 + Math.cos(a) * d, z = hz - ru[1] * 0.5 + Math.sin(a) * d
      if (pathDist(x, z) > 0.8) hens.push({ x, z, turn: draw() * 6.28, kind: k % 3 })
    }
  }

  // 村口的鸡和狗
  for (const p of PLACES) {
    const v = [Math.sin(p.turn), Math.cos(p.turn)], u = [Math.cos(p.turn), -Math.sin(p.turn)]
    const n = p.id.startsWith('village') ? 7 : 2
    for (let k = 0; k < n; k++) {
      const a = draw() * 6.28, d = p.size + 1.2 + draw() * 2
      const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d
      if (pathDist(x, z) > 0.8 && placeDist(x, z).d > 0.6) hens.push({ x, z, turn: draw() * 6.28, kind: k % 3 })
    }
    if (p.id.startsWith('village')) for (const s of [-1, 1]) dogs.push({ x: p.x + u[0] * s * 1.2 - v[0] * (p.size - 1), z: p.z + u[1] * s * 1.2 - v[1] * (p.size - 1), turn: p.turn + Math.PI })
  }

  // 桃花林：大路两边夹道，一直种到第二圈环路
  // 桃花林：弯弯的路两边夹道
  for (const R of ROAD_LINES) {
    for (let i = 3; i < R.line.length - 3; i += 6 + Math.floor(draw() * 2)) {
      const p = R.line[i]
      for (const side of [-1, 1]) {
        if (draw() < 0.25) continue
        const off = side * (2.0 + draw() * 1.3)
        const x = p.x + p.dz * off, z = p.z - p.dx * off
        if (pathDist(x, z) < 1.4 || placeDist(x, z).d < 1.5 || mountainH(x, z) > 0.6 || riverDist(x, z) < 2.5 || lakeDist(x, z).d < 1 || Math.hypot(x, z) > coastR(x, z) - 5) continue
        treeSpots.push({ kind: 'peach', x, y: islandY(x, z), z, s: 0.8 + 0.35 * draw(), turn: draw() * 6.28 })
      }
    }
  }
  // 草地上散种的树，一小丛一小丛
  const mix = ['cedar', 'cypress', 'palm', 'maple', 'maple', 'fig', 'willow', 'pomegranate', 'peach', 'cypress']
  for (let g = 0; g < 70; g++) {
    const a = draw() * 6.28, r = 16 + draw() * 92
    const kind = mix[Math.floor(draw() * mix.length)]
    const n = 2 + Math.floor(draw() * 4)
    for (let k = 0; k < n; k++) {
      const x = Math.cos(a) * r + (draw() - 0.5) * 5, z = Math.sin(a) * r + (draw() - 0.5) * 5
      if (!ok(x, z, 1.4)) continue
      treeSpots.push({ kind, x, y: islandY(x, z), z, s: 0.8 + 0.4 * draw(), turn: draw() * 6.28 })
    }
  }

  // 拼成网格
  const ground = new T.BufferGeometry()
  ground.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  ground.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  ground.setIndex(idx)
  ground.computeVertexNormals()
  const groundMesh = new T.Mesh(ground, grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'grass'))
  groundMesh.receiveShadow = true
  group.add(groundMesh)
  group.add(S.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))
  const glowMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(0xffc97a), emissiveIntensity: 0.1 })
  const windows = Glow.mesh(glowMat)
  windows.castShadow = false
  group.add(windows)

  // 庄稼成批画：每种一个形状
  const shapes = {
    paddy: [new T.ConeGeometry(0.06, 0.28, 4), 0.28 / 2],
    wheat: [new T.ConeGeometry(0.07, 0.4, 4), 0.2],
    rape: [new T.IcosahedronGeometry(0.11, 0), 0.22],
    veg: [new T.IcosahedronGeometry(0.1, 0), 0.08],
    tea: [new T.IcosahedronGeometry(0.22, 1), 0.16],
    sunflower: [new T.CylinderGeometry(0.1, 0.1, 0.03, 8), 0.55],
  }
  // 庄稼跟着季节换颜色：夏天稻子青青，秋天一片金，冬天是雪里一行行嫩绿的麦苗和金色的稻茬（第七轮）
  const cropMats = {}
  const m = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color()
  for (const crop of CROPS) {
    const list = crops.filter(k => k[3] === crop)
    if (!list.length) continue
    const [geo, lift] = shapes[crop]
    const leafMat = cropMats[crop] = grain.apply(new T.MeshLambertMaterial({ color: 0xffffff }), 'leaf')
    const mesh = cropMats[crop + 'Mesh'] = new T.InstancedMesh(geo, leafMat, list.length * (crop === 'sunflower' ? 2 : 1))
    let n = 0
    for (const [x, y, z, , r] of list) {
      const s = 0.85 + 0.3 * r
      q.setFromAxisAngle(new T.Vector3(0, 1, 0), r * 6.28)
      if (crop === 'sunflower') {
        // 一根茎、一个朝着东方的花盘
        m.compose(new T.Vector3(x, y + 0.28, z), q, new T.Vector3(0.15, 18, 0.15))
        mesh.setMatrixAt(n, m); mesh.setColorAt(n++, c.set(FARM.stem))
        m.compose(new T.Vector3(x, y + 0.58, z), new T.Quaternion().setFromEuler(new T.Euler(1.2, 0, 0)), new T.Vector3(s, s, s))
        mesh.setMatrixAt(n, m); mesh.setColorAt(n++, c.set(FARM.crop.sunflower).multiplyScalar(0.9 + 0.2 * r))
        continue
      }
      m.compose(new T.Vector3(x, y + lift * s, z), q, new T.Vector3(s, crop === 'tea' ? 0.7 * s : s, s))
      mesh.setMatrixAt(n, m)
      mesh.setColorAt(n++, c.set(FARM.crop[crop]).multiplyScalar(0.85 + 0.3 * r))
    }
    mesh.castShadow = crop !== 'paddy'
    mesh.receiveShadow = true
    group.add(mesh)
  }

  // 鸡和狗
  const animals = []
  const hensByKind = [0, 1, 2].map(k => hens.filter(h => h.kind === k))
  const animalMat = grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'live')
  hensByKind.forEach((list, k) => {
    if (!list.length) return
    const mesh = new T.InstancedMesh(chickenGeo(FARM.hens[k]), animalMat, list.length)
    mesh.castShadow = true
    group.add(mesh)
    animals.push({ mesh, list, peck: true })
  })
  if (dogs.length) {
    const mesh = new T.InstancedMesh(dogGeo(), animalMat, dogs.length)
    mesh.castShadow = true
    group.add(mesh)
    animals.push({ mesh, list: dogs, peck: false })
  }
  for (const a of animals) a.list.forEach((s, i) => { s.y = islandY(s.x, s.z); s.ph = i * 1.7 })

  const e = new T.Euler(), at = new T.Vector3(), one = new T.Vector3(1, 1, 1)
  let t = 0
  function update(dt, night = 0) {
    t += dt
    glowMat.emissiveIntensity = 0.1 + night * 0.95
    for (const { mesh, list, peck } of animals) {
      list.forEach((s, i) => {
        const k = t + s.ph
        // 鸡：一下一下低头啄，时不时转个方向；狗：左右看看
        const dip = peck ? Math.max(0, Math.sin(k * 3.1)) ** 6 * 0.7 : 0
        e.set(dip, s.turn + (peck ? 0.6 * Math.sin(k * 0.23) : 0.4 * Math.sin(k * 0.4)), 0)
        m.compose(at.set(s.x, s.y, s.z), q.setFromEuler(e), one)
        mesh.setMatrixAt(i, m)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  update(0)
  // 每种庄稼在某个季节想要的颜色；没写的就是本来的颜色
  const LOOK = {
    paddy: { autumn: 0xf2b83a, winter: 0xe2b650 }, wheat: { spring: 0x86c04e, winter: 0x78b450 },
    rape: { summer: 0x7fae4a, autumn: 0xb0a850, winter: 0x8cb85c }, veg: { winter: 0x7cb050 }, tea: { winter: 0x4f8a48 }, sunflower: {},
  }
  function setSeason(key) {
    for (const crop of CROPS) if (cropMats[crop]) { const want = c.set(LOOK[crop]?.[key] ?? FARM.crop[crop]).clone(), base = c.set(FARM.crop[crop]); cropMats[crop].color.setRGB(want.r / base.r, want.g / base.g, want.b / Math.max(0.02, base.b)); cropMats[crop + 'Mesh'].visible = !(key === 'winter' && crop === 'sunflower') }
  }
  /** 世界造好以后，鸡和狗按脚下真正的高度重新站一遍（场地的地板、石头都比草地高）；站的地方有东西就挪到旁边。 */
  function stand(world) {
    for (const a of animals) for (const s of a.list) {
      for (let k = 0; k < 40 && (world.blocked(s.x, s.z) || world.water(s.x, s.z) !== null); k++) { const w = k * 2.4, r = 0.2 + k * 0.05; s.x += Math.sin(w) * r; s.z += Math.cos(w) * r }
      s.y = world.ground(s.x, s.z)
    }
    return animals
  }
  return { group, update, treeSpots, setSeason, stand }
}
