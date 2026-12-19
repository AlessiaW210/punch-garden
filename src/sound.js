// 声音（第七轮）：全部用浏览器自带的 WebAudio 现场合成，没有声音文件。默认关着，点「开」才响。
//   夏天的夜里和水田边：一只起头，一片跟着的蛙声；冬天火塘边：柴火噼啪；水帘洞：水声；平时：很轻的风。
// 这个文件是自己新写的。
export function makeSound() {
  let ac = null, on = false, wind, water, rain, out, next = 0, pop = 0, chorus = 0
  function noise(freq, q) {
    const len = ac.sampleRate * 3, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
    const g = ac.createGain(); g.gain.value = 0
    s.connect(f).connect(g).connect(out); s.start()
    return g
  }
  function croak(loud, when = 0) {
    const t0 = ac.currentTime + when, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), pan = ac.createStereoPanner()
    const base = 95 + Math.random() * 90
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t0); o.frequency.linearRampToValueAtTime(base * 1.25, t0 + 0.16)
    f.type = 'bandpass'; f.frequency.value = 650 + Math.random() * 900; f.Q.value = 5; pan.pan.value = Math.random() * 1.6 - 0.8
    g.gain.setValueAtTime(0, t0)
    const n = 5 + Math.floor(Math.random() * 4)
    for (let i = 0; i < n; i++) { g.gain.linearRampToValueAtTime(loud, t0 + i * 0.034 + 0.01); g.gain.linearRampToValueAtTime(loud * 0.12, t0 + i * 0.034 + 0.03) }
    g.gain.linearRampToValueAtTime(0, t0 + n * 0.034 + 0.03)
    o.connect(f).connect(g).connect(pan).connect(out); o.start(t0); o.stop(t0 + 0.6)
  }
  function crackle() {
    const b = ac.createBuffer(1, 900, ac.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < 900; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (60 + Math.random() * 60))
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = 0.05 + Math.random() * 0.14; s.connect(g).connect(out); s.start()
  }
  function set(v) {
    on = v
    if (on && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); wind = noise(320, 0.6); water = noise(900, 0.4); rain = noise(2600, 0.25) }
    if (!ac) return
    if (on) ac.resume()
    out.gain.setTargetAtTime(on ? 0.7 : 0, ac.currentTime, 0.2)
  }
  /** near 是 { field, fire, fall }：0 到 1，离水田、火塘、瀑布有多近。 */
  function update(dt, season, night, near) {
    if (!on || !ac) return
    wind.gain.setTargetAtTime(0.018 + (season === 'winter' ? 0.03 : season === 'autumn' ? 0.022 : 0), ac.currentTime, 0.8)
    water.gain.setTargetAtTime(0.12 * near.fall, ac.currentTime, 0.5)
    rain.gain.setTargetAtTime(0.1 * (near.rain || 0), ac.currentTime, 0.8)
    chorus = Math.max(0, chorus - dt); next -= dt; pop -= dt
    const full = Math.max(chorus > 0 ? 1 : 0, season === 'summer' ? Math.max(0.15 + 0.5 * night, near.field) : 0)
    if (next <= 0 && full > 0) { next = 0.1 + Math.random() * (1.6 - 1.35 * full); croak(0.05 + 0.1 * full * Math.random()) }
    if (pop <= 0 && near.fire > 0) { pop = 0.05 + Math.random() * 0.5; crackle() }
  }
  return { set, update, frogs: () => { chorus = 6 } }
}
