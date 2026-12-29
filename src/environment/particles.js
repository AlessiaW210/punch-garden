// 会动的小光点和飘落的东西：
//   萤火虫：天黑以后在花草上面慢慢绕圈、一闪一闪（夏天最多，冬天没有）；白天同一批点变成神树周围很淡的金色光尘。
//   飘落：春天是粉色花瓣，秋天是橙色叶子，冬天是雪，夏天没有。
// 都用 Points。正交相机下点的大小是像素，所以每帧按「一个单位多少像素」换算。
import * as T from 'three'
import { rng, glowTexture } from '../kit/tools.js'
import { COLOR, SEASONS } from '../config/palette.js'
import { LAYOUT } from '../config/layout.js'

const glow = glowTexture(64)

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 32
  const g = c.getContext('2d'), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.55, 'rgba(255,255,255,0.85)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad; g.fillRect(0, 0, 32, 32)
  return new T.CanvasTexture(c)
}

export function makeParticles(spots, treeAt) {
  // 萤火虫比原来稀：神树周围一些，其余散在花坡上
  const draw = rng('particles')
  const group = new T.Group()

  // 萤火虫
  const N = 220
  const home = [], seed = []
  for (let i = 0; i < N; i++) {
    if (i < 60) home.push(new T.Vector3(treeAt.x + (draw() - 0.5) * 9, 1 + draw() * 8, treeAt.z + (draw() - 0.5) * 9))
    else { const s = spots[Math.floor(draw() * spots.length)]; home.push(s.clone().add(new T.Vector3((draw() - 0.5) * 1.6, 0.15 + draw() * 0.9, (draw() - 0.5) * 1.6))) }
    seed.push([draw() * 6.28, 0.3 + draw() * 0.6, 0.2 + draw() * 0.5])
  }
  const fPos = new Float32Array(N * 3), fCol = new Float32Array(N * 3)
  const fGeo = new T.BufferGeometry()
  fGeo.setAttribute('position', new T.BufferAttribute(fPos, 3))
  fGeo.setAttribute('color', new T.BufferAttribute(fCol, 3))
  const fMat = new T.PointsMaterial({ map: glow, size: 0.3, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  group.add(new T.Points(fGeo, fMat))
  const fly = new T.Color(COLOR.firefly), mote = new T.Color(0xffe2a0)

  // 飘落
  const M = 700, R = 45   // 飘落的东西只在看着的地方附近下
  const pPos = new Float32Array(M * 3), pSeed = []
  for (let i = 0; i < M; i++) {
    const a = draw() * Math.PI * 2, r = Math.sqrt(draw()) * R
    pPos.set([Math.cos(a) * r, draw() * 16 - 1, Math.sin(a) * r], i * 3)
    pSeed.push(draw() * 6.28)
  }
  const pGeo = new T.BufferGeometry()
  pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3))
  const pMat = new T.PointsMaterial({ map: softDot(), size: 4, transparent: true, depthWrite: false, opacity: 0.9 })
  const fall = new T.Points(pGeo, pMat)
  fall.frustumCulled = false
  group.add(fall)

  let time = 0
  function update(dt, night, season, pixelsPerUnit, focus) {
    time += dt
    const S = SEASONS[season]
    const flyAmount = S.fireflies * Math.min(1, Math.max(0, (night - 0.25) / 0.5))
    for (let i = 0; i < N; i++) {
      const [ph, sp, r] = seed[i], h = home[i]
      const a = ph + time * sp
      fPos[i * 3] = h.x + Math.cos(a) * r + 0.15 * Math.sin(time * 1.3 + ph * 2)
      fPos[i * 3 + 1] = h.y + 0.2 * Math.sin(time * 0.9 + ph)
      fPos[i * 3 + 2] = h.z + Math.sin(a * 1.3) * r
      const blink = Math.max(0, Math.sin(time * (1.6 + sp) + ph * 3))
      // 白天只留神树周围很淡的光尘
      const day = i < 60 ? 0.18 * (1 - night) : 0
      const k = flyAmount * (0.25 + 0.95 * blink * blink)
      fCol[i * 3] = fly.r * k + mote.r * day
      fCol[i * 3 + 1] = fly.g * k + mote.g * day
      fCol[i * 3 + 2] = fly.b * k + mote.b * day
    }
    fGeo.attributes.position.needsUpdate = true
    fGeo.attributes.color.needsUpdate = true
    fMat.size = 0.42 * pixelsPerUnit

    fall.visible = !!S.fall
    fall.position.set(focus.x, 0, focus.z)
    if (S.fall) {
      pMat.color.set(S.fall.color)
      pMat.size = S.fall.size * Math.min(1.6, pixelsPerUnit / 30)
      const v = S.fall.speed
      for (let i = 0; i < M; i++) {
        let y = pPos[i * 3 + 1] - dt * v * (0.7 + 0.3 * Math.sin(pSeed[i]))
        if (y < -1.5) {
          y += 16
          const ang = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * R
          pPos[i * 3] = Math.cos(ang) * rr; pPos[i * 3 + 2] = Math.sin(ang) * rr
        }
        pPos[i * 3 + 1] = y
        pPos[i * 3] += dt * (0.25 * Math.sin(time * 0.7 + pSeed[i]) + 0.1)
        pPos[i * 3 + 2] += dt * 0.2 * Math.cos(time * 0.5 + pSeed[i] * 1.3)
      }
      pGeo.attributes.position.needsUpdate = true
    }
  }
  return { group, update }
}
