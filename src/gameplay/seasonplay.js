// 四季的新玩法（第八轮，2026-12-18）：
//   秋：扫树叶（扫成一大堆，再一头扎进去）、坐在小木车上看枫林晚霞、闻丹桂、踩水洼；
//   夏：坐乌篷船进荷花荡，自己掌舵，摘荷叶当伞、剥莲蓬；
//   四季：小吃街，每季四样。
// 每件事都可以半路走开（按 N、Esc，或者推着摇杆不放）；在船上要先上岸。
// 这个文件是自己新写的。
import * as T from 'three'
import { foodMesh, MENU } from '../world/regions/snacks.js'
import { GROVE } from '../world/vegetation/groves.js'
import { turnGap } from '../characters/cast.js'

const pick = a => a[Math.floor(Math.random() * a.length)]

export function makeSeasonPlay({ me, ui, bits, world, clock, autumn, lotus, snacks, herd, act, scene }) {
  const { wait } = me
  const S = { season: 'spring', night: 0, hour: 8 }

  // ---------------- 小吃街 ----------------
  function* snack(s) {
    const d = snacks.menu(s)
    yield* me.walkTo(s.seat.x, s.seat.z, { sec: 4 })
    me.turn = s.seat.turn; me.shot = { yaw: s.turn + 0.7, pitch: 0.2, dist: 2.5, lift: 0.18 }
    me.play('look_up'); s.vendor.play('wave'); s.vendor.say(d.vendor, 2.6); yield* wait(2.2)
    s.vendor.play('stir', 1.7); s.vendor.say(d.cook, 2.6); bits.burst(s.x, s.y + 0.6, s.z, { n: 14, color: d.cold ? 0xe8f6ff : 0xffd890, speed: 0.4, up: 1.2, floor: s.y }); yield* wait(2.4)
    const q = ui.ask(`${d.name}做好了，热心的摊主递过来一份。`, ['接过来吃', '分一半给奥兰和小伙伴', '先不吃'])
    while (q.value === null) yield
    if (q.value === 2) { me.play('refuse'); me.say('先不吃，我看看就好。'); s.vendor.say('行，想吃了随时来。'); yield* wait(2.2); return }
    const food = foodMesh(d.id); me.give(food); s.vendor.play('stir', 0.8)
    if (q.value === 1) { me.play('feed'); me.say('一人一口！'); for (const A of herd.pals) if (Math.hypot(A.x - me.x, A.z - me.z) < 4) { A.play('cheer'); A.say(pick(['谢谢 Punch！', '好吃！', '再来一口！'])) } yield* wait(2.4) }
    if (d.pinch) { me.say('它……它还在看我。'); me.play('refuse'); yield* wait(1.5); me.say('夹不到我！'); yield* wait(0.9) }
    if (d.hot) { me.play('stomp', 1.3); me.say('烫烫烫！左手倒右手！'); bits.burst(me.x, me.y + 0.4, me.z, { kind: 'dust', n: 6, color: 0xffffff, speed: 0.3, up: 1.1, floor: me.y }); yield* wait(1.8) }
    me.play(d.drink ? 'drink' : 'eat'); me.say(d.taste[0], 3); let t = 0
    while (t < 4.6) { const dt = yield; t += dt; if (!d.drink) food.scale.setScalar((1 - 0.8 * t / 4.6) / 0.52) }
    me.give(null)
    if (d.cold) { me.play('sour', 1); me.say('嘶——！'); yield* wait(1.4) }
    if (d.sour) { me.play('sour', 0.9); me.say('酸！……又甜回来了。'); yield* wait(1.8) }
    me.play(d.beard ? 'wave' : 'cheer'); me.say(pick(d.taste.slice(1)), 2.8); yield* wait(2.1)
    s.vendor.say(pick(['明天换个口味等你。', '慢慢走，不急。', '看 Punch 吃东西最香。'])); yield* wait(1)
  }

  // ---------------- 扫树叶 ----------------
  const ring = new T.Mesh(new T.RingGeometry(1.02, 1.12, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false })); ring.visible = false; ring.renderOrder = 4; scene.add(ring)
  const H = autumn.heap, FULL = 230
  function* sweep() {
    autumn.scatter()
    const a = Math.atan2(me.x - H.x, me.z - H.z)
    yield* me.walkTo(H.x + Math.sin(a) * 2.6, H.z + Math.cos(a) * 2.6, { sec: 5 })
    const broom = autumn.broom(); me.give(broom); broom.rotation.set(0.5, 0, 0.15); broom.position.y = -0.1
    me.say('扫帚比我还高！'); me.play('cheer'); yield* wait(1.3)
    ui.toast('推着扫帚走，把红叶往中间的圈里扫。按 N 不扫了', 6)
    ring.position.set(H.x, world.ground(H.x, H.z) + 0.04, H.z); ring.visible = true
    autumn.sweeping = true; me.steer = true; me.pace = 1.15
    let t = 0, said = 0, dust = 0
    try {
      while (t < 100 && H.n < FULL) {
        const dt = yield; t += dt; dust -= dt
        ring.material.opacity = 0.5 + 0.3 * Math.sin(t * 3)
        if (me.speed > 0.4 && dust < 0) { dust = 0.35; bits.burst(me.x + Math.sin(me.turn) * 0.4, me.y + 0.03, me.z + Math.cos(me.turn) * 0.4, { kind: 'flake', n: 3, color: 0xe86a2a, speed: 0.5, up: 0.5, floor: me.y }) }
        const k = H.n / FULL
        if (said === 0 && k > 0.4) { said = 1; me.say('堆起来啦！'); herd.pals[0].say('我也来推！') }
        if (said === 1 && k > 0.75) { said = 2; me.say('再一点点，再一点点！') }
      }
    } finally { autumn.sweeping = false; ring.visible = false; me.steer = false; me.pace = 1; me.give(null) }
    if (H.n < FULL * 0.5) { me.say('风又吹散了，明天再扫。'); yield* wait(1.6); return }
    me.play('cheer'); me.say('好大一堆！'); yield* wait(1.6)
    const q = ui.ask('一大堆红叶，比 Punch 还高。', ['一头扎进去', '给奥兰铺一张树叶床', '让风把它们带走'])
    while (q.value === null) yield
    if (q.value === 0) yield* dive()
    else if (q.value === 1) {
      yield* me.walkTo(H.x, H.z + 0.3, { sec: 4 })
      me.ride = true; me.y = world.ground(H.x, H.z) + H.h * 0.55; me.oranSpot = { x: H.x + 0.3, z: H.z + 0.1, y: me.y, turn: 0.4 }
      try { me.play('groom'); me.say('奥兰，躺这儿，软的。', 3); yield* wait(2.8); me.play('sleep'); me.say('我也躺一小会儿。', 3); me.shot = { pitch: 0.7, dist: 2.4 }; yield* wait(5) } finally { me.ride = false; me.oranSpot = null }
    } else {
      me.play('wave'); me.say('风，来拿吧！'); yield* wait(1); autumn.toss(H.x, H.z, 2, 3.6); me.shot = { pitch: -0.15, dist: 3.4 }; me.play('look_up'); yield* wait(1); autumn.toss(H.x, H.z, 2.6, 2.4); me.say('它们去找别的小猴子玩了。', 3); yield* wait(3); autumn.scatter()
    }
  }
  function* dive() {
    const a = Math.atan2(me.x - H.x, me.z - H.z), x0 = H.x + Math.sin(a) * 2.5, z0 = H.z + Math.cos(a) * 2.5
    yield* me.walkTo(x0, z0, { run: true, sec: 3 })
    me.face(H.x, H.z); me.say('三、二、一！'); me.play('stomp', 1.5); yield* wait(1)
    me.ride = true; me.shot = { yaw: a + 1.2, pitch: 0.2, dist: 3.2 }
    try {
      let t = 0
      while (t < 0.75) { const dt = yield; t += dt; const k = Math.min(1, t / 0.75), g = world.ground(H.x, H.z); me.x = x0 + (H.x - x0) * k; me.z = z0 + (H.z - z0) * k; me.y = world.ground(me.x, me.z) + 0.9 * Math.sin(k * Math.PI) + 0.12 * k; me.turn = a + Math.PI; me.pitch = 1.3 * k; me.play('cheer', 1.5); void g }
      autumn.toss(H.x, H.z, 1.5, 2.8); me.pitch = 0; me.play('tantrum', 0.9); me.say('哗——！！！'); bits.burst(H.x, me.y + 0.3, H.z, { kind: 'flake', n: 40, color: 0xe8501e, speed: 1.6, up: 2.4, floor: me.y })
      for (const A of herd.pals) A.play('cheer')
      herd.pals[1].say('到我了到我了！'); yield* wait(2.4); me.play('sprawl'); me.say(pick(['叶子进鼻子里了。', '有太阳的味道。', '再扫一堆！']), 3); yield* wait(2.8)
    } finally { me.ride = false; me.pitch = 0 }
  }

  // ---------------- 停车坐爱枫林晚 ----------------
  function* sunset() {
    const c = autumn.cart, m = c.mesh
    const front = m.localToWorld(new T.Vector3(1, 0, 0.1)); yield* me.walkTo(front.x, front.z, { sec: 5 })
    const seat = m.localToWorld(new T.Vector3(0.05, 0.45, 0.35)); me.ride = true
    try {
      me.x = seat.x; me.z = seat.z; me.y = seat.y
      // 脸朝着落日；镜头在他背后，微微抬头
      const sun = Math.atan2(-0.9, 0.45); me.turn = sun; me.shot = { yaw: sun + Math.PI + 0.35, pitch: -0.1, dist: 3.2 }
      me.play(me.night > 0.5 ? 'look_up' : 'hug'); me.say('车停这儿吧，这里的叶子比花还红。', 4)
      let t = 0, n = 0
      const h0 = clock.hour, h1 = h0 < 17.7 ? 17.7 : h0
      const talk = ['霞光掉进水里了。', '那只野鸭自己飞，它不孤单，有晚霞陪它。', '奥兰，我们等星星出来。', '叶子落在我头上了。']
      while (t < 60) { const dt = yield; t += dt; if (t < 6) clock.setHour(h0 + (h1 - h0) * Math.min(1, t / 6)); if (t > 7 + n * 9 && n < talk.length) me.say(talk[n++], 4.5); if (Math.random() < dt * 0.5) autumn.toss(me.x + 2, me.z + 2, 1.2, 0.7) }
    } finally { me.ride = false; me.x = front.x; me.z = front.z; me.y = world.ground(front.x, front.z) }
  }
  function* smell(o) {
    me.face(o.x, o.z); me.shot = { pitch: -0.2, dist: 2 }; me.play('look_up'); me.say('……桂花！', 2.4); yield* wait(2.4)
    me.play('stomp', 1.2); me.say('摇一摇！'); yield* wait(0.8); bits.burst(o.x, me.y + 1.5, o.z, { kind: 'flake', n: 60, color: 0xffb52e, speed: 1, up: 0.3, size: 0.016, floor: me.y }); yield* wait(1.6)
    me.play('cheer'); me.say(pick(['我浑身都是香的！', '奥兰头上开花了。', '留一点做桂花糕。']), 3); yield* wait(2.2)
  }

  // ---------------- 泛舟荷花荡 ----------------
  const B = lotus.boat, dockSide = { x: B.board.x, z: B.board.z }
  const inLotus = () => Math.hypot(B.x - lotus.bay.x, B.z - lotus.bay.z) < lotus.bay.r
  function* sail() {
    yield* me.walkTo(dockSide.x, dockSide.z, { sec: 4 })
    B.man.say('坐稳咯，开船！'); me.say('我坐船头！'); me.play('cheer'); yield* wait(0.6)
    // 从码头边跳上船头，落在坐垫上，不从船帮里穿过去
    yield* me.hop(B.x + Math.sin(B.turn) * 0.72, B.z + Math.cos(B.turn) * 0.72, B.floor() + 0.04, 0.5)
    me.ride = true; me.lock = true; me.helm = true; B.sailing = true; me.speed = 0
    herd.stay = { x: dockSide.x - Math.sin(B.board.turn) * 0, z: dockSide.z, turn: B.board.turn, speed: 0 }
    herd.pals[0].say('我们在码头等你！')
    let off = false, held = null, shownKey = '', home = false
    const hold = kind => { if (held === kind) { me.give(null); held = null; return } me.give(lotus.held(kind)); held = kind }
    const SAY = { summer: ['叶子比我还高！', '鱼从船底下游过去了。', '红的花，绿的天。', '嘘，荷叶上有一颗水珠在滚。'], spring: ['小叶子卷着，还没睡醒。'], autumn: ['留得残荷听雨声。', '莲蓬都熟了。'], winter: ['水面静静的。', '只剩几根荷梗，像在写字。'] }
    ui.toast('WASD 或摇杆划船，按住 Shift 划得快，拖动画面看四周', 6)
    me.shot = { pitch: 0.36, dist: 4, lift: 0.1 }
    let t = 0, next = 5, been = false
    try {
      while (!off) {
        const dt = yield; t += dt
        const w = home ? null : me.wish()
        if (home) {
          const dx = B.home.x - B.x, dz = B.home.z - B.z, d = Math.hypot(dx, dz)
          if (d < 0.8) { off = true; break }
          B.row(dx, dz, 1, true, dt); if (t > home + 14) { off = true; break }
        } else if (w) { const fx = -Math.sin(me.cam.yaw), fz = -Math.cos(me.cam.yaw); B.row(fx * w.y - fz * w.x, fz * w.y + fx * w.x, Math.min(1, Math.hypot(w.x, w.y)), w.run, dt) } else B.row(0, 0, 0, false, dt)
        if (me.cam.touched <= 0 && Math.abs(B.speed) > 0.3) me.cam.yaw += turnGap(B.turn + Math.PI + 0.5 - me.cam.yaw) * Math.min(1, dt * 0.5)
        const fx = Math.sin(B.turn), fz = Math.cos(B.turn)
        me.x = B.x + fx * 0.72; me.z = B.z + fz * 0.72; me.y = B.floor() + 0.04; me.turn = B.turn
        me.play(held ? 'sit' : t % 18 < 11 ? 'sit' : 'look_up')
        if (inLotus() && !been) { been = true; me.say(S.season === 'summer' ? '哇——全是荷花！' : '荷花荡到了。', 3.5) }
        if (t > next) { next = t + 11 + Math.random() * 6; Math.random() < 0.65 ? me.say(pick(SAY[S.season]), 3.6) : B.man.say(pick(['前面荷叶密，低头。', '想去哪儿，你指。', '当心水珠掉脖子里。']), 3) }
        const near = Math.hypot(B.x - B.home.x, B.z - B.home.z) < 3.5
        const list = home ? [] : [...(inLotus() && S.season !== 'winter' ? [{ id: 'leaf', label: held === 'leaf' ? '把荷叶伞收起来' : '摘片荷叶当伞', run: () => { hold('leaf'); if (held) me.say(pick(['下雨也不怕了。', '我有一把绿伞。'])) } }, ...(S.season !== 'spring' ? [{ id: 'pod', label: held === 'pod' ? '莲蓬吃完了' : '剥个莲蓬', run: () => { hold('pod'); me.say(held ? '一颗，两颗……奥兰吃甜的，我吃苦的。' : '嗝。', 3) } }] : [])] : []), { id: 'off', label: near ? '上岸' : '请船公送我回码头', run: () => { if (near) off = true; else { home = t; B.man.say('好嘞，回码头！') } } }]
        const k = list.map(a => a.label).join(); if (k !== shownKey) { shownKey = k; ui.setActions(list) }
      }
    } finally {
      me.ride = false; me.lock = false; me.helm = false; B.sailing = false; B.speed = 0; herd.stay = null; me.give(null)
      Object.assign(B, { x: B.home.x, z: B.home.z, turn: B.home.turn })
      me.shot = null; me.x = B.x + Math.sin(B.turn) * 0.72; me.z = B.z + Math.cos(B.turn) * 0.72; me.y = B.floor() + 0.04
      if (!off) { me.x = dockSide.x; me.z = dockSide.z; me.y = world.ground(me.x, me.z) }
    }
    yield* me.hop(dockSide.x, dockSide.z, world.ground(dockSide.x, dockSide.z), 0.5); me.turn = B.board.turn + Math.PI
    me.play('wave'); me.say('谢谢船公，下次还来！'); yield* wait(1.4)
  }

  function offers(at) {
    const L = []
    if (at(B.board, 2.4)) L.push(act('sail', S.season === 'summer' ? '泛舟莲花池' : '坐乌篷船', sail))
    for (const s of snacks.stalls) if (at(s.seat, 1.5) && L.length < 2) L.push(act('snack' + s.i + S.season, `来一份${snacks.menu(s).name}`, () => snack(s)))
    if (S.season === 'autumn') {
      if (at(GROVE.maple, 6.5)) { L.push(act('sweep', '扫树叶', sweep)); if (H.h > 0.3) L.push(act('dive', '跳进树叶堆', dive)) }
      if (at(autumn.cart, 2.4)) L.unshift(act('sunset', '坐在枫林里看晚霞', sunset))
      const o = GROVE.osmanthus.find(o => at(o, 1.6)); if (o && L.length < 3) L.push(act('smell', '闻闻桂花', () => smell(o)))
    }
    return L
  }
  const M = GROVE.maple, s0 = snacks.stalls[0], g = M.r * 0.36
  const trips = [
    ['小吃街', { x: s0.seat.x, z: s0.seat.z, turn: s0.seat.turn }],
    ['枫林扫叶', { x: M.x + g * 0.7, z: M.z + g * 0.7, turn: -2.36 }, 'autumn'],
    ['泛舟荷花荡', { x: dockSide.x, z: dockSide.z, turn: B.board.turn + Math.PI }, 'summer'],
  ]
  return { offers, trips, sync: (season, night, hour) => { S.season = season; S.night = night; S.hour = hour } }
}
