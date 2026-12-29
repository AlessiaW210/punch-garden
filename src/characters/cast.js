// 会演戏的猴子（第七轮，2026-12-18）：把 Blender 里做的几只日本猕猴复制出来，给别的文件用。
//   hire(kind, { x, z, turn, scale }) 请来一只，返回它的「演员卡」：play(动作)、give(手里拿的东西)、wear(头上戴的)、
//   say(话) 头顶冒一句话、tail(开) 用一条长尾巴把怀里的小猴子卷住。
// 真的日本猕猴尾巴很短；花园里的大猴子抱着小猴子时，尾巴会长出来绕小猴子一圈，怕它摔着。
// 这个文件是自己新写的。
import * as T from 'three'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { loadModel } from '../core/models.js'
import { makeLife } from './life.js'

export const BODY = 0.52        // 和 Punch 一样的缩放
const KINDS = ['macaque-dad', 'macaque-mum', 'macaque-kid']
const FUR = { 'macaque-dad': 0x8a7a68, 'macaque-mum': 0x9c8e7e, 'macaque-kid': 0x948676 }
const STANDING = new Set(['stand', 'walk', 'walk4', 'run', 'wave', 'cheer', 'hold', 'stir', 'throw', 'feed', 'refuse', 'stomp', 'carry', 'drag', 'stand_hug'])
export { STANDING }
const turnGap = d => ((d % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI

/** 一条长尾巴：从屁股后面出来，贴着地绕到身前，把怀里的小家伙卷住，尾尖翘起来一点。坐标是猴子自己的（缩放前）。 */
function tailGeometry(big) {
  const pts = []
  for (let k = 0; k <= 26; k++) {
    const t = k / 26, a = Math.PI + t * Math.PI * 1.95
    const r = big * (0.3 + 0.05 * Math.sin(t * 3))
    pts.push(new T.Vector3(Math.sin(a) * r, big * (0.07 + 0.13 * t + 0.1 * Math.max(0, t - 0.85) * 6 * 0.5), Math.cos(a) * r * 1.08 + big * 0.14 * Math.sin(t * Math.PI)))
  }
  const curve = new T.CatmullRomCurve3(pts)
  const g = new T.TubeGeometry(curve, 60, big * 0.042, 8, false)
  // 越到尾尖越细
  const p = g.attributes.position, ring = 9
  for (let i = 0; i <= 60; i++) {
    const c = curve.getPointAt(i / 60), k = 1 - 0.45 * (i / 60)
    for (let j = 0; j < ring; j++) { const v = i * ring + j; p.setXYZ(v, c.x + (p.getX(v) - c.x) * k, c.y + (p.getY(v) - c.y) * k, c.z + (p.getZ(v) - c.z) * k) }
  }
  g.computeVertexNormals()
  return g
}

export function makeCast(scene, bubbles) {
  const group = new T.Group()
  scene.add(group)
  const actors = []
  let models = null
  const waiting = []
  Promise.all(KINDS.map(k => loadModel(k))).then(gl => {
    models = Object.fromEntries(KINDS.map((k, i) => [k, gl[i]]))
    for (const f of waiting) f()
    waiting.length = 0
  }).catch(e => console.error('猕猴没有载入', e))
  const tails = {}

  function hire(kind, o = {}) {
    const A = {
      kind, kid: kind === 'macaque-kid', name: o.name || '', x: o.x || 0, y: o.y || 0, z: o.z || 0, turn: o.turn || 0, pitch: 0,
      scale: o.scale || 1, shown: true, clip: 'sit', rate: 1, root: null, ready: false, held: null,
      homeTurn: o.turn || 0, size: 0,
    }
    let mixer = null, clips = null, current = null, tailMesh = null, wantTail = false, life = null
    const groundAt = (x, z, y) => env.world.ground(x, z, y + 0.3)
    // 想看的东西：Punch 在附近就常常看他（这个世界是为他建的，大家都喜欢他），偶尔看看身边别的猴子
    const seenP = new T.Vector3(), seenO = new T.Vector3()
    const lookAt = () => {
      const out = []
      const p = env.punch && env.punch()
      if (p) { const d = Math.hypot(p.x - A.x, p.z - A.z); if (d < 7) { seenP.copy(p); out.push({ p: seenP, w: d < 3 ? 3 : 1.4, tilt: 0.15 }) } }
      if (A.near && A.near.root && A.near.root.visible) { A.near.root.getWorldPosition(seenO); seenO.y += A.near.tall() * 0.8; out.push({ p: seenO, w: 0.8 }) }
      return out
    }
    const later = []          // 模型还没来的时候先记着
    const when = f => A.ready ? f() : later.push(f)
    // 第十二轮：动作来回切（跑、走、跑、走……）会让模型一抽一抽地抖。换动作后至少放 0.3 秒才换下一个；
    //   换回一个还没淡出完的动作时接着它原来的那一刻放，不从随机的一刻重新开始
    let since = 9, pending = false
    function apply() {
      if (current && current.getClip().name === A.clip) { current.timeScale = A.rate; pending = false; return }
      if (current && since < 0.3) { pending = true; return }
      const c = clips[A.clip] || clips.sit
      const next = mixer.clipAction(c), live = next.isRunning() && next.getEffectiveWeight() > 0.01
      if (!live) { next.reset(); next.time = Math.random() * c.duration }
      next.play()
      next.timeScale = A.rate
      if (current) current.crossFadeTo(next, 0.3, false)
      current = next; since = 0; pending = false
    }
    A.play = (name, rate = 1) => { A.clip = name; A.rate = rate; if (A.ready) apply() }
    A.bone = name => A.root && A.root.getObjectByName(name)
    A.give = mesh => when(() => {
      if (A.held) A.held.removeFromParent()
      A.held = mesh
      if (mesh) { A.bone('handR').add(mesh); mesh.position.set(0, A.kind === 'macaque-kid' ? 0.07 : 0.1, 0.02); mesh.scale.setScalar(1 / (A.scale * BODY)) }
    })
    A.wear = (mesh, y = 0) => when(() => { A.bone('head').add(mesh); mesh.position.y += y })
    A.tail = on => {
      wantTail = on
      when(() => {
        if (wantTail && !tailMesh) {
          const big = A.kind === 'macaque-dad' ? 1.7 : A.kind === 'macaque-mum' ? 1.5 : 1.2
          tails[A.kind] ||= tailGeometry(big)
          tailMesh = new T.Mesh(tails[A.kind], new T.MeshLambertMaterial({ color: FUR[A.kind] }))
          tailMesh.castShadow = true
          A.root.add(tailMesh)
        }
        if (tailMesh) tailMesh.visible = wantTail
      })
    }
    A.tall = () => (A.kind === 'macaque-dad' ? 1.7 : A.kind === 'macaque-mum' ? 1.5 : 1.2) * A.scale * BODY
    A.say = (text, sec = 2.6) => bubbles.say(A, text, sec)
    A.face = (x, z, dt, rate = 5) => { A.turn += turnGap(Math.atan2(x - A.x, z - A.z) - A.turn) * Math.min(1, dt * rate) }
    /** 往 (x, z) 走一步；到了返回 true。 */
    A.go = (x, z, speed, dt) => {
      const dx = x - A.x, dz = z - A.z, d = Math.hypot(dx, dz)
      if (d < 0.06) return true
      const s = Math.min(d, speed * dt)
      A.x += dx / d * s; A.z += dz / d * s
      A.turn += turnGap(Math.atan2(dx, dz) - A.turn) * Math.min(1, dt * 8)
      return false
    }
    A.tick = (dt, focus, reach) => {
      if (!A.ready) return
      // 第十轮：不再一闪就没了。要走的等你看不见了再走，来的从小长到大；远处的也多画一段
      const far = Math.abs(A.x - focus.x) + Math.abs(A.z - focus.z), near = far < reach + (A.root.visible ? 12 : 0)
      const want = near && (A.shown || (A.size > 0.5 && far < 30 && env.seen(A))) ? 1 : 0
      A.size = env.seen(A) ? A.size + Math.sign(want - A.size) * Math.min(Math.abs(want - A.size), dt * 2.5) : want
      A.root.visible = A.size > 0.01
      if (!A.root.visible) return
      A.root.scale.setScalar(BODY * A.scale * A.size)
      // 走到墙里、桌子里就退回刚才站的地方；站在斜坡上按高的那一侧算，腿不插进土里
      let y = A.y, grounded = false
      if (env.world && A.roams && !A.lap && !A.guided) {
        if (env.world.blocked(A.x, A.z)) { if (A.fx !== undefined) { A.x = A.fx; A.z = A.fz } } else { A.fx = A.x; A.fz = A.z }
      }
      if (env.world && !A.lap && !A.deep && Math.abs(A.y - env.world.ground(A.x, A.z, A.y + 0.3)) < 0.12) { grounded = true; const r = 0.1 * A.scale * (A.kid ? 1 : 1.4); let up = A.y; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const g = env.world.ground(A.x + a, A.z + b, A.y + 0.3); if (g - A.y < 0.25) up = Math.max(up, g) } y = A.y + (up - A.y) * 0.75 }
      A.root.position.set(A.x, y, A.z)
      A.root.rotation.set(A.pitch, A.turn, 0, 'YXZ')
      if (tailMesh && tailMesh.visible) tailMesh.rotation.y = 0.05 * Math.sin(performance.now() / 700)
      since += dt; if (pending && since >= 0.3) apply()
      // 第十三轮：动作交给生命感那一层更新（步幅、呼吸、视线、尾巴、脚贴地）；离得远的只放动作
      life.update(dt, { near: far < 16, clip: A.clip, sleeping: A.clip === 'sleep', grounded: grounded && STANDING.has(A.clip), ground: groundAt, interest: lookAt })
    }
    const build = () => {
      const g = models[kind]
      A.root = cloneSkinned(g.scene)
      A.root.traverse(m => { if (m.isMesh) { m.material = new T.MeshLambertMaterial({ vertexColors: true }); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false } })
      A.root.scale.setScalar(BODY * A.scale)
      group.add(A.root)
      mixer = new T.AnimationMixer(A.root)
      clips = Object.fromEntries(g.animations.map(c => [c.name, c]))
      life = makeLife(A.root, mixer, clips, { seed: actors.indexOf(A) * 97 + 13, breath: A.kid ? 0.6 : 0.4 })
      A.life = life
      A.ready = true
      apply()
      later.forEach(f => f())
    }
    if (models) build(); else waiting.push(build)
    actors.push(A)
    return A
  }
  const env = { world: null, seen: () => true, punch: null }     // main.js 填：脚下的世界、镜头看不看得见、Punch 的头在哪
  let turnN = 0
  function update(dt, focus, reach) {
    // 每帧给三只猴子找一找身边最近的同伴（看一眼用）
    for (let k = 0; k < 3 && actors.length; k++) {
      const A = actors[turnN++ % actors.length]; let best = null, bd = 16
      if (A.ready && A.root.visible) for (const B of actors) { if (B === A || !B.ready || !B.root.visible) continue; const d = (B.x - A.x) ** 2 + (B.z - A.z) ** 2; if (d < bd && d > 0.04) { bd = d; best = B } }
      A.near = best
    }
    for (const a of actors) a.tick(dt, focus, reach)
  }
  return { group, hire, actors, update, env }
}
export { turnGap }
