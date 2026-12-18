// 开发时在浏览器里手动推进画面用的小工具，不在网页里引用。自己新写的。
const g = window.__garden, m = g.me
g.clock.speed = 0
window.adv = (s, dt = 0.033) => { for (let t = 0; t < s; t += dt) g.step(dt); g.draw() }
window.put = (x, z, turn = 0, yaw, pitch = 0.3, dist = 3.1) => { if (m.act) m.stop(); m.x = x; m.z = z; m.y = g.world.ground(x, z); m.turn = turn; g.player.cam.yaw = yaw ?? turn + Math.PI; g.player.cam.pitch = pitch; g.player.cam.dist = dist; adv(0.6) }
window.trip = (i, yo = 0, p = 0.3, d = 3.4) => { const e = g.acts.trips[i][1]; put(e.x, e.z, e.turn, e.turn + Math.PI + yo, p, d); adv(1.5); return JSON.stringify([g.acts.trips[i][0], g.acts.offers().map(a => a.label)]) }
// 开始一件事；碰到提问自动选 pick 里的第几个
window.doit = label => { const a = g.acts.offers().find(a => a.label.includes(label)); if (!a) return 'no ' + label + ' in ' + g.acts.offers().map(a => a.label); a.run(); return 'ok' }
window.asks = []
window.until = (max, picks = []) => { let t = 0; const el = document.getElementById('ask'); while (t < max && m.act) { g.step(0.033); t += 0.033; if (el.classList.contains('open')) { asks.push(el.querySelector('p')?.textContent); const n = picks.length ? picks.shift() : 0; el.querySelectorAll('button')[n].click() } } g.draw(); return JSON.stringify({ t: +t.toFixed(1), act: !!m.act, x: +m.x.toFixed(2), y: +m.y.toFixed(2), z: +m.z.toFixed(2), asks }) }
if (!m.on) g.startPlay()
