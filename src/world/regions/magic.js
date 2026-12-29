// 神树上的神奇叶子和树门。
// 每片神奇叶子是单独的一组网格，原点在叶柄根上，所以点它的时候能整片从根上长大。
// 叶面上有会发光的叶脉，叶尖上飘着一颗同色的光珠；有的叶子上还放着自己的东西（露珠、野果）。
import * as T from 'three'
import { rng, glowTexture, Batch } from '../../kit/tools.js'
import { COLOR } from '../../config/palette.js'
import { MAGIC_LEAVES, SHAPES } from '../../config/story.js'
import { Weave, swayMaterial } from '../../core/weave.js'
import { leaf } from '../vegetation/banana.js'

const UP = new T.Vector3(0, 1, 0)
const glowMap = glowTexture()

function orb(color, size) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true }))
  s.scale.setScalar(size)
  return s
}

/** 发光的叶脉：中间一条主脉，两边各一排斜着伸向叶边的侧脉。 */
function veins(at, L, color) {
  const W = new Weave()
  const c = new T.Color(color)
  const lift = p => p.addScaledVector(UP, 0.025 * L / 6)
  const main = []
  for (let k = 0; k <= 14; k++) main.push(lift(at(k / 14, 0)))
  W.tube(main, main.map((_, k) => (0.045 - 0.03 * k / 14) * L / 6), 4, () => c, k => [at.sway(k / 14), at.phase])
  for (const side of [-1, 1]) {
    for (let u = 0.12; u < 0.92; u += 0.085) {
      const pts = []
      for (let j = 0; j <= 4; j++) {
        const f = 0.04 + 0.86 * j / 4
        pts.push(lift(at(Math.min(1, u + 0.07 * j / 4), f, side)))
      }
      W.tube(pts, pts.map((_, j) => (0.016 - 0.008 * j / 4) * L / 6), 3, () => c, j => [at.sway(u, j / 4), at.phase])
    }
  }
  return W
}

/**
 * 做神奇叶子。spots 是 bananaPlant 返回的 magic（每个空位的叶柄位置、朝向、长度）。
 * 返回 { leaves: [{ info, group, at, glow }], update(dt, night) }。
 */
export function makeMagicLeaves(scene, grain, spots) {
  const draw = rng('magic-leaves')
  const leaves = []
  for (const info of MAGIC_LEAVES) {
    const spot = spots.find(s => s.slot === info.slot)
    if (!spot) continue
    const shape = SHAPES[info.shape]
    const length = spot.L * shape.grow
    const green = new T.Color(COLOR.leaf).lerp(new T.Color(info.glow), 0.12).getHex()
    const W = new Weave()
    const at = leaf(W, {
      base: new T.Vector3(), az: spot.az, length, width: length * shape.width,
      rise: shape.rise, droop: shape.droop, curl: shape.curl, fold: shape.fold, petiole: shape.petiole,
      tear: 0, age: 0, sway: 0.25, phase: spot.phase, green, draw,
    })
    const group = new T.Group()
    group.position.copy(spot.base)
    const blade = W.mesh(swayMaterial(grain, 'leaf'))
    blade.userData.leaf = info.id
    group.add(blade)

    const veinMat = swayMaterial(grain, 'leaf')
    veinMat.emissive = new T.Color(info.glow)
    veinMat.emissiveIntensity = 0.55
    const veinMesh = veins(at, length, info.glow).mesh(veinMat)
    veinMesh.castShadow = false
    group.add(veinMesh)

    // 叶尖上的光珠
    const tip = orb(info.glow, 0.55 * length / 6)
    tip.position.copy(at(1, 0)).addScaledVector(UP, 0.35 * length / 6)
    group.add(tip)
    const sparks = [tip]

    // 叶子自己的东西
    if (info.id === 'dew') {
      const drop = new T.Mesh(new T.SphereGeometry(0.3 * length / 6, 20, 14), new T.MeshLambertMaterial({
        color: COLOR.dew, transparent: true, opacity: 0.72, emissive: new T.Color(COLOR.dew), emissiveIntensity: 0.25 }))
      drop.scale.y = 0.78
      drop.position.copy(at(0.5, 0)).addScaledVector(UP, 0.2 * length / 6)
      group.add(drop)
    }
    if (info.id === 'fruit') {
      const B = new Batch()
      for (let i = 0; i < 9; i++) {
        const p = at(0.4 + 0.25 * draw(), 0.35 * draw(), draw() < 0.5 ? -1 : 1)
        const r = (0.1 + 0.07 * draw()) * length / 6
        B.puff(new T.Color(COLOR.berries[i % COLOR.berries.length]), p.x, p.y + r * 0.9, p.z, r)
      }
      group.add(B.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))
    }
    if (info.id === 'memory') {
      // 叶面上方飘着几颗粉色的小光，像浮起来的回忆
      for (let i = 0; i < 5; i++) {
        const s = orb(info.glow, 0.28 * length / 6)
        s.position.copy(at(0.3 + 0.13 * i, 0.3 * draw(), i % 2 ? 1 : -1)).addScaledVector(UP, (0.4 + 0.3 * draw()) * length / 6)
        s.userData.bob = draw() * 6
        group.add(s)
        sparks.push(s)
      }
    }

    scene.add(group)
    leaves.push({ info, group, at, sparks, grow: 1, target: 1 })
  }

  let time = 0
  function update(dt, night) {
    time += dt
    for (const L of leaves) {
      L.grow += (L.target - L.grow) * Math.min(1, dt * 2.5)
      L.group.scale.setScalar(L.grow)
      L.sparks.forEach((s, i) => {
        s.material.opacity = (0.45 + 0.55 * night) * (0.75 + 0.25 * Math.sin(time * 1.7 + i * 1.3))
        if (s.userData.bob !== undefined) s.position.y += Math.sin(time * 1.2 + s.userData.bob) * 0.002
      })
    }
  }
  return { leaves, update }
}

/** 树门：假茎根部一扇拱形的小门，门里透出暖光。 */
export function makeTreeDoor(scene, grain, base, radius, turn) {
  const group = new T.Group()
  const dir = new T.Vector3(Math.sin(turn), 0, Math.cos(turn))
  group.position.copy(base).addScaledVector(dir, radius * 0.86)
  group.rotation.y = turn
  const w = 0.3, h = 0.62

  const arch = new T.Shape()
  arch.moveTo(-w, 0); arch.lineTo(-w, h - w); arch.absarc(0, h - w, w, Math.PI, 0, true); arch.lineTo(w, 0); arch.lineTo(-w, 0)
  const light = new T.Mesh(new T.ShapeGeometry(arch, 16), new T.MeshBasicMaterial({ color: COLOR.doorLight }))
  light.position.z = 0.02
  light.userData.door = true
  group.add(light)

  const B = new Batch()
  const frame = new T.Color(COLOR.doorFrame)
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * i / 10
    B.box(frame, Math.cos(a) * (w + 0.04), h - w + Math.sin(a) * (w + 0.04), 0.04, 0.07, 0.11, 0.08, 0, 0, a)
  }
  B.box(frame, -w - 0.04, (h - w) / 2, 0.04, 0.07, h - w, 0.08)
  B.box(frame, w + 0.04, (h - w) / 2, 0.04, 0.07, h - w, 0.08)
  // 门前的三块踏脚石
  for (let i = 0; i < 3; i++) B.rock(new T.Color(COLOR.stone).multiplyScalar(0.9), (i - 1) * 0.12, 0.02, 0.3 + 0.28 * i, 0.13, 0.05, 0.11, i)
  group.add(B.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls')))

  const halo = orb(COLOR.doorLight, 1.1)
  halo.position.set(0, h * 0.5, 0.25)
  group.add(halo)
  scene.add(group)
  return { group, light, update: night => { halo.material.opacity = 0.35 + 0.65 * night } }
}
