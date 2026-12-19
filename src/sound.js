// 四季的声音（第十轮重写）。全部用浏览器自带的 WebAudio 现场合成，没有声音文件。默认关着，点开才响。
//   春：融雪汇进溪流，水又急又响；冰面裂开，「咔嚓」一声带着回响；滴水、鸟鸣清脆；柳条轻轻摩擦；微雨绵绵。
//   夏：清早鸟叫，上午起蝉鸣一浪一浪，正午热浪里干草和枝叶「哔剥」微响；阵雨、暴雨打在叶子和屋檐上，远处低低的滚雷，风卷树冠哗啦啦；
//       雨后池塘的蛙声此起彼伏成一片；夜里蟋蟀，底下一层低沉的白噪音。
//   秋：风紧一阵松一阵，枯叶贴着地面沙沙地滚，踩上去脆脆的；芦苇成片刷响；大雁和鹤一路叫着飞过；早秋还有几声虫，越往后越稀。
//   冬：雪像吸音棉，把高的声音都吃掉，脚步闷闷的；湖冰收缩，「嗡」的一声滑下去；冻裂的树枝偶尔炸响；山脊上的风打哨，屋子之间有穿堂风；火塘边暖暖的。
// 哪种声音响多少，由 main.js 每帧告诉它：季节、钟点、天气，离水、湖、海、树、屋子、火塘有多近。这个文件是自己新写的。
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)]

export function makeSound() {
  let ac = null, on = false, out, dryBus, muffle, echo, white, brown, L = null, meter = null, frogs = 0, breath = 0, t = 0
  const due = {}
  const loop = (kind, sec) => { const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { v = (v + 0.02 * w) / 1.02; d[i] = v * 3.5 } else d[i] = w } const f = 4000; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k) } } return b }
  /** 一层一直响着的底噪：过一个滤波器，音量随时调。 */
  function layer(src, type, freq, q = 0.7, pan = 0) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = src; s.loop = true; s.loopEnd = src.duration - 4000 / ac.sampleRate; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; p.pan.value = pan
    s.connect(f).connect(g).connect(p).connect(dryBus); s.start(0, Math.random() * 3); return { g: g.gain, f: f.frequency, to: (v, k = 0.6) => g.gain.setTargetAtTime(v, ac.currentTime, k), hz: (v, k = 0.6) => f.frequency.setTargetAtTime(v, ac.currentTime, k) }
  }
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)()
    const press = ac.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 5; press.attack.value = 0.01; press.release.value = 0.3
    out = ac.createGain(); out.gain.value = 0; muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.3; dryBus = ac.createGain(); meter = ac.createAnalyser(); meter.fftSize = 4096
    dryBus.connect(muffle).connect(press).connect(out); out.connect(meter); out.connect(ac.destination)
    // 山谷里的回声：一段自己衰减的噪声
    const n = Math.floor(ac.sampleRate * 3.2), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const k = i / n, w = (Math.random() * 2 - 1) * (1 - k) ** 3.2 * (i < 900 ? i / 900 : 1); low += (w - low) * (0.75 - 0.6 * k); d[i] = low } }
    const conv = ac.createConvolver(), wetG = ac.createGain(); conv.buffer = ir; wetG.gain.value = 0.9; echo = ac.createGain(); echo.connect(conv).connect(wetG).connect(muffle)
    white = loop('white', 5); brown = loop('brown', 7)
    L = {
      low: layer(brown, 'lowpass', 180), breeze: layer(white, 'bandpass', 380, 0.5), leaves: layer(white, 'bandpass', 2600, 0.45, -0.25), leaves2: layer(white, 'bandpass', 4200, 0.6, 0.35), reeds: layer(white, 'bandpass', 3300, 0.9, 0.15),
      whistle: layer(white, 'bandpass', 820, 22, 0.3), whistle2: layer(white, 'bandpass', 1240, 26, -0.4), draught: layer(white, 'bandpass', 420, 14),
      stream: layer(white, 'bandpass', 720, 0.55, 0.2), gurgle: layer(white, 'bandpass', 1900, 1.1, -0.2), fall: layer(white, 'lowpass', 1500, 0.3), sea: layer(white, 'lowpass', 700, 0.4), foam: layer(white, 'highpass', 3600, 0.4, 0.2),
      drizzle: layer(white, 'highpass', 5200, 0.3), rain: layer(white, 'bandpass', 2400, 0.35), patter: layer(white, 'bandpass', 950, 0.8, -0.15), roar: layer(brown, 'lowpass', 520), hush: layer(brown, 'lowpass', 130), hearth: layer(brown, 'lowpass', 260), hiss: layer(white, 'highpass', 6500, 0.5),
    }
    // 蝉：两只，一高一低，声音是快快地一开一合，再一浪一浪地涨落
    L.cicada = [[4350, 92, -0.5], [5150, 118, 0.5], [3900, 74, 0.1]].map(([hz, rate, pan]) => { const o = ac.createOscillator(), o2 = ac.createOscillator(), am = ac.createOscillator(), ag = ac.createGain(), mid = ac.createGain(), g = ac.createGain(), p = ac.createStereoPanner(), bp = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz; o2.type = 'triangle'; o2.frequency.value = hz * 1.017; am.type = 'sine'; am.frequency.value = rate; ag.gain.value = 0.5; mid.gain.value = 0.5; g.gain.value = 0; bp.type = 'bandpass'; bp.frequency.value = hz; bp.Q.value = 3; p.pan.value = pan; am.connect(ag).connect(mid.gain); o.connect(mid); o2.connect(mid); mid.connect(bp).connect(g).connect(p).connect(dryBus); for (const x of [o, o2, am]) x.start(); return g.gain })
  }
  // ---------- 一声一声的 ----------
  function voice(pan, wet = 0, far = 0) { const g = ac.createGain(), p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.gain.value = 0; let e = g; if (far) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = far; g.connect(f); e = f } e.connect(p); p.connect(dryBus); if (wet) { const w = ac.createGain(); w.gain.value = wet; p.connect(w).connect(echo) } return g }
  function tone(type, pts, vol, dur, o = {}) { const t0 = ac.currentTime + (o.when || 0), s = ac.createOscillator(), g = voice(o.pan ?? R(-0.8, 0.8), o.wet, o.far); s.type = type; s.frequency.setValueAtTime(pts[0], t0); pts.slice(1).forEach((f, i) => s.frequency.exponentialRampToValueAtTime(f, t0 + dur * (i + 1) / (pts.length - 1))); if (o.vib) { const v = ac.createOscillator(), vg = ac.createGain(); v.frequency.value = o.vib[0]; vg.gain.value = o.vib[1]; v.connect(vg).connect(s.frequency); v.start(t0); v.stop(t0 + dur + 0.1) } g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + (o.up ?? 0.012)); g.gain.exponentialRampToValueAtTime(0.0002, t0 + dur); s.connect(g); s.start(t0); s.stop(t0 + dur + 0.05) }
  function puff(type, freq, q, vol, dur, o = {}) { const t0 = ac.currentTime + (o.when || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = voice(o.pan ?? R(-0.7, 0.7), o.wet, o.far); s.buffer = o.brown ? brown : white; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t0); if (o.end) f.frequency.exponentialRampToValueAtTime(o.end, t0 + dur); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + (o.up ?? 0.004)); g.gain.exponentialRampToValueAtTime(0.0002, t0 + dur); s.connect(f).connect(g); s.start(t0, Math.random() * 3); s.stop(t0 + dur + 0.05) }
  const E = {
    bird(v) { const pan = R(-0.9, 0.9), o = { pan, wet: 0.35 }, k = pick(['trill', 'two', 'slide', 'chip', 'warble']), f = R(2300, 3600)
      if (k === 'trill') for (let i = 0; i < 9; i++) tone('sine', [f * 1.1, f * 0.94], 0.05 * v, 0.07, { ...o, when: i * 0.085 })
      if (k === 'two') { tone('sine', [f * 0.62, f * 0.6], 0.06 * v, 0.28, { ...o, up: 0.04 }); tone('sine', [f * 0.5, f * 0.49], 0.06 * v, 0.4, { ...o, when: 0.36, up: 0.04 }) }
      if (k === 'slide') for (let i = 0; i < 3; i++) tone('sine', [f * 0.8, f * 1.35, f * 1.05], 0.05 * v, 0.2, { ...o, when: i * 0.3 })
      if (k === 'chip') for (let i = 0; i < 4; i++) tone('sine', [f * 1.4, f], 0.045 * v, 0.06, { ...o, when: i * R(0.15, 0.24) })
      if (k === 'warble') { let w = 0; for (let i = 0; i < 8; i++) { const d = R(0.07, 0.17), a = f * R(0.75, 1.3); tone('sine', [a, a * R(0.8, 1.25)], 0.045 * v, d, { ...o, when: w }); w += d * 1.05 } } },
    drip(v) { const f = R(900, 1700); tone('sine', [f, f * 1.7], 0.05 * v, 0.07, { wet: 0.5, up: 0.003 }) },
    bubble(v) { const f = R(350, 900); tone('sine', [f, f * R(1.3, 2)], 0.035 * v, R(0.04, 0.09), { up: 0.006, pan: R(-0.4, 0.6) }) },
    // 春冰：一串细碎的咔嚓，清亮，远远地弹回来
    crack(v) { const pan = R(-0.7, 0.7); for (let i = 0, w = 0; i < 6; i++) { puff('highpass', 2600, 0.8, 0.2 * v * (1 - i * 0.13), R(0.02, 0.05), { when: w, pan, wet: 0.9 }); w += R(0.015, 0.12) } for (const f of [2950, 4180, 5630]) tone('sine', [f, f * 0.985], 0.035 * v, R(0.5, 0.9), { pan, wet: 1 }); tone('sine', [1500, 420], 0.05 * v, 0.16, { pan, wet: 1 }) },
    // 冬天的湖冰：像一道光从高处滑下去的「嗡」，接着闷闷一声「砰」
    boom(v) { const pan = R(-0.6, 0.6), f = R(650, 1150); tone('sine', [f, f * 0.36, f * 0.16, 72], 0.13 * v, 0.85, { pan, wet: 1, up: 0.004 }); tone('triangle', [f * 1.5, f * 0.5, f * 0.22, 90], 0.035 * v, 0.6, { pan, wet: 1 }); tone('sine', [92, 46], 0.28 * v, 1.5, { pan, wet: 0.8, when: 0.1, up: 0.02 }) },
    branch(v) { const pan = R(-0.8, 0.8); puff('bandpass', 1700, 0.9, 0.3 * v, 0.06, { pan, wet: 0.9, up: 0.001 }); puff('bandpass', 900, 1.4, 0.18 * v, 0.09, { pan, wet: 0.8, when: 0.05 }) },
    tick(v) { puff('bandpass', R(1800, 5200), 5, 0.1 * v, R(0.012, 0.03), { up: 0.001 }) },
    crackle(v) { puff('bandpass', R(900, 3800), 1.4, R(0.05, 0.2) * v, R(0.01, 0.04), { up: 0.001, pan: R(-0.3, 0.3) }); if (Math.random() < 0.12) puff('bandpass', 500, 1, 0.16 * v, 0.08, { pan: 0 }) },
    cricket(v) { const f = R(3900, 4700), pan = R(-0.9, 0.9), n = 2 + Math.floor(R(0, 3)); for (let i = 0; i < n; i++) tone('sine', [f, f * 0.985], 0.032 * v, 0.06, { pan, when: i * 0.075, up: 0.018 }) },
    // 青蛙：圆圆的「呱」，有远有近。远的闷一点、带回声
    frog(v) { const far = Math.random() < 0.65, pan = R(-0.95, 0.95), b = R(105, 210), n = 3 + Math.floor(R(0, 4)), t0 = ac.currentTime + R(0, 0.1), s = ac.createOscillator(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = voice(pan, far ? 0.5 : 0.15, far ? 1500 : 2600); s.type = 'sawtooth'; s.frequency.setValueAtTime(b, t0); s.frequency.linearRampToValueAtTime(b * 1.18, t0 + 0.2); f.type = f2.type = 'bandpass'; f.frequency.value = R(520, 1100); f.Q.value = 4; f2.frequency.value = 800; f2.Q.value = 0.8; const loud = (far ? 0.09 : 0.14) * v; g.gain.setValueAtTime(0, t0); for (let i = 0; i < n; i++) { g.gain.linearRampToValueAtTime(loud, t0 + i * 0.045 + 0.016); g.gain.linearRampToValueAtTime(loud * 0.2, t0 + i * 0.045 + 0.04) } g.gain.linearRampToValueAtTime(0, t0 + n * 0.045 + 0.06); s.connect(f).connect(f2).connect(g); s.start(t0); s.stop(t0 + 0.6) },
    // 大雁：两个音的鼻音，从一边飞到另一边，断断续续
    geese(v) { const dir = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < 15; i++) { const when = 1.5 + i * 0.95 + R(0, 0.6), k = i / 15, pan = dir * (k * 1.7 - 0.85), f = R(330, 440), loud = v * 0.17 * Math.sin(Math.PI * (0.12 + 0.8 * k)); for (const [a, d, q] of [[f, 0.15, 0], [f * 1.42, 0.22, 0.13]]) { tone('sawtooth', [a * 0.94, a, a * 0.9], loud, d, { pan, when: when + q, wet: 0.9, far: 1500, up: 0.03 }) } } },
    crane(v) { const dir = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < 6; i++) { const when = 1.5 + i * 2.1 + R(0, 0.6), f = R(720, 860); tone('sawtooth', [f * 0.85, f, f * 0.96], 0.1 * v * Math.sin(Math.PI * (0.15 + 0.12 * i)), R(0.5, 0.8), { pan: dir * (i / 6 * 1.6 - 0.8), when, wet: 1, far: 2200, up: 0.05, vib: [24, 60] }) } },
    // 雷：先一点点闷响，再低低地滚过去。近的多一声脆的，也不吓人
    thunder(km) { const when = Math.min(7, km * 2.1), loud = clamp(1.25 - 0.2 * km, 0.4, 1.1), pan = R(-0.6, 0.6); if (km < 1.4) puff('bandpass', 1300, 0.5, 0.12, 0.5, { when, pan, wet: 0.8, end: 260, up: 0.03 }); let w = when; for (let i = 0; i < 6; i++) { puff('lowpass', R(150, 260) / (1 + km * 0.15), 0.6, loud * (1 - i * 0.13) * R(0.7, 1.1), R(1.3, 2.6), { when: w, pan: pan + R(-0.35, 0.35), wet: 0.6, brown: true, up: R(0.08, 0.35), end: 62 }); w += R(0.3, 0.95) } },
    // 一片枯叶贴着地滚过去
    roll(v) { const n = 6 + Math.floor(R(0, 9)), dir = Math.random() < 0.5 ? 1 : -1; let w = 0; for (let i = 0; i < n; i++) { puff('bandpass', R(2400, 5200), 2.2, 0.07 * v * Math.sin(Math.PI * (i + 0.6) / n), R(0.025, 0.07), { when: w, pan: dir * (i / n * 1.4 - 0.7) }); w += R(0.04, 0.13) } },
    drop(v) { puff('bandpass', R(500, 1700), 3, 0.13 * v, R(0.02, 0.05), { up: 0.001 }) },
    hop() { tone('sine', [260, 620], 0.1, 0.12, { pan: 0 }) }, chirp() { E.cricket(3.2) }, croak() { E.frog(1.5) },
  }
  const STEP = {
    grass: () => puff('bandpass', R(1500, 2300), 0.8, 0.05, 0.07, { pan: 0, up: 0.01 }),
    leaf: () => { for (let i = 0; i < 5; i++) puff('bandpass', R(2200, 5600), 1.6, R(0.06, 0.15), R(0.012, 0.04), { when: i * R(0.008, 0.026), pan: 0, up: 0.001 }) },
    snow: () => { puff('lowpass', 620, 0.8, 0.2, 0.13, { pan: 0, up: 0.02, end: 300 }); puff('bandpass', 1500, 2, 0.028, 0.09, { pan: 0, when: 0.03, up: 0.02 }) },
    wood: () => { tone('sine', [R(170, 210), 120], 0.12, 0.09, { pan: 0, up: 0.002 }); puff('bandpass', 900, 1.2, 0.05, 0.03, { pan: 0 }) },
    sand: () => puff('bandpass', 2900, 0.5, 0.045, 0.11, { pan: 0, up: 0.025 }),
    wet: () => { puff('bandpass', 1100, 1, 0.08, 0.1, { pan: 0, end: 2200 }); E.bubble(1.2) },
    stone: () => puff('bandpass', 1250, 1.4, 0.06, 0.035, { pan: 0, up: 0.001 }),
  }
  /** 隔一阵子来一次：name 是哪件事，rate 是平均每秒几次。 */
  const now = (name, dt, rate, f) => { if (rate <= 0) { due[name] = undefined; return } due[name] = (due[name] ?? R(0.2, 1)) - dt * rate; if (due[name] <= 0) { due[name] = R(0.35, 1.65); f() } }
  function set(v) { on = v; if (on && !ac) build(); if (!ac) return; if (on) ac.resume(); out.gain.setTargetAtTime(on ? 1.75 : 0, ac.currentTime, 0.25) }

  /** w：{ season, night, hour, late（这一季过了几成）, on, rain, pour, kind, gust, field, fire, fall, river, lake, sea, trees, houses, marsh, high, covered, warm } */
  function update(dt, w) {
    if (!on || !ac || ac.state !== 'running') return
    t += dt; frogs = Math.max(0, frogs - dt)
    const S = w.season, spring = S === 'spring', summer = S === 'summer', autumn = S === 'autumn', winter = S === 'winter', day = 1 - w.night, calm = 1 - clamp(w.rain * 1.3)
    // 风：一阵一阵的。每个季节底子不一样
    breath = 0.5 + 0.28 * Math.sin(t * 0.31) + 0.22 * Math.sin(t * 0.83 + 2 * Math.sin(t * 0.13)); const gust = breath * breath * (0.6 + 0.4 * w.gust), still = autumn ? 1 : winter ? 0.5 + 0.9 * w.high : spring ? 0.4 : 0.35
    L.low.to(0.05 * still + 0.07 * gust * still * (1 + w.high)); L.breeze.to((winter ? 0.012 : 0.02) * (0.5 + gust) * still + 0.05 * w.high * gust); L.breeze.hz(300 + 260 * gust)
    const crown = winter ? 0.08 : autumn ? 0.85 : 0.7; L.leaves.to(0.085 * crown * gust * (0.35 + 0.65 * w.trees) * (autumn ? 1.3 : spring ? 0.55 : 0.6) + 0.08 * w.pour * gust); L.leaves2.to(0.04 * crown * gust * gust * (0.3 + 0.7 * w.trees) + 0.03 * w.pour * gust); L.leaves.hz(2000 + 1300 * gust)
    L.reeds.to(w.marsh * (0.02 + 0.15 * gust * gust) * (autumn ? 1.2 : winter ? 0.8 : 0.6)); L.reeds.hz(2700 + 1500 * gust)
    // 冬天没有叶子挡着：高处打哨，屋子之间有穿堂风
    const ridge = (winter ? 1 : autumn ? 0.3 : 0) * clamp(0.12 + w.high * 1.2); L.whistle.to(0.2 * ridge * gust * gust); L.whistle.hz(640 + 620 * gust, 1.1); L.whistle2.to(0.11 * ridge * gust ** 3); L.whistle2.hz(980 + 700 * breath, 1.4)
    L.draught.to((winter ? 0.2 : autumn ? 0.05 : 0) * w.houses * gust * (1 - w.warm)); L.draught.hz(300 + 260 * gust, 0.9)
    // 水：春天融雪，又急又响；冬天结了冰，只剩冰下一点点
    const flow = spring ? 1.5 - 0.5 * w.late : summer ? 0.85 + 0.5 * w.rain : autumn ? 0.6 : 0.16; L.stream.to(0.13 * w.river * flow); L.gurgle.to(0.05 * w.river * flow * (0.6 + 0.4 * Math.sin(t * 2.3) * Math.sin(t * 1.1))); L.stream.hz(spring ? 900 : 640); L.fall.to(0.22 * w.fall * (winter ? 0.5 : 1))
    const wave = Math.max(0, Math.sin(t * 0.52)) ** 2; L.sea.to(w.sea * (0.04 + 0.13 * wave), 0.4); L.foam.to(w.sea * 0.035 * Math.max(0, Math.sin(t * 0.52 - 0.7)) ** 3, 0.4)
    // 雨：微雨只有细细一层；阵雨、暴雨一层层加上去，打在树叶和屋檐上更闷更响
    const roof = w.covered ? 1 : 0.25; L.drizzle.to(0.026 * w.rain + 0.004 * w.pour); L.rain.to(w.kind === 'drizzle' ? 0.012 * w.rain : 0.06 * w.rain ** 1.5 + 0.045 * w.pour); L.patter.to((w.kind === 'drizzle' ? 0.02 : 0.1) * w.rain * roof + 0.16 * w.pour * roof); L.roar.to(0.6 * w.pour + 0.1 * clamp(w.rain - 0.6)); now('drop', dt, w.covered && w.rain > 0.2 ? 7 * w.rain : 0, () => E.drop(1))
    // 夜里低低的一层；屋里火边暖暖的一层
    L.hush.to((summer ? 0.34 : winter ? 0.1 : 0.18) * w.night); L.hearth.to(0.16 * w.warm); L.hiss.to(0.008 * w.fire)
    now('fire', dt, w.fire > 0.05 ? 5 * w.fire : 0, () => E.crackle(0.5 + w.fire))
    // 鸟：春天最热闹，清早最多
    const dawn = clamp(1 - Math.abs(w.hour - 7) / 3.4), birds = calm * day * (spring ? 0.42 + 0.5 * dawn : summer ? 0.12 + 0.4 * dawn : autumn ? 0.12 : 0.03); now('bird', dt, birds, () => E.bird(spring ? 1 : 0.7))
    now('drip', dt, spring ? (0.9 - 0.7 * w.late) * (0.4 + 0.6 * w.river) : w.rain < 0.1 && w.damp > 0.5 && summer ? 0.8 * w.trees : 0, () => E.drip(1)); now('bubble', dt, w.river * flow * (winter ? 1.2 : 4), () => E.bubble(1))
    now('crack', dt, spring ? 0.085 * (1 - 0.75 * w.late) * (0.35 + 0.65 * Math.max(w.lake, w.river)) : 0, () => E.crack(0.45 + 0.55 * Math.max(w.lake, w.river)))
    // 蝉：上午起，正午最密，一浪一浪；下雨就停
    const heat = clamp(1 - Math.abs(w.hour - 13) / 6) ** 0.7, sing = summer ? calm * day * heat * (0.35 + 0.65 * w.trees) : autumn ? calm * day * heat * clamp(0.35 - w.late) * 0.7 : 0; L.cicada.forEach((g, i) => g.setTargetAtTime(0.036 * sing * clamp(0.5 + 0.75 * Math.sin(t * (0.21 + i * 0.06) + i * 2.1)) ** 1.6, ac.currentTime, 0.7))
    now('tick', dt, summer ? 3.2 * calm * day * clamp(1 - Math.abs(w.hour - 13) / 2.6) : 0, () => E.tick(0.8))
    // 夜虫：夏夜最多，早秋零星，入秋越来越稀
    now('cricket', dt, calm * w.night * (summer ? 2.6 : autumn ? 1.5 * clamp(1 - w.late * 1.25) : spring ? 0.25 : 0), () => E.cricket(1))
    // 蛙：夏夜水边此起彼伏；雨后成片
    const pond = Math.max(w.field, w.lake, w.marsh * 0.9, 0.6 * w.river), choir = Math.max(frogs > 0 ? 0.95 * clamp(frogs / 8) : 0, summer ? calm * clamp((0.12 + 0.75 * w.night) * (0.15 + pond)) : spring ? 0.16 * w.night * pond * w.late : 0) * (0.45 + 0.55 * Math.max(0, Math.sin(t * 0.36) + 0.35 * Math.sin(t * 0.93))); now('frog', dt, choir * 7.5, () => E.frog(0.5 + 0.5 * Math.max(pond, 0.4)))
    // 秋叶、冬冰、冻枝
    now('roll', dt, autumn ? (0.25 + 1.5 * gust) * (0.4 + 0.6 * w.trees) * calm : 0, () => E.roll(0.5 + 0.7 * gust))
    now('boom', dt, winter ? 0.05 * (0.25 + 0.75 * w.lake) * (0.6 + 0.4 * w.night) : 0, () => E.boom(0.3 + 0.7 * w.lake)); now('branch', dt, winter ? 0.028 * (0.4 + 0.6 * w.trees) : 0, () => E.branch(R(0.35, 0.8)))
    // 雪吃掉高的声音；进了暖和的地方，外面的声音也隔远了；潜到水下只剩闷响
    muffle.frequency.setTargetAtTime(w.under ? 420 : winter ? 5200 - 2600 * w.warm : w.warm > 0.5 ? 9000 : 18000, ac.currentTime, 0.4)
  }
  const ready = () => on && ac && ac.state === 'running'
  return { set, update, step: kind => { if (ready()) (STEP[kind] || STEP.grass)() }, play: (name, v = 1) => { if (ready() && E[name]) E[name](v) }, thunder: km => { if (ready()) E.thunder(km) }, frogs: (sec = 8) => { frogs = Math.max(frogs, sec) }, get meter() { return meter }, get ac() { return ac } }
}
