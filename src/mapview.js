// 俯看全岛时怎么移动、转动、放大（第十轮）。像看地图一样：左键拖动是移动，右键拖动是转动，滚轮朝着鼠标指的地方放大；
// 手机上一根手指移动，两根手指放大和转动。WASD 和摇杆也能推着镜头走。摇杆可以拖到屏幕上任何地方，位置会记住。
// 这个文件是自己新写的，转动和缩放的底子用的是 three.js 自带的 OrbitControls。
import * as T from 'three'

export function makeMapView({ camera, controls, stick, ground, playing, dist, onTouch }) {
  const $ = id => document.getElementById(id), pad = $('stick'), bar = $('view'), modeB = $('drag-mode')
  const out = { mode: 'move' }
  controls.enablePan = true; controls.screenSpacePanning = false; controls.zoomToCursor = true
  controls.zoomSpeed = 1.5; controls.panSpeed = 1; controls.rotateSpeed = 0.75; controls.dampingFactor = 0.12
  out.setMode = k => {
    out.mode = k; const move = k === 'move'
    controls.mouseButtons = { LEFT: move ? T.MOUSE.PAN : T.MOUSE.ROTATE, MIDDLE: T.MOUSE.DOLLY, RIGHT: move ? T.MOUSE.ROTATE : T.MOUSE.PAN }
    controls.touches = { ONE: move ? T.TOUCH.PAN : T.TOUCH.ROTATE, TWO: move ? T.TOUCH.DOLLY_ROTATE : T.TOUCH.DOLLY_PAN }
    modeB.textContent = move ? '拖动：移动' : '拖动：转动'; document.body.classList.toggle('turning', !move)
  }
  out.setMode('move')
  modeB.addEventListener('click', () => out.setMode(out.mode === 'move' ? 'turn' : 'move'))
  controls.addEventListener('start', () => onTouch())

  // 键盘和按住不放的按钮
  const keys = new Set(), hold = new Set(), NAV = ['w', 'a', 's', 'd', 'q', 'e', 'r', 'f', '=', '+', '-', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift']
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (playing() || !NAV.includes(k) || e.metaKey || e.ctrlKey || e.altKey || (document.activeElement && document.activeElement.tagName === 'INPUT')) return; keys.add(k); if (k !== 'shift') { onTouch(); e.preventDefault() } })
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); hold.clear() })
  for (const b of bar.querySelectorAll('[data-view]')) {
    const k = b.dataset.view, off = () => hold.delete(k)
    b.addEventListener('pointerdown', e => { hold.add(k); b.setPointerCapture(e.pointerId); if (!playing()) onTouch() }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off)
    b.addEventListener('click', e => { if (e.detail === 0) nudge[k] = 0.25 })      // 用键盘按按钮
  }
  const nudge = {}, f = new T.Vector3(), r = new T.Vector3(), v = new T.Vector3()
  const on = k => { if (nudge[k] > 0) return 1; return hold.has(k) ? 1 : 0 }, key = (...a) => a.some(k => keys.has(k)) ? 1 : 0
  let zv = 0, rv = 0, tv = 0, mx = 0, my = 0
  out.stopTurn = () => { rv = 0; tv = 0 }
  out.update = dt => {
    for (const k in nudge) nudge[k] -= dt
    const zin = on('in') + key('=', '+') - on('out') - key('-')
    zv += (Math.max(-1, Math.min(1, zin)) - zv) * Math.min(1, dt * 12)
    if (playing()) { if (Math.abs(zv) > 0.01) dist(Math.exp(-zv * dt * 1.5)); return }
    // 转
    rv += (on('left') + key('q') - on('right') - key('e') - rv) * Math.min(1, dt * 10)
    if (Math.abs(rv) > 0.005) { v.copy(camera.position).sub(controls.target).applyAxisAngle(T.Object3D.DEFAULT_UP, rv * dt * 1.1); camera.position.copy(controls.target).add(v) }
    // 第十二轮：俯视和平视（按住按钮，或键盘 R、F）：绕着看的那一点上下转，最高转到正上方往下看
    tv += (on('up') + key('r') - on('down') - key('f') - tv) * Math.min(1, dt * 10)
    if (Math.abs(tv) > 0.005) {
      v.copy(camera.position).sub(controls.target)
      const len = v.length(), polar = Math.acos(Math.max(-1, Math.min(1, v.y / len))), az = Math.atan2(v.x, v.z)
      const p = Math.max(controls.minPolarAngle, Math.min(controls.maxPolarAngle, polar - tv * dt * 0.9))
      v.set(Math.sin(p) * Math.sin(az), Math.cos(p), Math.sin(p) * Math.cos(az)).multiplyScalar(len); camera.position.copy(controls.target).add(v); camera.lookAt(controls.target)
    }
    // 走：一秒走过大约大半个画面，放得越大走得越细
    const gx = stick.x + key('d', 'arrowright') - key('a', 'arrowleft'), gy = stick.y + key('w', 'arrowup') - key('s', 'arrowdown'), e = Math.min(1, dt * 9)
    if (stick.x || stick.y) onTouch()
    mx += (gx - mx) * e; my += (gy - my) * e
    camera.getWorldDirection(f)
    if (Math.hypot(mx, my) > 0.004) {
      const s = 13 / camera.zoom * 0.85 * dt * (keys.has('shift') ? 2.2 : 1); r.set(-f.z, 0, f.x).normalize(); v.set(f.x, 0, f.z).normalize().multiplyScalar(my).addScaledVector(r, mx).multiplyScalar(s)
      controls.target.add(v); camera.position.add(v)
    }
    if (Math.abs(zv) > 0.004) { camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, camera.zoom * Math.exp(zv * dt * 1.6))); camera.updateProjectionMatrix() }
    if (!out.free) return
    // 别走出岛外太远
    const R = Math.hypot(controls.target.x, controls.target.z); if (R > 122) { v.set(controls.target.x, 0, controls.target.z).multiplyScalar(122 / R - 1); controls.target.add(v); camera.position.add(v) }
    // 转动的中心落在你正看着的地面上：沿着视线挪，画面本身不动
    if (f.y < -0.18) { const k = (ground(controls.target.x, controls.target.z) + 0.6 - controls.target.y) / f.y * Math.min(1, dt * 5); v.copy(f).multiplyScalar(Math.max(-12, Math.min(12, k))); controls.target.add(v); camera.position.add(v) }
  }

  // 摇杆：抓着上面的小把手拖到顺手的地方。走路和看全岛各记一个位置；双击把手回到原处
  const grip = $('stick-grip'), spot = () => 'punch-stick-' + (playing() ? 'walk' : 'map')
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
  function place() {
    const p = read(spot()); if (!p) { pad.style.left = pad.style.top = pad.style.right = pad.style.bottom = ''; return }
    const w = pad.offsetWidth || 116, x = Math.max(6, Math.min(innerWidth - w - 6, p[0] * innerWidth - w / 2)), y = Math.max(30, Math.min(innerHeight - w - 6, p[1] * innerHeight - w / 2))
    Object.assign(pad.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' })
  }
  let held = null
  grip.addEventListener('pointerdown', e => { const b = pad.getBoundingClientRect(); held = [e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2]; grip.setPointerCapture(e.pointerId); e.stopPropagation(); e.preventDefault() })
  grip.addEventListener('pointermove', e => { if (!held) return; e.stopPropagation(); try { localStorage.setItem(spot(), JSON.stringify([(e.clientX - held[0]) / innerWidth, (e.clientY - held[1]) / innerHeight])) } catch {} place() })
  const let_ = e => { held = null; e.stopPropagation() }
  grip.addEventListener('pointerup', let_); grip.addEventListener('pointercancel', let_)
  grip.addEventListener('dblclick', () => { try { localStorage.removeItem(spot()) } catch {} place() })
  addEventListener('resize', place); new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ['class'] }); place()
  return out
}
