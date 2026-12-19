// 名字牌：浮在地方和山头上空的小牌子，用画布写字。拉近拉远都一样大，拉得太远时淡掉，免得满屏都是字。
// 第四轮（2026-12-18）改得小而精致：半透明的奶白小胶囊，细细的金线描边，两头各一颗小金点，底下一个小尖角指着地方；
// 副标题单独一张，拉近了才出来；有些牌子（二十八宿的名字）只在夜里出来。
// 这个文件是自己新写的。
import * as T from 'three'

const FONT = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif'

function texture(text, { sub = false, main = false } = {}) {
  const k = 3, font = (sub ? 15 : 22) * k
  const c = document.createElement('canvas'), g = c.getContext('2d')
  g.font = `${sub ? 400 : 500} ${font}px ${FONT}`
  const tw = g.measureText(text).width
  const padX = (sub ? 10 : 18) * k, dot = sub ? 0 : 9 * k
  const pillH = font * 1.55, tail = sub ? 0 : 6 * k
  const W = Math.ceil(tw + padX * 2 + dot * 2), H = Math.ceil(pillH + tail + 4 * k)
  c.width = W; c.height = H
  const x0 = 2 * k, y0 = 2 * k, w = W - 4 * k, h = pillH - 2 * k, r = h / 2
  // 柔和的底影
  g.shadowColor = 'rgba(80, 50, 20, 0.25)'; g.shadowBlur = 4 * k; g.shadowOffsetY = 1 * k
  g.fillStyle = sub ? 'rgba(255, 250, 240, 0.72)' : 'rgba(255, 249, 236, 0.86)'
  g.beginPath(); g.roundRect(x0, y0, w, h, r); g.fill()
  if (tail) { g.beginPath(); g.moveTo(W / 2 - tail, y0 + h - 1); g.lineTo(W / 2, y0 + h + tail); g.lineTo(W / 2 + tail, y0 + h - 1); g.fill() }
  g.shadowColor = 'transparent'
  if (!sub) {
    // 细金边；大地方的牌子多一道更淡的内边
    g.strokeStyle = 'rgba(196, 150, 80, 0.85)'; g.lineWidth = 1.2 * k
    g.beginPath(); g.roundRect(x0 + 1.5 * k, y0 + 1.5 * k, w - 3 * k, h - 3 * k, r - 1.5 * k); g.stroke()
    if (main) {
      g.strokeStyle = 'rgba(196, 150, 80, 0.4)'; g.lineWidth = 0.8 * k
      g.beginPath(); g.roundRect(x0 + 4 * k, y0 + 4 * k, w - 8 * k, h - 8 * k, r - 4 * k); g.stroke()
    }
    // 两头的小金点
    g.fillStyle = 'rgba(206, 160, 80, 0.95)'
    for (const x of [x0 + padX * 0.75, x0 + w - padX * 0.75]) { g.beginPath(); g.arc(x, y0 + h / 2, 2.2 * k, 0, Math.PI * 2); g.fill() }
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `${sub ? 400 : 500} ${font}px ${FONT}`
  g.fillStyle = sub ? '#8a6a46' : '#5e4026'
  g.fillText(text, W / 2, y0 + h / 2 + 1 * k)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return { tex, aspect: W / H }
}

export function makeLabels() {
  const group = new T.Group()
  const list = [], off = new Set()
  function sprite(tex, at, cy) {
    const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })
    const s = new T.Sprite(mat)
    s.position.copy(at)
    s.center.set(0.5, cy)
    s.renderOrder = 10
    group.add(s)
    return s
  }
  function add(text, sub, at, opts = {}) {
    const a = texture(text, { main: opts.main })
    const s = sprite(a.tex, at, 0)
    let subS = null, subAspect = 1
    if (sub) { const b = texture(sub, { sub: true }); subS = sprite(b.tex, at, 1.08); subAspect = b.aspect }
    list.push({ s, aspect: a.aspect, subS, subAspect, size: opts.size ?? 1, near: opts.near ?? 0.18, far: opts.far ?? 6, subNear: opts.subNear ?? 1.4, night: !!opts.night, group: opts.group || null })
  }
  // 正交相机下，精灵的大小是世界单位；除以缩放，屏幕上就一样大
  const eye = new T.Vector3()
  // view 是第三人称的透视相机：牌子只在附近出来，小小的，远近一样大；近的地方名字才显
  function update(zoom, night = 0, view = null) {
    for (const l of list) {
      if (view) {
        const d = eye.copy(l.s.position).sub(view.position).length(), far = l.group === 'mansions' ? 150 : l.size > 1 ? 34 : l.size > 0.8 ? 60 : 9
        const hide = (l.night && night < 0.5) || (l.group && off.has(l.group))
        const f = hide ? 0 : 0.9 * Math.min(1, Math.max(0, (far - d) / (far * 0.3))) * Math.min(1, Math.max(0, (d - 2.2) / 1.5)), k = d * (l.group === 'mansions' ? 0.027 * l.size / 0.8 : 0.034)
        l.s.scale.set(k * l.aspect, k, 1); l.s.material.opacity = f; l.s.visible = f > 0.02
        if (l.subS) l.subS.visible = false
        continue
      }
      const h = l.size / zoom
      l.s.scale.set(h * l.aspect, h, 1)
      let fade = Math.min(1, Math.max(0, (zoom - l.near) / (l.near * 0.6))) * Math.min(1, Math.max(0, (l.far - zoom) / 1.5))
      if (l.night) fade *= Math.min(1, Math.max(0, (night - 0.4) / 0.3))
      if (l.group && off.has(l.group)) fade = 0
      l.s.material.opacity = fade
      l.s.visible = fade > 0.02
      if (l.subS) {
        const f2 = fade * Math.min(1, Math.max(0, (zoom - l.subNear) / (l.subNear * 0.4)))
        l.subS.scale.set(h * 0.62 * l.subAspect, h * 0.62, 1)
        l.subS.material.opacity = f2
        l.subS.visible = f2 > 0.02
      }
    }
  }
  // 一组牌子可以一起开关（观星台的二十八宿名字）
  function setGroup(name, on) { if (on) off.delete(name); else off.add(name) }
  return { group, add, update, setGroup }
}
