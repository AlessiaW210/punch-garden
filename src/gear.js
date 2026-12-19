// Punch 的行头（第九轮）：下水自动穿上橙色的救生衣，也可以换成小黄鸭泳圈；潜水的时候穿潜水服、戴面镜和呼吸管、背小气瓶、套脚蹼，
// 奥兰戴一个圆圆的透明头盔跟着。下雨的时候，Punch 举一片香蕉叶，给自己和奥兰挡雨。
// 救生衣和潜水服是从 Punch 自己的身体表面往外撑出来的一层，骨头怎么动它就怎么动，不会穿帮。这个文件是自己新写的。
import * as T from 'three'
import { Kit, G, shade } from './houses.js'

const lambert = o => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, ...o })
/** 把身体某几根骨头管的那一块皮复制出来，往外撑 off，颜色由 paint 决定。 */
function shell(mesh, bones, off, paint, mat) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, names = mesh.skeleton.bones.map(b => b.name), own = []
  for (let i = 0; i < P.count; i++) { let w = 0, b = 0; for (let k = 0; k < 4; k++) { const q = SW.getComponent(i, k); if (q > w) { w = q; b = SI.getComponent(i, k) } } own.push(names[b]) }
  const idx = [], I = g.index, n = I ? I.count : P.count, at = k => I ? I.getX(k) : k
  for (let t = 0; t < n; t += 3) { const a = at(t), b = at(t + 1), c = at(t + 2); if ([a, b, c].every(i => bones.test(own[i]))) idx.push(a, b, c) }
  if (!idx.length) return null
  const pos = new Float32Array(P.count * 3), col = new Float32Array(P.count * 3), c = new T.Color()
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); pos.set([x + N.getX(i) * off, y + N.getY(i) * off, z + N.getZ(i) * off], i * 3); c.set(paint(x, y, z, own[i])); col.set([c.r, c.g, c.b], i * 3) }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(pos, 3)); q.setAttribute('normal', N); q.setAttribute('color', new T.BufferAttribute(col, 3)); q.setAttribute('skinIndex', SI); q.setAttribute('skinWeight', SW); q.setIndex(idx)
  const m = new T.SkinnedMesh(q, mat); m.bind(mesh.skeleton, mesh.bindMatrix); m.frustumCulled = false; m.castShadow = true; m.visible = false; mesh.parent.add(m); m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale)
  return m
}

export function makeGear({ scene, friends, me, bits }) {
  const S = friends.state, sets = { vest: [], dive: [], ring: [], leaf: [] }
  let ready = false, dry = 0, bubble = 0, leafK = 0
  const put = (set, mesh, parent) => { if (!mesh) return null; mesh.visible = false; if (parent) parent.add(mesh); sets[set].push(mesh); return mesh }
  function build() {
    const root = S.punch.root, skins = []; root.traverse(o => { if (o.isSkinnedMesh) skins.push(o) })
    const box = new T.Box3(); for (const s of skins) { s.geometry.computeBoundingBox(); box.union(s.geometry.boundingBox) }
    const tall = box.max.y - box.min.y, yy = y => (y - box.min.y) / tall
    for (const s of skins.slice()) {
      // 救生衣：亮橙色，胸前两道反光带，中间一条拉链
      put('vest', shell(s, /^(spine|hips)$/, 0.034, (x, y, z) => { const h = yy(y); return Math.abs(x) < 0.012 && z > 0 ? 0x2a3a4a : (h > 0.4 && h < 0.435) || (h > 0.5 && h < 0.535) ? 0xf6f8fa : 0xff7420 }, lambert({ emissive: 0x401400 })))
      // 潜水服：深蓝，两侧和袖口亮色条
      put('dive', shell(s, /^(spine|hips|thigh|shin|upperarm|forearm|neck)/, 0.011, (x, y, z, b) => /forearm|shin/.test(b) ? (Math.abs(Math.sin(y * 34)) > 0.86 ? 0x3ae0d0 : 0x1c3a6a) : Math.abs(x) > 0.105 && /spine|hips/.test(b) ? 0x2ac8c8 : Math.abs(x) < 0.01 && z > 0 ? 0xdfe8f0 : 0x1a2f5a, lambert()))
    }
    const bone = n => root.getObjectByName(n), mat = lambert()
    {  // 面镜、呼吸管
      const K = new Kit(); K.put(new T.TorusGeometry(0.118, 0.022, 8, 24), 0xff8a2a, 0, 0.13, 0.155, 1, 0.66, 1); K.put(new T.TorusGeometry(0.2, 0.012, 6, 28), 0x2a3040, 0, 0.13, 0, 1, 1, 1, 0, Math.PI / 2)
      let p = [0.1, 0.02, 0.2]; for (const q of [[0.18, 0.02, 0.16], [0.225, 0.06, 0.07], [0.235, 0.2, 0.02], [0.23, 0.4, -0.02]]) { K.beam(0xffd23a, p, q, 0.018); p = q } K.beam(0xff5a3a, p, [0.228, 0.47, -0.03], 0.021)
      put('dive', K.mesh(mat), bone('head'))
      const glass = new T.Mesh(new T.CircleGeometry(0.115, 24).scale(1, 0.66, 1), new T.MeshPhongMaterial({ color: 0x8fe4ff, transparent: true, opacity: 0.34, shininess: 120, specular: 0xffffff })); glass.position.set(0, 0.13, 0.168); put('dive', glass, bone('head'))
    }
    { const K = new Kit(); K.put(G.cyl, 0xffc828, 0, 0.08, -0.2, 0.062, 0.2, 0.062); K.put(G.ball, 0xffc828, 0, 0.18, -0.2, 0.062); K.put(G.cyl8, 0x3a4050, 0, 0.25, -0.2, 0.022, 0.05, 0.022); K.put(G.box, 0x2a3040, 0, 0.08, -0.14, 0.1, 0.16, 0.03); put('dive', K.mesh(mat), bone('spine')) }
    // 小黄鸭泳圈：套在腰上
    { const K = new Kit(), n = 16; for (let i = 0; i < n; i++) K.put(new T.TorusGeometry(0.265, 0.095, 10, 3, Math.PI * 2 / n), i % 4 < 2 ? 0xffd93a : 0xfff0a0, 0, 0.36, 0, 1, 1, 1, i / n * Math.PI * 2, Math.PI / 2); K.put(G.ball, 0xffd93a, 0, 0.5, 0.37, 0.1); K.put(G.ball, 0xffd93a, 0, 0.42, 0.34, 0.08); K.put(G.ball, 0xf58a2a, 0, 0.48, 0.48, 0.05, 0.018, 0.045); for (const s of [-1, 1]) { K.put(G.ball, 0x1a1512, s * 0.05, 0.54, 0.45, 0.016); K.put(G.ball, 0xffe670, s * 0.33, 0.42, 0, 0.05, 0.06, 0.13) } K.put(G.cone, 0xffd93a, 0, 0.45, -0.38, 0.06, 0.14, 0.05, 0, -0.7); put('ring', K.mesh(mat), friends.group) }
    // 奥兰的圆头盔
    { const m = new T.Mesh(new T.SphereGeometry(0.3, 24, 18), new T.MeshPhongMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.22, shininess: 140, specular: 0xffffff, depthWrite: false })); const b = new T.Box3().setFromObject(S.oran.root); m.position.y = 0.62; put('dive', m, S.oran.root) }
    // 香蕉叶伞：一根叶柄，一大片中间有脉、边上裂开几道的叶子
    {
      const P = [], C = [], I = [], n = 22, c = new T.Color(), v = (x, y, z, k) => { P.push(x, y, z); c.set(0x5fae3a).multiplyScalar(k); C.push(c.r, c.g, c.b); return P.length / 3 - 1 }
      for (let i = 0; i <= n; i++) { const t = i / n, z = (t - 0.42) * 1.75, w = 0.46 * Math.sin(Math.min(1, t * 1.08 + 0.05) * Math.PI) ** 0.6, y = 1.38 - (z - 0.05) ** 2 * 0.42, cut = i % 5 === 4 ? 0.72 : 1; for (const s of [-1, -0.5, 0, 0.5, 1]) v(s * w * (Math.abs(s) === 1 ? cut : 1), y - Math.abs(s) ** 1.6 * 0.14, z, s === 0 ? 1.5 : (i % 2 ? 0.94 : 1.06) * (1 - 0.1 * Math.abs(s))) }
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; I.push(a, a + 5, a + 6, a, a + 6, a + 1) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals()
      const L = new T.Group(), leaf = new T.Mesh(g, lambert({ emissive: 0x16300a })), K = new Kit(); let p = [0.24, 0.3, 0.16]; for (const q of [[0.25, 0.7, 0.1], [0.2, 1.05, -0.06], [0.08, 1.24, -0.3], [0, 1.27, -0.6]]) { K.beam(0x8ac04a, p, q, 0.016); p = q }
      leaf.castShadow = true; L.add(leaf, K.mesh(mat)); put('leaf', L, friends.group)
    }
    ready = true
  }
  const W = new T.Vector3()
  function update(dt, rain, night) {
    if (!ready) { if (S.punch && S.oran) build(); else return }
    // 下水就穿上（默认救生衣），上岸过几秒自己收起来
    if (me.on && me.swim) { dry = 0; if (!me.gear) me.gear = me.gearWant || 'vest' }
    else if (me.gear && !me.keepGear) { dry += dt; if (dry > 4 || !me.on) { me.gear = null; dry = 0 } }
    const now = me.on ? me.gear : null
    for (const k of ['vest', 'dive', 'ring']) for (const m of sets[k]) m.visible = now === k
    const calm = !S.control ? !['flying', 'leaf'].includes(S.where) : S.where !== 'flying' && !me.swim && !me.air && !me.climbing && !me.act && me.clip !== 'run'
    leafK += ((rain > 0.25 && calm ? 1 : 0) - leafK) * Math.min(1, dt * 5)
    for (const m of sets.leaf) { m.visible = leafK > 0.03; m.scale.setScalar(Math.max(0.001, leafK)); m.rotation.z = 0.04 * Math.sin(performance.now() / 500) }
    // 水下吐泡泡
    if (me.diving && (bubble -= dt) < 0) { bubble = 0.5 + Math.random() * 0.9; out.puff = true }
  }
  const out = { update, sets, take: () => { const p = out.puff; out.puff = false; return p } }
  return out
}
