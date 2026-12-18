// Punch 的同类（第五轮，2026-12-18）：几家日本猕猴。模型在 Blender 里用和 Punch 同一套做法做出来（blender/friends.py），
// 大猴子身子大、头相对小、毛色深一点、脸更红：猴爸爸、猴妈妈、小猴子。
// 它们住在几个地方，各过各的：
//   抱抱雪坡的温泉：一家泡在热水里，只露出肩膀和红脸，眯着眼；
//   花果山群猴玩耍的草坪边：一家坐着互相理毛，小猴子跑来跑去；
//   美食天地和野果园附近：四脚着地慢慢溜达，走一会儿坐下来看看，再走。
// 这个文件是自己新写的。
import * as T from 'three'
import { loadModel } from './models.js'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { rng } from './kit/tools.js'
import { PLACES, HUAGUO } from './layout.js'
import { walkY } from './routes.js'
import { islandY } from './island.js'

// 场地里的地面是平的（比起伏的草地高一点），在场地里就站在场地面上
function groundY(x, z) {
  for (const p of PLACES) if (Math.hypot(x - p.x, z - p.z) < p.size) return islandY(p.x, p.z) + 0.16
  return walkY(x, z)
}

const SCALE = 0.52            // 和 Punch 一样的缩放：模型里 Punch 高 1.0，花园里约 0.52

function placeAt(id, u, v) {
  const p = PLACES.find(q => q.id === id)
  return { x: p.x + Math.cos(p.turn) * u + Math.sin(p.turn) * v, z: p.z - Math.sin(p.turn) * u + Math.cos(p.turn) * v }
}

// 每一家：住在哪里、多大范围里走动、有谁；bath 是泡温泉的
function families() {
  const spring = placeAt('snow', -4.9, -0.87)
  const lawn = { x: HUAGUO.play.x + HUAGUO.dir.x * 4, z: HUAGUO.play.z + HUAGUO.dir.z * 4 }
  return [
    { home: spring, r: 0.7, bath: true, who: ['macaque-dad', 'macaque-mum', 'macaque-kid'] },
    { home: lawn, r: 2.5, who: ['macaque-dad', 'macaque-mum', 'macaque-kid', 'macaque-kid'] },
    { home: placeAt('food', -7.6, 3.4), r: 2.2, who: ['macaque-mum', 'macaque-kid'] },
    { home: placeAt('orchard', -5.5, -3.0), r: 2.4, who: ['macaque-dad', 'macaque-kid', 'macaque-kid'] },
    { home: placeAt('village-east', 0, -10.6), r: 2.5, who: ['macaque-mum', 'macaque-kid'] },
  ]
}

export function makeTroop(scene) {
  const draw = rng('troop')
  const group = new T.Group()
  scene.add(group)
  const members = []
  const files = ['macaque-dad', 'macaque-mum', 'macaque-kid']
  Promise.all(files.map(f => loadModel(f))).then(gl => {
    const models = Object.fromEntries(files.map((f, i) => [f, gl[i]]))
    for (const fam of families()) {
      fam.who.forEach((kind, k) => {
        const g = models[kind]
        const root = cloneSkinned(g.scene)
        root.traverse(o => { if (o.isMesh) { o.material = new T.MeshLambertMaterial({ vertexColors: true }); o.castShadow = true; o.frustumCulled = false } })
        root.scale.setScalar(SCALE)
        group.add(root)
        const mixer = new T.AnimationMixer(root)
        const clips = Object.fromEntries(g.animations.map(c => [c.name, c]))
        let current = null
        const play = (name, speed = 1) => {
          if (current && current.getClip().name === name) { current.timeScale = speed; return }
          const next = mixer.clipAction(clips[name]).reset().play()
          next.timeScale = speed
          next.time = draw() * clips[name].duration
          if (current) current.crossFadeTo(next, 0.5, false)
          current = next
        }
        const a = k / fam.who.length * Math.PI * 2 + draw()
        const m = {
          root, mixer, play, fam, kid: kind === 'macaque-kid',
          x: fam.home.x + Math.cos(a) * fam.r * 0.6, z: fam.home.z + Math.sin(a) * fam.r * 0.6,
          turn: Math.atan2(fam.home.x - (fam.home.x + Math.cos(a)), fam.home.z - (fam.home.z + Math.sin(a))),
          state: 'sit', wait: 2 + draw() * 8, to: null,
        }
        if (fam.bath) { m.x = fam.home.x + Math.cos(a) * 0.55; m.z = fam.home.z + Math.sin(a) * 0.55; m.turn = Math.atan2(fam.home.x - m.x, fam.home.z - m.z) }
        members.push(m)
      })
    }
  }).catch(e => console.error('猕猴一家没有载入', e))

  function update(dt, night) {
    for (const m of members) {
      if (m.fam.bath) {
        // 泡在温泉里：坐着往下沉，只露出肩膀和头，偶尔抬头看看天
        m.play(night > 0.5 || (m.wait % 20) < 12 ? 'sit' : 'look_up', 0.6)
        m.wait += dt
        m.root.position.set(m.x, groundY(m.x, m.z) - 0.1, m.z)
        m.root.rotation.y = m.turn
        m.mixer.update(dt)
        continue
      }
      m.wait -= dt
      if (m.state === 'walk') {
        const dx = m.to.x - m.x, dz = m.to.z - m.z, d = Math.hypot(dx, dz)
        const sp = m.kid ? 0.32 : 0.22
        if (d < 0.05) { m.state = draw() < 0.5 ? 'groom' : 'sit'; m.wait = 5 + draw() * 10 }
        else {
          m.x += dx / d * Math.min(d, sp * dt); m.z += dz / d * Math.min(d, sp * dt)
          let g = Math.atan2(dx, dz) - m.turn
          g = ((g % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI
          m.turn += g * Math.min(1, dt * 4)
        }
        m.play(m.kid && draw() < 0.002 ? 'walk' : 'walk4', m.kid ? 1.6 : 1.1)
      } else {
        m.play(night > 0.6 && !m.kid ? 'sleep' : m.state === 'groom' ? 'groom' : 'sit')
        if (m.wait <= 0 && night < 0.6) {
          const a = draw() * Math.PI * 2, r = Math.sqrt(draw()) * m.fam.r
          m.to = { x: m.fam.home.x + Math.cos(a) * r, z: m.fam.home.z + Math.sin(a) * r }
          m.state = 'walk'
        }
      }
      m.root.position.set(m.x, groundY(m.x, m.z), m.z)
      m.root.rotation.y = m.turn
      m.mixer.update(dt)
    }
  }
  return { group, update, members }
}
