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

window.go8 = (season, hour) => { if (g.clock.season !== season) g.clock.jumpToSeason(season); g.clock.setHour(hour); g.step(0.03) }
window.hold = (k, sec) => { dispatchEvent(new KeyboardEvent('keydown', { key: k })); adv(sec); dispatchEvent(new KeyboardEvent('keyup', { key: k })) }
// 凑近看一只鸟
window.look = (kind, d = 2.2, h = 0.3, yaw = 0.9) => { const b = g.birds.all.filter(b => b.kind === kind && b.on !== false).sort((p, q) => Math.hypot(p.x - m.x, p.z - m.z) - Math.hypot(q.x - m.x, q.z - m.z))[0]; if (!b) return 'none'; const c = g.player.camera; c.position.set(b.x + Math.sin(b.a + yaw) * d, b.y + h, b.z + Math.cos(b.a + yaw) * d); c.lookAt(b.x, b.y + 0.1, b.z); c.updateMatrixWorld(); g.grain.seeA.w = 0; g.draw(); return [kind, b.x, b.y, b.z, b.role, b.s].join() }
// 到处乱跑，看会不会穿过石头、树干、墙和猴子
window.bump = async (n = 60) => { const R = (await import('/src/world/terrain/island.js')).ROCKS, W = g.world, out = { tries: 0, rock: 0, wall: 0, mate: 0, bad: [] }; m.setPace(true)
  const T = []; g.herd.small.slice(0, 400).forEach(b => T.push([b.x, b.z, 'mate', b])); R.forEach(r => T.push([r[0], r[2], 'rock'])); const pick = T.filter((_, i) => i % Math.ceil(T.length / n) === 0)
  for (const [x, z, kind, b] of pick) { const a = out.tries * 2.4; const X = b ? b.x : x, Z = b ? b.z : z; put(X + Math.sin(a) * 2.2, Z + Math.cos(a) * 2.2, a + Math.PI, a); if (W.blocked(m.x, m.z)) continue; out.tries++; let mn = 9; dispatchEvent(new KeyboardEvent('keydown', { key: 'w' }))
    for (let t = 0; t < 1.6; t += 0.033) { g.step(0.033); if (W.blocked(m.x, m.z) && !m.swim) { out.wall++; } const d = b ? Math.hypot(m.x - b.x, m.z - b.z) : Math.hypot(m.x - x, m.z - z); mn = Math.min(mn, d) } dispatchEvent(new KeyboardEvent('keyup', { key: 'w' }))
    if (mn < 0.16) { out[kind]++; out.bad.push([kind, x.toFixed(1), z.toFixed(1), mn.toFixed(2), (m.y - W.ground(m.x, m.z)).toFixed(2)].join(' ')) } } m.setPace(false); return JSON.stringify(out) }
