// 开发用：一次载入、停住自动循环。自己新写的。
await new Promise(r => { const t = setInterval(() => { if (window.__garden && __garden.friends.state.ready) { clearInterval(t); r() } }, 200) })
await import('/tools/dev/dev.js?' + Date.now())
await new Promise(r => setTimeout(r, 1200))
window.m = __garden.me; window.g = __garden
window.requestAnimationFrame = () => 0
g.weather.set('fair')
window.go = (name, yo = 0, p = 0.3, d = 3.4) => trip(g.acts.trips.findIndex(t => t[0] === name), yo, p, d)
// 俯看
window.over = (x, z, zoom, yaw = 0.6, pitch = 0.9) => { if (m.on) m.leave(); const c = g.controls, y = g.world.ground(x, z, 1e9); c.autoRotate = false; c.target.set(x, y, z); g.camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(400).add(c.target); g.camera.zoom = zoom; g.camera.updateProjectionMatrix(); for (let i = 0; i < 4; i++) g.step(.03); g.draw() }
window.play = () => { if (!m.on) g.startPlay() }
window.ready2 = true
