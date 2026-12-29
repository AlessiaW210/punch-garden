// 小吃街（第八轮，2026-12-18）：四辆小推车，四季换着卖。
//   春：青团、樱花麻薯、春笋烧麦、桃花茶      夏：冰镇西瓜、莲子羹、荷叶冰茶、芒果刨冰
//   秋：大闸蟹、桂花糯米藕、桂花乌龙茶、南瓜拿铁    冬：糖炒栗子、烤红薯、冰糖葫芦、热牛奶
// 每样吃食一个小模型：摆在车上一排，拿在手里一个。怎么吃、吃了说什么也写在这里。
// 这个文件是自己新写的。
import * as T from 'three'
import { Kit, G, shade } from '../architecture/houses.js'
import { ROAD_LINES, placeDist, riverDist, lakeDist } from '../../config/layout.js'
import { islandY } from '../terrain/island.js'
import { glowTexture } from '../../kit/tools.js'

const TAU = Math.PI * 2
const mug = (K, c, drink) => { K.put(G.cyl, c, 0, 0.05, 0, 0.045, 0.1, 0.045); K.put(G.cyl, drink, 0, 0.1, 0, 0.038, 0.008, 0.038); K.put(new T.TorusGeometry(0.026, 0.008, 5, 12), c, 0.052, 0.055, 0) }
const plate = (K, c = 0xf6f0e4) => K.put(G.cyl, c, 0, 0.006, 0, 0.1, 0.014, 0.1)
const FOOD = {
  qingtuan: K => { plate(K); for (const [x, z] of [[-0.035, 0], [0.035, 0.01], [0, 0.04]]) K.put(G.ball, 0x5a9a3e, x, 0.045, z, 0.038, 0.032, 0.038) },
  mochi: K => { plate(K); for (const [x, z] of [[-0.035, 0], [0.035, 0.01]]) { K.put(G.ball, 0xf6b8cc, x, 0.045, z, 0.04, 0.034, 0.04); K.put(G.ball, 0x7a9a4a, x, 0.05, z, 0.043, 0.016, 0.022) } },
  shaomai: K => { plate(K, 0xd8b070); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; K.put(G.cyl, 0xf6ecd0, Math.sin(a) * 0.045, 0.04, Math.cos(a) * 0.045, 0.026, 0.055, 0.026); K.put(G.ball, 0xd8c060, Math.sin(a) * 0.045, 0.07, Math.cos(a) * 0.045, 0.024, 0.014, 0.024) } },
  peachtea: K => { mug(K, 0xf6e0e4, 0xf0a0a8); for (let i = 0; i < 3; i++) K.put(G.ball, 0xffd0dc, Math.sin(i * 2) * 0.02, 0.106, Math.cos(i * 2) * 0.02, 0.01, 0.004, 0.01) },
  melon: K => { const g = new T.CylinderGeometry(0.11, 0.11, 0.035, 20, 1, false, 0, Math.PI); K.put(g, 0x3f8a3e, 0, 0.02, 0, 1, 1, 1, 0, 0, Math.PI / 2); const r = new T.CylinderGeometry(0.094, 0.094, 0.04, 20, 1, false, 0, Math.PI); K.put(r, 0xf0484a, 0, 0.022, 0, 1, 1, 1, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) K.put(G.ball, 0x2a1a16, 0.022, 0.04 + 0.018 * (i % 3), (i - 2.5) * 0.02, 0.005, 0.009, 0.005) },
  lotusseed: K => { K.put(G.dome, 0xf2f6f0, 0, 0.06, 0, 0.075, -0.06, 0.075); K.put(G.cyl, 0xf6e8c8, 0, 0.056, 0, 0.066, 0.008, 0.066); for (let i = 0; i < 6; i++) K.put(G.ball, i % 3 ? 0xfff8e4 : 0xd83a3a, Math.sin(i) * 0.04, 0.064, Math.cos(i) * 0.04, 0.012) },
  lotustea: K => { mug(K, 0xbfe0c8, 0x9ac04a); K.put(G.cyl, 0x4f9a4a, 0, 0.112, 0, 0.055, 0.006, 0.055); K.put(G.cyl8, 0xf2c84a, 0.015, 0.16, 0, 0.005, 0.12, 0.005, 0, 0, -0.2) },
  shavedice: K => { K.put(G.dome, 0xcfe8f4, 0, 0.06, 0, 0.07, -0.06, 0.07); K.put(G.cone, 0xfafdff, 0, 0.1, 0, 0.065, 0.09, 0.065); for (let i = 0; i < 7; i++) K.put(G.box, 0xf8b030, Math.sin(i * 2.4) * 0.04, 0.08 + 0.008 * i, Math.cos(i * 2.4) * 0.04, 0.022, 0.018, 0.022, i) },
  crab: K => { plate(K); const c = 0xe8501e; K.put(G.ball, c, 0, 0.045, 0, 0.066, 0.034, 0.052); K.put(G.ball, 0xf27a3a, 0, 0.06, -0.005, 0.048, 0.02, 0.036); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const z = -0.035 + i * 0.022; K.beam(c, [s * 0.05, 0.045, z], [s * 0.095, 0.062, z * 1.6], 0.007); K.beam(c, [s * 0.095, 0.062, z * 1.6], [s * 0.112, 0.016, z * 1.9], 0.005) } K.beam(c, [s * 0.045, 0.045, 0.035], [s * 0.08, 0.05, 0.085], 0.01); K.put(G.ball, 0xd84018, s * 0.07, 0.052, 0.1, 0.022, 0.018, 0.028); K.put(G.ball, 0x1a1210, s * 0.016, 0.07, 0.05, 0.006) } },
  lotusroot: K => { plate(K); for (let i = 0; i < 4; i++) { const x = -0.045 + i * 0.03; K.put(G.cyl, 0xb85a3a, x, 0.04, 0, 0.042, 0.016, 0.042, 0, 0.35, Math.PI / 2 - 0.5); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; K.put(G.ball, 0xfff4e0, x + 0.011, 0.042 + Math.sin(a) * 0.022, Math.cos(a) * 0.022, 0.008) } } for (let i = 0; i < 9; i++) K.put(G.ball, 0xf6b82a, Math.sin(i * 2.4) * 0.05, 0.075 + 0.004 * (i % 3), Math.cos(i * 2.4) * 0.03, 0.006) },
  oolong: K => { mug(K, 0x8a9a6a, 0xd89a3a); for (let i = 0; i < 5; i++) K.put(G.ball, 0xffc83a, Math.sin(i * 2.4) * 0.022, 0.106, Math.cos(i * 2.4) * 0.022, 0.006) },
  latte: K => { K.put(G.cyl, 0xe8843a, 0, 0.055, 0, 0.048, 0.11, 0.048); K.put(G.cyl, 0xfff6e6, 0, 0.112, 0, 0.044, 0.01, 0.044); K.put(G.ball, 0xfffaf0, 0, 0.125, 0, 0.036, 0.02, 0.036); K.put(G.ball, 0xc87a3a, 0.005, 0.142, 0, 0.018, 0.005, 0.018); K.put(G.box, 0xfff0d0, 0, 0.06, 0.044, 0.04, 0.04, 0.01) },
  chestnut: K => { K.put(new T.CylinderGeometry(1, 0.75, 1, 12), 0xd8b078, 0, 0.055, 0, 0.055, 0.11, 0.055); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.032 * Math.sqrt(i / 9) * 1.2; K.put(G.ball, shade(0x6a2e1a, 0.85 + 0.07 * (i % 4)), Math.sin(a) * r, 0.115 + (i < 4 ? 0.016 : 0), Math.cos(a) * r, 0.018, 0.016, 0.018); if (i % 3 === 0) K.put(G.ball, 0xf2c860, Math.sin(a) * r, 0.128 + (i < 4 ? 0.016 : 0), Math.cos(a) * r, 0.009, 0.005, 0.006) } },
  yam: K => { K.put(G.ball, 0x7a3a4a, 0, 0.045, 0, 0.045, 0.042, 0.1); K.put(G.ball, 0xf89a30, 0, 0.066, 0.0, 0.03, 0.03, 0.072); K.put(G.box, 0xe8dcc0, 0, 0.02, -0.06, 0.09, 0.045, 0.06) },
  tanghulu: K => { K.put(G.cyl8, 0xd8b880, 0, 0.12, 0, 0.006, 0.34, 0.006); for (let i = 0; i < 6; i++) { K.put(G.ball, 0xd8181e, 0, 0.08 + i * 0.041, 0, 0.026, 0.023, 0.026); K.put(G.ball, 0xffd0c0, 0.014, 0.09 + i * 0.041, 0.016, 0.006) } },
  milk: K => { mug(K, 0x6a9ad8, 0xfffdf6); K.put(G.ball, 0xfffdf6, 0, 0.104, 0, 0.03, 0.008, 0.03) },
}
const D = (id, name, vendor, cook, taste, o = {}) => ({ id, name, vendor, cook, taste, ...o })
export const MENU = {
  spring: [D('qingtuan', '青团', '艾草是早上刚摘的。', '揉一揉，豆沙藏中间。', ['糯糯的，有草的味道。', '粘住牙啦！']), D('mochi', '樱花麻薯', '花瓣也能吃哦。', '捏一个圆圆的。', ['像吃了一朵云。', '粉粉的，软！']), D('shaomai', '春笋烧麦', '笋是后山的。', '掀盖子咯，小心热气。', ['脆脆的笋！', '一口一个。']), D('peachtea', '桃花茶', '慢慢喝，春天长着呢。', '三朵桃花，一勺蜜。', ['喝到一朵花！', '香香的，暖暖的。'], { drink: true })],
  summer: [D('melon', '冰镇西瓜', '井水里泡了一早上！', '咔——听，多脆！', ['呼噜呼噜呼噜。', '西瓜籽，噗！', '下巴都是水。']), D('lotusseed', '莲子羹', '莲子是池子里刚剥的。', '撒两颗枸杞。', ['凉凉的，甜甜的。', '莲心有一点点苦。']), D('lotustea', '荷叶冰茶', '荷叶当盖子，香。', '倒满，插根麦秆。', ['咕嘟咕嘟——哈！', '喝了一池子的夏天。'], { drink: true }), D('shavedice', '芒果刨冰', '吃慢点，冻脑门！', '刨一座小雪山。', ['嘶——脑袋冻住了！', '夏天的雪！'], { cold: true })],
  autumn: [D('crab', '大闸蟹', '膏满黄肥，第一只给 Punch！', '蒸汽起来咯，红了红了。', ['黄！满嘴都是黄！', '腿里也有肉，奥兰你看。'], { pinch: true }), D('lotusroot', '桂花糯米藕', '藕孔里塞满了糯米。', '浇一勺桂花蜜。', ['丝拉得好长——！', '糯米躲在洞洞里。']), D('oolong', '桂花乌龙茶', '窨了三遍桂花。', '高冲，低斟，闻一闻。', ['喝完嘴巴里有桂花。', '秋天是这个味道。'], { drink: true }), D('latte', '南瓜拿铁', '小孩子喝的，没有咖啡。', '奶泡打得厚厚的。', ['我有白胡子了！', '甜的南瓜，暖的肚子。'], { drink: true, beard: true })],
  winter: [D('chestnut', '糖炒栗子', '热乎的！揣怀里暖手！', '沙沙沙，糖砂翻起来。', ['烫烫烫……好甜！', '剥给奥兰一个。'], { hot: true }), D('yam', '烤红薯', '挑了个流蜜的给你。', '炉盖一揭，满街都香。', ['里面是金的！', '抱着都舍不得吃。'], { hot: true }), D('tanghulu', '冰糖葫芦', '糖壳脆着呢，听响！', '转一圈，裹一层糖。', ['咔嚓！', '外面甜，里面酸！这回我不跑。'], { sour: true }), D('milk', '热牛奶', '喝完早点睡。', '咕嘟咕嘟，起一层皮。', ['嗝。', '我有白胡子了！', '暖到脚趾头。'], { drink: true, beard: true })],
}
export const foodMesh = id => { const K = new Kit(); FOOD[id](K); return K.mesh(new T.MeshLambertMaterial({ vertexColors: true })) }

function board(text) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 96
  const g = c.getContext('2d'); g.fillStyle = '#7a4626'; g.beginPath(); g.roundRect(2, 2, 316, 92, 18); g.fill(); g.strokeStyle = '#f2c878'; g.lineWidth = 5; g.beginPath(); g.roundRect(9, 9, 302, 78, 13); g.stroke()
  g.fillStyle = '#fff2d4'; g.font = `600 ${text.length > 4 ? 48 : 56}px "Songti SC","STSong","PingFang SC",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 160, 51)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t
}

/** 找四个挨着的位置：美食天地通往中心花园那条路的两边。 */
export function snackSpots() {
  const R = ROAD_LINES.find(r => r.from === 'hub0' && r.to === 'food').line, out = []
  for (let i = Math.floor(R.length * 0.3); i < R.length && out.length < 4; i++) {
    const p = R[i], s = out.length % 2 ? 1 : -1, x = p.x + p.dz * 1.65 * s, z = p.z - p.dx * 1.65 * s
    if (placeDist(x, z).d < 1.5 || riverDist(x, z) < 4 || lakeDist(x, z).d < 1.5 || out.some(o => Math.hypot(o.x - x, o.z - z) < 2.5)) continue
    out.push({ x, z, turn: Math.atan2(p.x - x, p.z - z) })
  }
  return out
}

export function makeSnacks({ scene, grain, cast, world, spots }) {
  const group = new T.Group(); scene.add(group)
  const K = new Kit(), L = new Kit(), stalls = []
  const CLOTH = [0xd8433a, 0xf0a030, 0x4f9a8a, 0xd86a8a]
  spots.forEach((c, i) => {
    const y = islandY(c.x, c.z), m = new T.Matrix4().compose(new T.Vector3(c.x, y, c.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), c.turn), new T.Vector3(1, 1, 1))
    K.frame = L.frame = m
    const w = 0xa8703e
    K.put(G.box, w, 0, 0.26, 0, 1.15, 0.28, 0.5); K.put(G.box, shade(w, 1.2), 0, 0.42, 0, 1.25, 0.04, 0.6); for (let k = 0; k < 6; k++) K.put(G.box, shade(w, 0.8), -0.5 + k * 0.2, 0.26, 0.252, 0.015, 0.26, 0.01)
    for (const s of [-1, 1]) { K.put(new T.TorusGeometry(0.16, 0.025, 6, 20), 0x5a3a22, s * 0.6, 0.17, 0, 1, 1, 1, Math.PI / 2); for (let k = 0; k < 3; k++) K.put(G.box, 0x7a5230, s * 0.6, 0.17, 0, 0.02, 0.3, 0.025, 0, k * Math.PI / 3); for (const z of [-0.24, 0.24]) K.put(G.cyl8, 0x7a5230, s * 0.56, 0.85, z, 0.022, 0.9, 0.022) }
    // 波浪边的布篷
    for (let k = 0; k < 8; k++) { const u = -0.63 + k * 0.18, col = k % 2 ? 0xfff4e0 : CLOTH[i]; K.put(G.box, col, u, 1.36, 0.2, 0.18, 0.025, 0.5, 0, 0.35); K.put(G.box, col, u, 1.36, -0.22, 0.18, 0.025, 0.46, 0, -0.35); K.put(G.ball, col, u, 1.24, 0.43, 0.09, 0.07, 0.02) }
    for (const s of [-1, 1]) L.put(G.ball, 0xffb050, s * 0.62, 1.08, 0.4, 0.075, 0.085, 0.075)
    const at = (u, v) => ({ x: c.x + Math.cos(c.turn) * u + Math.sin(c.turn) * v, z: c.z - Math.sin(c.turn) * u + Math.cos(c.turn) * v })
    const sign = new T.Mesh(new T.PlaneGeometry(0.84, 0.25), new T.MeshLambertMaterial({ emissive: 0x3a2010 })); const sp = at(0, 0.452); sign.position.set(sp.x, y + 1.13, sp.z); sign.rotation.y = c.turn; group.add(sign)
    const back = at(0, -0.48), vendor = cast.hire(i % 2 ? 'macaque-dad' : 'macaque-mum', { ...back, turn: c.turn }); K.put(G.box, shade(w, 0.9), 0, 0.06, -0.5, 0.6, 0.18, 0.4); vendor.y = y + 0.15; vendor.play('stir', 0.8); vendor.roomy = true
    world.addCircle({ x: c.x, z: c.z, r: 0.52 })
    stalls.push({ ...c, y, vendor, sign, seat: { ...at(0, 0.78), turn: c.turn + Math.PI }, goods: {}, tex: {}, i, steam: at(0.2, 0) })
  })
  group.add(K.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))
  const lit = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xff9030, emissiveIntensity: 0.3 }), lamps = L.mesh(lit); lamps.castShadow = false; group.add(lamps)
  for (const [season, list] of Object.entries(MENU)) list.forEach((d, i) => {
    const s = stalls[i]; if (!s) return
    // 车上摆一排，大一号，远远就看得见
    const g = new T.Group(), one = foodMesh(d.id)
    for (let k = 0; k < 5; k++) { const m = k ? one.clone() : one; m.position.set(-0.44 + k * 0.22, 0.445, 0.08 + 0.07 * (k % 2)); m.rotation.y = 0.25 * Math.sin(k * 3); m.scale.setScalar(d.id === 'tanghulu' ? 1.25 : 1.45); g.add(m) }
    g.position.set(s.x, s.y, s.z); g.rotation.y = s.turn; group.add(g); s.goods[season] = g; s.tex[season] = board(d.name)
  })
  // 食客：两只小猴子在车前等着
  const fans = stalls.slice(0, 4).filter((_, i) => i % 2 === 0).map(s => { const u = 0.52, A = cast.hire('macaque-kid', { x: s.x + Math.cos(s.turn) * u + Math.sin(s.turn) * 0.86, z: s.z - Math.sin(s.turn) * u + Math.cos(s.turn) * 0.86, turn: s.turn + Math.PI, scale: 0.9 }); A.y = world.ground(A.x, A.z); A.play('look_up'); return { A, s } })
  const N = 28, sp = new Float32Array(N * 3), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3))
  const sm = new T.PointsMaterial({ map: glowTexture(), color: 0xffffff, size: 20, sizeAttenuation: false, transparent: true, opacity: 0.25, depthWrite: false }), steam = new T.Points(sg, sm); steam.frustumCulled = false; group.add(steam)
  let cur = null, t = 0
  const out = { stalls, season: 'spring', menu: s => MENU[out.season][s.i] }
  out.update = (dt, night, season, ppu) => {
    t += dt
    if (season !== cur) { cur = out.season = season; for (const s of stalls) { for (const [k, g] of Object.entries(s.goods)) g.visible = k === season; s.sign.material.map = s.tex[season]; s.sign.material.needsUpdate = true }
      fans.forEach(({ A, s }) => { A.give(foodMesh(MENU[season][s.i].id)); A.play('eat', 0.8) }) }
    lit.emissiveIntensity = 0.25 + night * 1.1
    steam.visible = season !== 'summer'
    for (let i = 0; i < N; i++) { const s = stalls[i % stalls.length], k = (t * 0.3 + i * 0.37) % 1; sp[i * 3] = s.steam.x + 0.1 * Math.sin(i * 3 + t) ; sp[i * 3 + 1] = s.y + 0.6 + k * 0.8; sp[i * 3 + 2] = s.steam.z + 0.1 * Math.cos(i * 2 + t) }
    sg.attributes.position.needsUpdate = true; sm.size = Math.max(3, 0.3 * ppu); sm.opacity = season === 'winter' ? 0.3 : 0.18
    for (const s of stalls) if (Math.random() < dt * 0.025) s.vendor.say([`${MENU[season][s.i].name}——`, MENU[season][s.i].vendor][Math.random() < 0.5 ? 0 : 1])
  }
  return out
}
