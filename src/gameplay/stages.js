// 能和 Punch 一起玩的几个地方的布景和演员（第七轮，2026-12-18）：
//   美食天地：四个灶台后面各站一位戴厨师帽的大厨，灶前两位食客；
//   学堂：门前的露天课堂，黑板、小书桌、老师和小同学，前排正中那张桌子是留给 Punch 和奥兰两个人的；
//   秋千乐园：三只小猴子，Punch 的玩伴，捉迷藏也找它们；
//   水帘洞：水帘前的深潭上搭一块大石台，摆着鲜果宴和一坛坛百果酿，长辈、妈妈和小猴子围着坐；踏石从草坪接过来；
//   冬天的田边：一堆火，长辈带着小猴子围炉，讲丰年。
// 这个文件是自己新写的。
import * as T from 'three'
import { Kit, G, shade } from '../world/architecture/houses.js'
import { HUAGUO, FIELDS, pathDist, riverDist, lakeDist, placeDist } from '../config/layout.js'
import { islandY, mountainH } from '../world/terrain/island.js'
import { spotIn } from './world.js'
import { fruit } from '../characters/troop.js'
import { glowTexture } from '../kit/tools.js'

const pick = a => a[Math.floor(Math.random() * a.length)]
const TAU = Math.PI * 2

function chefHat() {
  const K = new Kit()
  K.put(G.cyl, 0xffffff, 0, 0.06, 0, 0.2, 0.12, 0.2)
  for (let i = 0; i < 5; i++) K.put(G.ball, 0xffffff, Math.sin(i / 5 * TAU) * 0.11, 0.19, Math.cos(i / 5 * TAU) * 0.11, 0.14, 0.12, 0.14)
  K.put(G.ball, 0xffffff, 0, 0.24, 0, 0.14)
  return K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))
}
export function strawHat() {
  const K = new Kit()
  K.put(G.cone, 0xd8b860, 0, 0.05, 0, 0.42, 0.2, 0.42)
  K.put(G.cyl, 0xc8a450, 0, -0.04, 0, 0.44, 0.02, 0.44)
  return K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))
}
function glasses() {
  const K = new Kit()
  for (const x of [-0.075, 0.075]) K.put(new T.TorusGeometry(0.055, 0.008, 6, 20), 0x5a3a22, x, 0, 0)
  K.put(G.box, 0x5a3a22, 0, 0, 0, 0.04, 0.01, 0.01)
  return K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))
}
function beard(color = 0xf4f0e8) {
  const K = new Kit()
  for (let i = 0; i < 7; i++) K.put(G.cone, shade(color, 0.94 + 0.02 * i), (i - 3) * 0.035, -0.06 - (3 - Math.abs(i - 3)) * 0.02, 0, 0.03, 0.13 + (3 - Math.abs(i - 3)) * 0.035, 0.03, 0, Math.PI)
  return K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))
}
export function ladle() { const K = new Kit(); K.put(G.cyl8, 0x8a6a4a, 0, 0.1, 0, 0.012, 0.3, 0.012); K.put(G.ball, 0xb8b0a0, 0, -0.06, 0, 0.04, 0.03, 0.04); return K.mesh(new T.MeshLambertMaterial({ vertexColors: true })) }
export function cup() {
  const K = new Kit()
  K.put(G.cyl, 0xb8864e, 0, 0, 0, 0.05, 0.08, 0.05); K.put(G.cyl, 0xe06a7a, 0, 0.042, 0, 0.043, 0.005, 0.043)
  return K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))
}
export const DISHES = [
  { kind: 'grill', a: -2.75, name: '炭火烤串', cook: '火要小，串要勤翻。', serve: '刚烤好的，小心烫！', taste: ['好香！', '外面脆脆的，里面软软的。', '嘴巴冒烟啦！'], make: () => { const K = new Kit(); K.put(G.cyl8, 0xd8c8a0, 0, 0.06, 0, 0.006, 0.26, 0.006); [0xb8582e, 0xd8a040, 0x8ac04a, 0xc8402e].forEach((c, i) => K.put(G.box, c, 0, 0.04 + i * 0.045, 0, 0.045, 0.036, 0.045)); return K } },
  { kind: 'oven', a: -2.2, name: '砖炉烤饼', cook: '听，饼在炉子里噼啪响。', serve: '第一张饼，给 Punch。', taste: ['好烫好烫……好吃！', '有麦子的味道。', '掰一半给奥兰。'], make: () => { const K = new Kit(); K.put(G.cyl, 0xe0a850, 0, 0.02, 0, 0.1, 0.025, 0.1); for (let i = 0; i < 6; i++) K.put(G.ball, 0xfff0c0, Math.sin(i) * 0.06, 0.036, Math.cos(i * 2) * 0.06, 0.01); return K } },
  { kind: 'wok', a: -1.62, name: '大锅小炒', cook: '大火，颠锅，哗——', serve: '来，一勺锅底香。', taste: ['锅气！', '绿的也好吃。', '还要一碗！'], make: () => { const K = new Kit(); K.put(G.dome, 0xf6f0e4, 0, 0.05, 0, 0.08, -0.07, 0.08);[0xf2c84a, 0x6ac04a, 0xe8603a, 0xf2c84a].forEach((c, i) => K.put(G.ball, c, Math.sin(i * 1.6) * 0.035, 0.06, Math.cos(i * 1.6) * 0.035, 0.03)); return K } },
  { kind: 'steamer', a: 2.45, name: '竹笼蒸点心', cook: '盖子别揭，再等一小会儿。', serve: '桃子包，照你的脸捏的。', taste: ['软乎乎的！', '咬到豆沙了！', '这个像我。'], make: () => { const K = new Kit(); K.put(G.ball, 0xffe8e0, 0, 0.03, 0, 0.065, 0.06, 0.065); K.put(G.ball, 0xf6a0a8, 0, 0.075, 0, 0.03, 0.025, 0.03); K.put(G.cone, 0x7ab04a, 0.05, 0.01, 0, 0.03, 0.04, 0.02); return K } },
]
export const mesh = K => K.mesh(new T.MeshLambertMaterial({ vertexColors: true }))

export function makeStages({ scene, grain, cast, world, mountains, treeSpots }) {
  const group = new T.Group()
  scene.add(group)
  const S = new Kit(), Glow = new Kit()
  const ticks = []
  const out = { group }

  // ---------------- 美食天地的大厨 ----------------
  out.stalls = DISHES.map((d, i) => {
    const u = Math.sin(d.a) * 7.5, v = Math.cos(d.a) * 7.5, c = spotIn('food', u, v, d.a + Math.PI)
    const f = [Math.sin(c.turn), Math.cos(c.turn)], s = [Math.cos(c.turn), -Math.sin(c.turn)]
    const at = (x, z) => ({ x: c.x + s[0] * x + f[0] * z, z: c.z + s[1] * x + f[1] * z })
    const [bx, bz] = [[-0.35, -1.05], [-1.3, -0.75], [-0.35, -1.05], [0.02, -1.05]][i], back = at(bx, bz), up = 0.56   // 站在小木箱上，客人才看得见
    const chef = cast.hire(i % 2 ? 'macaque-mum' : 'macaque-dad', { ...back, turn: c.turn })
    const hat = chefHat(); hat.scale.setScalar(1.25); chef.wear(hat, (i % 2 ? 1.5 : 1.7) * 0.2)
    chef.give(ladle()); chef.play('stir', 0.9 + i * 0.1)
    const y0 = Math.max(world.ground(back.x, back.z), islandY(back.x, back.z))
    chef.y = y0 + up
    S.frame = new T.Matrix4().compose(new T.Vector3(back.x, y0, back.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), c.turn), new T.Vector3(1, 1, 1))
    S.put(G.box, 0xa8763e, 0, up / 2 - 0.05, 0, 0.56, up + 0.1, 0.5); S.put(G.box, 0xc8945a, 0, up - 0.015, 0, 0.6, 0.04, 0.54)
    S.frame = new T.Matrix4()
    return { ...d, chef, seat: { ...at(0, 1.02), turn: c.turn + Math.PI }, front: at(0.55, 1.1), turn: c.turn, center: c }
  })
  // 两位食客，坐在灶台前慢慢吃
  out.diners = [[0, -0.62], [2, 0.62]].map(([k, x]) => {
    const st = out.stalls[k], c = st.center, f = [Math.sin(c.turn), Math.cos(c.turn)], s = [Math.cos(c.turn), -Math.sin(c.turn)]
    const A = cast.hire(k ? 'macaque-mum' : 'macaque-kid', { x: c.x + s[0] * x * 1.5 + f[0] * 1.05, z: c.z + s[1] * x * 1.5 + f[1] * 1.05, turn: c.turn + Math.PI })
    A.y = world.ground(A.x, A.z); A.play('eat'); A.give(mesh(st.make())); return A
  })

  // ---------------- 学堂门前的露天课堂 ----------------
  {
    const at = (u, v, f = 0) => spotIn('village-east', u, v, f)
    const y = world.ground(at(-4, 1.5).x, at(-4, 1.5).z)
    const put = (u, v, f) => { const p = at(u, v, f); S.frame = new T.Matrix4().compose(new T.Vector3(p.x, y, p.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.turn), new T.Vector3(1, 1, 1)) }
    // 一块草席，黑板立在学堂门边
    put(-4, 1.3, 0); S.put(G.box, 0xd8c08a, 0, 0.012, 0, 3.9, 0.024, 2.6); for (let i = 0; i < 9; i++) S.put(G.box, 0xc8ac72, -1.8 + i * 0.45, 0.026, 0, 0.02, 0.006, 2.6)
    put(-3.55, 2.85, Math.PI)
    S.put(G.box, 0x7a5434, 0, 0.62, 0, 1.5, 0.86, 0.05); S.put(G.box, 0x2f5040, 0, 0.62, 0.03, 1.38, 0.74, 0.02)
    for (const x of [-0.6, 0.6]) S.put(G.box, 0x7a5434, x, 0.25, -0.06, 0.06, 0.5, 0.06)
    // 黑板上画的：香蕉 + 香蕉 = ？
    const banana = (x, yy) => { for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; S.put(G.ball, 0xf6d84a, x + Math.sin(a) * 0.13, yy + 0.1 - Math.cos(a) * 0.13, 0.045, 0.035, 0.03, 0.012) } }
    banana(-0.45, 0.66); banana(0.02, 0.66)
    S.put(G.box, 0xffffff, -0.21, 0.66, 0.045, 0.1, 0.018, 0.01); S.put(G.box, 0xffffff, -0.21, 0.66, 0.045, 0.018, 0.1, 0.01)
    for (const d of [0.03, -0.03]) S.put(G.box, 0xffffff, 0.27, 0.66 + d, 0.045, 0.1, 0.016, 0.01)
    // 三横两排小书桌，前排正中那张宽一点：两个人坐
    const desks = [[-5.15, 1.55, 0.5], [-4, 1.55, 0.86], [-2.85, 1.55, 0.5], [-4.6, 0.6, 0.5], [-3.4, 0.6, 0.5]]
    for (const [u, v, w] of desks) {
      put(u, v, 0)
      S.put(G.box, 0xc8945a, 0, 0.2, 0.02, w, 0.03, 0.26)
      for (const x of [-1, 1]) S.put(G.box, 0xa8763e, x * (w / 2 - 0.04), 0.1, 0.02, 0.03, 0.2, 0.22)
      S.put(G.box, 0xf6f0e0, 0, 0.22, 0.02, 0.16, 0.012, 0.12); S.put(G.box, [0xe8604a, 0x4f9fe0, 0xf2c84a][Math.floor((u + 9) * 3) % 3], 0.12, 0.225, 0.02, 0.1, 0.02, 0.08, 0.3)
    }
    S.frame = new T.Matrix4()
    const tp = at(-4.9, 2.55, Math.PI)
    const teacher = cast.hire('macaque-mum', { ...tp }); teacher.y = y; teacher.play('stand')
    const g = glasses(); teacher.wear(g); g.position.set(0, 0.17, 0.31); g.scale.setScalar(1.25)
    const pupils = [[-5.15, 1.55], [-2.85, 1.55], [-4.6, 0.6], [-3.4, 0.6]].map(([u, v], i) => {
      const p = at(u, v - 0.32, 0); const A = cast.hire('macaque-kid', { ...p, scale: 0.84 }); A.y = y; A.play('sit'); A.name = ['大毛', '豆豆', '花花', '小不点'][i]; return A
    })
    out.school = { teacher, pupils, y, seat: at(-4.2, 1.23, 0), oran: at(-3.78, 1.23, 0), gate: at(-4, -0.4), center: at(-4, 1.4), busy: false, shot: at(-4, 1.4).turn }
    let clock = 3
    out.school.update = (dt, hour) => {
      const open = hour > 7 && hour < 17.5
      for (const a of [teacher, ...pupils]) a.shown = open
      if (!open || out.school.busy) return
      clock -= dt
      if (clock > 0) return
      clock = 5 + Math.random() * 4
      if (Math.random() < 0.55) { teacher.play('wave'); teacher.say(pick(['一根香蕉加一根香蕉——', '跟我念：桃——子——', '坐直，尾巴放好。', '今天讲月亮为什么跟着我们走。'])) }
      else { const p = pick(pupils); p.play(pick(['wave', 'cheer'])); p.say(pick(['两根！', '我知道我知道！', '老师，他拽我尾巴！', '吃掉就没有了！'])); setTimeout(() => p.play('sit'), 2200) }
      setTimeout(() => { if (!out.school.busy) teacher.play('stand') }, 2400)
    }
  }

  // ---------------- 秋千乐园的三个玩伴 ----------------
  {
    const at = (u, v, f = 0) => spotIn('swing', u, v, f)
    const home = at(0, 0.2)
    const kids = ['小林', '石榴', '豆包'].map((name, i) => { const a = i / 3 * TAU; const A = cast.hire('macaque-kid', { x: home.x + Math.sin(a) * 0.9, z: home.z + Math.cos(a) * 0.9, turn: a + Math.PI, scale: 0.86 + i * 0.05, name }); A.y = world.ground(A.x, A.z); return A })
    // 能躲的地方：滑梯屋后面、秋千树后面、木马后面、攀爬网后面、跷跷板旁边
    const hides = [at(3.6, -5.4), at(-3.8, 5.0), at(5.7, 4.9), at(-6.6, -1.6), at(-3.4, -5.2), at(6.4, -2.2)]
    out.park = { kids, home, hides, busy: false, night: false }
    let play = null
    function* chase() {
      const [a, b, c] = [...kids].sort(() => Math.random() - 0.5)
      a.say(pick(['来追我！', '我是大王！', '谁最慢谁是小狗！']))
      let t = 0, ang = Math.random() * TAU
      c.play('cheer')
      while (t < 7) {
        const dt = yield; t += dt; ang += dt * 1.25
        a.go(home.x + Math.sin(ang) * 1.7, home.z + Math.cos(ang) * 1.7, 2.2, dt); b.go(home.x + Math.sin(ang - 0.45) * 1.7, home.z + Math.cos(ang - 0.45) * 1.7, 2.2, dt)
        a.play('run', 2.2); b.play('run', 2.2); c.face(a.x, a.z, dt)
      }
      t = 0
      b.say('抓住你了！')
      while (t < 4) {
        const dt = yield; t += dt
        const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2
        const an = t * 1.2; a.x = mx + Math.sin(an) * 0.17; a.z = mz + Math.cos(an) * 0.17; b.x = mx - Math.sin(an) * 0.17; b.z = mz - Math.cos(an) * 0.17
        a.face(b.x, b.z, dt, 14); b.face(a.x, a.z, dt, 14); a.play('wrestle', 1.5); b.play('wrestle', 1.3)
      }
      a.play('sprawl'); a.say('哈哈哈哈哈'); b.play('cheer')
      t = 0; while (t < 2.5) t += yield
      a.play('cheer'); a.say(pick(['再来！', '这次不算！']))
      t = 0; while (t < 2) t += yield
      for (const k of kids) k.play('sit')
      t = 0; while (t < 3 + Math.random() * 4) t += yield
    }
    ticks.push((dt, night) => {
      const P = out.park
      P.night = night > 0.8
      for (const k of kids) { k.roams = true; k.shown = !P.night; if (!P.up) k.y = world.ground(k.x, k.z, k.y + 0.3) }
      if (P.busy) { play = null; return }
      play ||= chase()
      if (play.next(dt).done) play = null
    })
  }

  // ---------------- 水帘洞前的大石台 ----------------
  {
    const H = HUAGUO, d = H.dir, side = { x: d.z, z: -d.x }, pool = mountains.pool
    const top = pool.level + 0.24, R = 2.85
    const at = (u, v) => ({ x: H.cliff.x + side.x * u + d.x * v, z: H.cliff.z + side.z * u + d.z * v })
    const c = at(0, 4.3), face = Math.atan2(d.x, d.z)
    const frame = (u, v, turn = face) => { const p = at(u, v); const m = new T.Matrix4().compose(new T.Vector3(p.x, top, p.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turn), new T.Vector3(1, 1, 1)); S.frame = m; Glow.frame = m }
    // 石台：一大块平平的天然石头，边上厚厚的青苔和几丛小草
    frame(0, 4.3)
    S.put(G.cyl, 0xb0a084, 0, -0.35, 0, R, 0.7, R * 0.98); S.put(G.cyl, 0xc2b294, 0, -0.005, 0, R * 0.965, 0.03, R * 0.945)
    for (let k = 0; k < 34; k++) {
      const a = k / 34 * TAU + Math.sin(k * 5) * 0.06, r = R * (0.98 + 0.04 * Math.sin(k * 3))
      S.put(G.ball, k % 3 ? 0x9a8a70 : 0xa89878, Math.sin(a) * r, -0.2, Math.cos(a) * r, 0.34 + 0.08 * Math.sin(k * 7), 0.26, 0.3, a)
      if (k % 2) S.put(G.ball, k % 4 === 1 ? 0x6f9a44 : 0x86b050, Math.sin(a) * (r - 0.04), -0.0, Math.cos(a) * (r - 0.04), 0.26, 0.05, 0.16, a)
    }
    // 矮石桌：一整块树根做的长桌，铺着芭蕉叶，堆着桃子、荔枝、葡萄、香蕉
    S.put(G.cyl, 0x9a6a3e, 0, 0.13, 0, 0.86, 0.06, 0.52); S.put(G.cyl, 0x7a5230, 0, 0.05, 0, 0.3, 0.14, 0.24)
    for (const x of [-0.4, 0.05, 0.46]) S.put(G.ball, 0x5a9a3e, x, 0.165, 0, 0.26, 0.012, 0.36, x)
    const heap = (x, z, color, n, r) => { for (let k = 0; k < n; k++) { const lay = k < n * 0.6 ? 0 : k < n * 0.9 ? 1 : 2, m = [Math.ceil(n * 0.6), Math.ceil(n * 0.3), 1][lay], a = k / m * TAU + lay; S.put(G.ball, shade(color, 0.9 + 0.2 * ((k * 7) % 5) / 5), x + Math.sin(a) * r * (2 - lay) * 0.85, 0.18 + r * (0.7 + lay * 1.3), z + Math.cos(a) * r * (2 - lay) * 0.85, r) } }
    heap(-0.42, 0.04, 0xf49a90, 12, 0.062); heap(0.02, -0.1, 0xd8404a, 14, 0.04); heap(0.42, 0.1, 0x7a4a9a, 18, 0.032); heap(0.08, 0.2, 0xf2a83a, 8, 0.045)
    for (let k = 0; k < 5; k++) S.put(G.ball, 0xf6d84a, 0.62 + Math.sin(k * 0.5 - 1) * 0.09, 0.2 + k * 0.006, -0.12 + Math.cos(k * 0.5 - 1) * 0.12, 0.028, 0.026, 0.075, k * 0.5 - 1)
    // 百果酿：几只贴着红纸的酒坛，旁边一排竹杯
    const jar = (x, z, s) => { S.put(G.ball, 0x8a4e2e, x, 0.2 * s, z, 0.19 * s, 0.21 * s, 0.19 * s); S.put(G.cyl, 0x7a4226, x, 0.39 * s, z, 0.1 * s, 0.07 * s, 0.1 * s); S.put(G.ball, 0xd8323a, x, 0.44 * s, z, 0.12 * s, 0.06 * s, 0.12 * s); S.put(G.box, 0xd8323a, x, 0.2 * s, z + 0.185 * s, 0.14 * s, 0.14 * s, 0.02, 0, 0, Math.PI / 4) }
    jar(1.75, -1.1, 1.25); jar(1.3, -1.45, 1); jar(2.1, -0.55, 0.95); jar(1.62, -0.62, 0.7)
    for (let k = 0; k < 4; k++) S.put(G.cyl, 0xb8c060, -0.7 + k * 0.1, 0.19, 0.3 - k * 0.03, 0.035, 0.06, 0.035)
    // 四根竹竿挑着红灯笼，围着石台；地上一张张草垫
    for (const a of [0.75, -0.75, 2.5, -2.5]) {
      const x = Math.sin(a) * (R - 0.25), z = Math.cos(a) * (R - 0.25)
      S.put(G.cyl8, 0x8aa050, x, 0.8, z, 0.025, 1.6, 0.025); S.beam(0x8aa050, [x, 1.55, z], [x * 0.84, 1.62, z * 0.84], 0.018)
      Glow.put(G.ball, 0xff5a3a, x * 0.84, 1.42, z * 0.84, 0.13, 0.15, 0.13); S.put(G.cyl, 0xe8c15a, x * 0.84, 1.57, z * 0.84, 0.06, 0.03, 0.06); S.put(G.cyl, 0xe8c15a, x * 0.84, 1.27, z * 0.84, 0.05, 0.03, 0.05)
    }
    for (const a of [-2.2, -1.25, -0.3, 0.65, 1.9, 3.0]) { S.put(G.cyl, 0xd8b868, Math.sin(a) * 1.35, 0.018, Math.cos(a) * 1.2, 0.3, 0.035, 0.3); S.put(G.cyl, 0xc8a450, Math.sin(a) * 1.35, 0.03, Math.cos(a) * 1.2, 0.2, 0.03, 0.2) }
    world.decks.push({ x: c.x, z: c.z, r: R, top: top + 0.01 })
    // 踏石：从石台一步一块接到草坪
    for (let k = 0; k < 14; k++) {
      const t = k / 13, p = at(R + 0.35 + t * 5.0, 4.4 + t * 2.6 + 0.12 * Math.sin(k * 2))
      const y = Math.max(top - 0.05, islandY(p.x, p.z) + 0.06)
      S.frame = new T.Matrix4(); S.put(G.cyl, k % 2 ? 0xb8a888 : 0xa89878, p.x, y - 0.2, p.z, 0.36, 0.4, 0.33, k); S.put(G.cyl, 0xc2b294, p.x, y, p.z, 0.33, 0.02, 0.3, k)
      world.decks.push({ x: p.x, z: p.z, r: 0.42, top: y + 0.01 })
    }
    const seat = a => ({ x: c.x + Math.sin(face + a) * 1.35, z: c.z + Math.cos(face + a) * 1.28, turn: face + a + Math.PI })
    const elder = cast.hire('macaque-dad', { ...seat(-2.2) }); const b = beard(); elder.wear(b); b.position.set(0, 0.02, 0.33); b.scale.setScalar(1.3)
    const mum = cast.hire('macaque-mum', { ...seat(-1.25) }), dad = cast.hire('macaque-dad', { ...seat(1.9) })
    const baby = cast.hire('macaque-kid', { ...seat(-1.25), scale: 0.6 }), kid = cast.hire('macaque-kid', { ...seat(3.0) }), kid2 = cast.hire('macaque-kid', { ...seat(-0.3), scale: 0.9 })
    for (const a of [elder, mum, dad, baby, kid, kid2]) a.y = top
    elder.play('sit'); mum.play('hold'); mum.tail(true); baby.play('look_up'); dad.play('drink', 0.5); dad.give(cup()); kid.play('eat'); kid.give(fruit(0xf49a90, 0.055)); kid2.play('sit')
    const F = 0.17 * 1.5 * 0.52 + 0.02
    baby.x = mum.x + Math.sin(mum.turn) * F; baby.z = mum.z + Math.cos(mum.turn) * F; baby.y = top + 0.075; baby.turn = mum.turn + 0.35
    out.feast = { center: { ...c, y: top }, elder, mum, dad, kid, kid2, baby, seat: seat(0.65), top, face, R, shore: at(R + 5.6, 7.2), busy: false, frame: { at } }
    // 小的挑最红的果子塞进长辈嘴里
    let play = null
    const homeOf = seat(-0.3)
    function* treat() {
      const red = fruit(); kid2.give(red); kid2.say('找到了，最红的这颗！')
      const tx = elder.x + Math.sin(elder.turn + 0.5) * 0.5, tz = elder.z + Math.cos(elder.turn + 0.5) * 0.5
      const way = [[c.x + Math.sin(face - 1.25) * 0.98, c.z + Math.cos(face - 1.25) * 0.98], [tx, tz]]
      for (const [x, z] of way) while (!kid2.go(x, z, 0.8, yield)) kid2.play('run', 1.6)
      elder.play('look_up'); kid2.play('feed'); kid2.say('爷爷，啊——')
      let t = 0; while (t < 2) { const dt = yield; t += dt; kid2.face(elder.x, elder.z, dt) }
      kid2.give(null); elder.play('eat')
      t = 0; while (t < 1.5) t += yield
      elder.say(pick(['甜到心里去了。', '哎，牙没了，心还在，甜！', '留给 Punch 一颗。']))
      t = 0; while (t < 2.5) t += yield
      elder.play('groom'); kid2.say('♥')
      t = 0; while (t < 2) t += yield
      for (const [x, z] of [way[0], [homeOf.x, homeOf.z]]) while (!kid2.go(x, z, 0.8, yield)) kid2.play('run', 1.5)
      kid2.turn = homeOf.turn; kid2.play('eat'); elder.play('sit')
      t = 0; while (t < 9 + Math.random() * 8) t += yield
    }
    ticks.push(dt => {
      if (out.feast.busy) { if (play) { play.return(); play = null; kid2.give(null); kid2.x = homeOf.x; kid2.z = homeOf.z; kid2.turn = homeOf.turn } return }
      play ||= treat()
      if (play.next(dt).done) play = null
      if (Math.random() < dt * 0.03) dad.say(pick(['这坛酿了三个秋天。', '干！', '风一来，酒就香了。']))
      if (Math.random() < dt * 0.02) mum.say(pick(['尾巴卷着呢，掉不下去。', '听，水声像不像下雨？']))
    })
    out.cup = cup
  }

  // ---------------- 冬天田边的围炉 ----------------
  {
    const F0 = FIELDS.map(F => ({ F, d: Math.hypot(F.x, F.z) })).sort((a, b) => a.d - b.d)[0].F
    let best = null
    for (let k = 0; k < 600 && !best; k++) {
      const a = k * 2.399, r = 8 + k * 0.03, x = F0.x + Math.sin(a) * r, z = F0.z + Math.cos(a) * r
      if (pathDist(x, z) > 2.6 && riverDist(x, z) > 4 && lakeDist(x, z).d > 3 && placeDist(x, z).d > 3 && mountainH(x, z) < 0.3 && Math.hypot(x, z) > 18 && treeSpots.every(t => Math.hypot(t.x - x, t.z - z) > 3.4) && !world.blocked(x, z)) best = { x, z }
    }
    best ||= { x: F0.x, z: F0.z + 6 }
    const y = islandY(best.x, best.z), g = new T.Group(); group.add(g)
    const K = new Kit(), W = new Kit()
    // 石头围着的火塘、几根木头、一口吊着的小锅、埋在灰里的红薯
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; K.put(G.ball, 0x8a8274, best.x + Math.sin(a) * 0.36, y + 0.05, best.z + Math.cos(a) * 0.36, 0.1, 0.08, 0.1) }
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; K.beam(0x5a3a22, [best.x + Math.sin(a) * 0.26, y + 0.04, best.z + Math.cos(a) * 0.26], [best.x - Math.sin(a) * 0.04, y + 0.2, best.z - Math.cos(a) * 0.04], 0.035) }
    for (const a of [0.4, 2.2, 4.4]) K.put(G.ball, 0x9a4a5a, best.x + Math.sin(a) * 0.27, y + 0.05, best.z + Math.cos(a) * 0.27, 0.07, 0.04, 0.045, a)
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3; K.beam(0x7a5434, [best.x + Math.sin(a) * 0.5, y, best.z + Math.cos(a) * 0.5], [best.x, y + 1.05, best.z], 0.022) }
    K.put(G.ball, 0x3a3634, best.x, y + 0.56, best.z, 0.15, 0.12, 0.15); K.beam(0x3a3634, [best.x, y + 0.66, best.z], [best.x, y + 1.0, best.z], 0.008)
    for (const a of [0.2, 1.5, 2.9, 4.3]) K.put(G.cyl, 0xd8b868, best.x + Math.sin(a) * 1.05, y + 0.05, best.z + Math.cos(a) * 1.05, 0.32, 0.1, 0.32)
    g.add(K.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'leaf')))
    const flames = []
    for (let k = 0; k < 6; k++) { const f = new T.Mesh(new T.ConeGeometry(0.1, 0.42, 7), new T.MeshBasicMaterial({ color: [0xffc04a, 0xff8a2a, 0xffe08a][k % 3], transparent: true, opacity: 0.9 })); f.position.set(best.x + Math.sin(k) * 0.09, y + 0.26, best.z + Math.cos(k * 1.7) * 0.09); g.add(f); flames.push(f) }
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: 0xff9a4a, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending })); halo.position.set(best.x, y + 0.4, best.z); halo.scale.setScalar(3.4); g.add(halo)
    const pool = new T.Mesh(new T.CircleGeometry(2.6, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glowTexture(), color: 0xffa050, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 })); pool.position.set(best.x, y + 0.07, best.z); g.add(pool)
    const sit = a => ({ x: best.x + Math.sin(a) * 1.05, z: best.z + Math.cos(a) * 1.05, turn: a + Math.PI })
    const elder = cast.hire('macaque-dad', sit(0.2)), granny = cast.hire('macaque-mum', sit(1.5)), kid = cast.hire('macaque-kid', { ...sit(4.3), scale: 0.9 }), babe = cast.hire('macaque-kid', { ...sit(1.5), scale: 0.6 })
    elder.wear(strawHat(), 0.36); const b2 = beard(); elder.wear(b2); b2.position.set(0, 0.02, 0.33); b2.scale.setScalar(1.3)
    for (const a of [elder, granny, kid, babe]) a.y = y + 0.08
    elder.play('sit'); granny.play('hold'); granny.tail(true); kid.play('eat'); kid.give(fruit(0xb05a4a, 0.05)); babe.play('sleep')
    babe.x = granny.x + Math.sin(granny.turn) * 0.153; babe.z = granny.z + Math.cos(granny.turn) * 0.153; babe.y = y + 0.155; babe.turn = granny.turn + 0.35
    out.hearth = { ...best, y, elder, granny, kid, babe, seat: sit(2.9), shown: false, busy: false }
    ticks.push((dt, night, season, t) => {
      const on = season === 'winter'
      out.hearth.shown = g.visible = on
      for (const a of [elder, granny, kid, babe]) a.shown = on
      if (!on) return
      flames.forEach((f, k) => { const s = 0.75 + 0.35 * Math.sin(t * (7 + k) + k * 2); f.scale.set(0.8 + 0.2 * Math.sin(t * 9 + k), s, 0.8); f.position.y = y + 0.1 + 0.2 * s; f.rotation.y = t + k })
      halo.material.opacity = 0.35 + 0.06 * Math.sin(t * 8) + 0.25 * night; pool.material.opacity = 0.35 + 0.3 * night + 0.05 * Math.sin(t * 9)
      if (!out.hearth.busy && Math.random() < dt * 0.05) pick([elder, granny]).say(pick(['雪厚，麦子睡得香。', '瑞雪兆丰年呐。', '今年的稻子，谷仓都装不下。', '红薯好了没？']))
    })
  }

  group.add(S.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'leaf')))
  const glowMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xff7a4a, emissiveIntensity: 0.35 })
  const lit = Glow.mesh(glowMat); lit.castShadow = false; group.add(lit)
  let t = 0
  out.update = (dt, night, season, hour) => { t += dt; glowMat.emissiveIntensity = 0.3 + night * 0.9; for (const f of ticks) f(dt, night, season, t); out.school.update(dt, hour) }
  return out
}
