// 生命感（第十三轮，第 0 阶段）：叠在 Blender 做的动作上面的一层，让猴子不像在放录像。
//   1. 步幅对上速度：先量出每个走路、跑步动作里脚踩地时往后蹬得多快，再按身子真正移动的快慢调播放速度；
//      腿短跟不上时把大腿、小腿的摆幅放大一点，脚就不在地上打滑。
//   2. 呼吸：胸口一起一伏，跑完喘得快，睡着了又慢又深。
//   3. 视线：头和脖子会转过去看东西（Punch、朋友、走的方向、随便瞄一眼），偶尔歪一下头；
//      看多久、多久换一个、多好奇，每只猴子不一样。
//   4. 站着时身子轻轻晃，重心在两脚之间挪；走起来往前倾，拐弯往里压。
//   5. 尾巴和奥兰的手脚是弹簧：跟着身子的惯性、拐弯和颠簸甩一甩再停下。
//   6. 脚贴地：站在斜坡上，低的那只脚伸下去踩到地面，屁股跟着沉一点。
// 每只猴子的动作混合器交给这里更新：makeLife(root, mixer, clips, 选项).update(dt, ctx)。
// 这个文件是自己新写的。
import * as T from 'three'

const UP = new T.Vector3(0, 1, 0)
// 最多放快几倍，再快就加大步幅（小猴子腿短，游戏里又走得比真猴子快，步子要碎一点）
const LOCO = { walk: 5, carry: 5, drag: 5, run: 7, walk4: 5, dragged: 5 }
const STRIDE_MAX = 1.5
const gait = new Map()          // 每个动作量一次：{ speed, mean: { 骨头名: 四元数 } }

const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3()
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), s1 = new T.Vector3()
const m1 = new T.Matrix4()

/** 世界坐标里先转 q，再换回骨头自己的坐标；然后把它和它下面的骨头的位置重算一遍。 */
const tq = new T.Quaternion(), tp = new T.Quaternion(), tv = new T.Vector3(), ts = new T.Vector3()
function turnWorld(bone, q) {
  bone.parent.matrixWorld.decompose(tv, tp, ts)
  tq.copy(tp).invert().multiply(q).multiply(tp)
  bone.quaternion.premultiply(tq)
  bone.updateMatrixWorld(true)
}
const at = (o, out) => out.setFromMatrixPosition(o.matrixWorld)

/** 量一个走路动作：脚踩在地上那几帧，脚往后退得多快（模型自己的单位，每秒）；顺便记下大腿小腿的平均姿势。 */
function measure(root, clip, legs) {
  if (gait.has(clip.uuid)) return gait.get(clip.uuid)
  const mx = new T.AnimationMixer(root), a = mx.clipAction(clip).play()
  const N = 96, dt = clip.duration / N, feet = [legs.footL, legs.footR], tr = [[], []]
  const sum = Object.fromEntries(['thighL', 'thighR', 'shinL', 'shinR'].map(n => [n, new T.Vector4()]))
  for (let i = 0; i <= N; i++) {
    mx.setTime(i * dt)
    root.updateMatrixWorld(true)
    m1.copy(root.matrixWorld).invert()
    feet.forEach((f, k) => { if (f) { at(f, v1).applyMatrix4(m1); tr[k].push([v1.y, v1.z]) } })
    for (const n in sum) if (legs[n]) { const q = legs[n].quaternion, s = sum[n]; const sg = s.x * q.x + s.y * q.y + s.z * q.z + s.w * q.w < 0 ? -1 : 1; s.x += q.x * sg; s.y += q.y * sg; s.z += q.z * sg; s.w += q.w * sg }
  }
  a.stop(); mx.uncacheRoot(root)
  const vel = []
  for (const t of tr) {
    if (t.length < 3) continue
    const ys = t.map(p => p[0]), lo = Math.min(...ys), hi = Math.max(...ys), th = lo + (hi - lo) * 0.25
    for (let i = 1; i < t.length; i++) if (t[i][0] <= th && t[i - 1][0] <= th) vel.push(-(t[i][1] - t[i - 1][1]) / dt)
  }
  vel.sort((a, b) => a - b)
  // 第十三轮查出来的：Blender 脚本做的几个走路动作，脚是抬着往后、踩着往前的（像倒着放的录像）。
  //   量出来是负数就把这个动作倒着放，脚就是踩着往后蹬、抬起来往前迈了
  const med = vel.length > 3 ? vel[vel.length >> 1] : 0, dir = med < 0 ? -1 : 1, speed = Math.abs(med)
  const mean = {}
  for (const n in sum) { const s = sum[n]; mean[n] = new T.Quaternion(s.x, s.y, s.z, s.w).normalize() }
  const g = { speed: speed > 0.02 ? speed : 0, dir, mean }
  gait.set(clip.uuid, g)
  return g
}

/** 一个很简单的可重复的随机数（每只猴子一串）。 */
function rand(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

/** 弹簧：x 追 target，k 越大越快，c 越大越不晃。 */
function spring(x, target, dt, k, c) { x.v += (k * (target - x.p) - c * x.v) * dt; x.p += x.v * dt }
const S = (p = 0) => ({ p, v: 0 })

/**
 * root：模型；mixer：它的动作混合器；clips：{ 名字: 动作 }。
 * o：{ seed, curious（0 到 1，多爱东张西望）, tempo（多快换一个看的东西）, fidget（站着晃多少）, breath（每秒呼吸几次）, dangly（奥兰：手脚甩） }
 */
export function makeLife(root, mixer, clips, o = {}) {
  const R = rand(o.seed || 7)
  const B = n => root.getObjectByName(n) || null
  const bone = {}
  for (const n of ['hips', 'spine', 'neck', 'head', 'tail', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'upperarmL', 'upperarmR', 'forearmL', 'forearmR']) bone[n] = B(n)
  const me = {
    curious: o.curious ?? 0.4 + R() * 0.6,
    tempo: o.tempo ?? 0.7 + R() * 0.7,
    fidget: o.fidget ?? 0.5 + R() * 1.0,
    breath: o.breath ?? 0.5 + R() * 0.25,
    phase: R() * 10, sway: [R() * 9, R() * 9, R() * 9, R() * 9],
  }
  // 量一下每个走路动作
  const loco = {}
  for (const n in LOCO) if (clips[n]) loco[n] = measure(root, clips[n], bone)
  const rate = {}               // 每个走路动作现在放多快（慢慢追目标）
  let amp = 1                   // 步幅放大多少

  // 动起来的情况
  const was = new T.Vector3(), vel = new T.Vector3(), velWas = new T.Vector3(), fwd = new T.Vector3(), acc = new T.Vector3()
  let idleT = R() * 20
  // 改过的骨头：动作里没有这根骨头的轨道时，下一帧先还原，不然转动会一帧帧累积起来
  const touched = Object.values(bone).filter(Boolean), saved = touched.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()])
  let first = true, speedW = 0, yawWas = 0, yawRate = 0, exert = 0, breathT = R() * 6
  // 视线
  const look = { yaw: S(), pitch: S(), roll: S(), hold: R() * 2, kind: 'rest', p: new T.Vector3(), gy: 0, gp: 0, tilt: 0, tiltT: 0 }
  const tail = { yaw: S(), pitch: S() }, leanS = S(), bank = S()
  const limbs = { ax: S(), az: S() }
  const leg = { L: 0, R: 0, drop: 0 }
  let lastClip = ''

  function motion(dt) {
    root.updateWorldMatrix(true, false)
    root.matrixWorld.decompose(v1, q1, s1)
    const scale = s1.x || 1
    fwd.set(0, 0, 1).applyQuaternion(q1)
    const yaw = Math.atan2(fwd.x, fwd.z)
    if (first || v1.distanceTo(was) > 2) { was.copy(v1); yawWas = yaw; first = false }
    vel.copy(v1).sub(was).divideScalar(Math.max(dt, 1e-4))
    was.copy(v1)
    const h = Math.hypot(vel.x, vel.z)
    speedW += (h - speedW) * Math.min(1, dt * 10)
    let dy = yaw - yawWas; dy = ((dy % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI
    yawWas = yaw
    yawRate += (dy / Math.max(dt, 1e-4) - yawRate) * Math.min(1, dt * 8)
    exert = Math.min(1, Math.max(0, exert + (speedW > 1.6 ? dt * 0.22 : speedW > 0.6 ? dt * 0.04 : -dt * 0.07)))
    return scale
  }

  /** 走路动作的播放速度对上身子真正移动的快慢。 */
  function pace(dt, scale) {
    const speedL = speedW / scale
    let best = null, bw = 0
    for (const n in loco) {
      const g = loco[n], act = mixer.existingAction(clips[n])
      if (!act || !act.isRunning() || !g.speed) continue
      const w = act.getEffectiveWeight()
      if (speedL < 0.05) { rate[n] = undefined; act.timeScale = g.dir * Math.abs(act.timeScale); continue }      // 原地踏步就照原来的速度放（方向对）
      const need = speedL / g.speed, cap = LOCO[n]
      const target = Math.min(cap, Math.max(0.35, need / Math.min(STRIDE_MAX, Math.max(1, need / cap))))
      rate[n] = rate[n] === undefined ? target : rate[n] + (target - rate[n]) * Math.min(1, dt * 6)
      act.timeScale = g.dir * rate[n]
      if (w > bw) { bw = w; best = { n, k: Math.min(STRIDE_MAX, Math.max(1, need / cap)), w } }
    }
    const want = best ? 1 + (best.k - 1) * best.w : 1
    amp += (want - amp) * Math.min(1, dt * 5)
    return best
  }

  function stride(best) {
    if (!best || amp < 1.01) return
    const g = loco[best.n]
    for (const n of ['thighL', 'thighR', 'shinL', 'shinR']) {
      const b = bone[n]; if (!b) continue
      q2.copy(g.mean[n]).slerp(b.quaternion, amp)
      b.quaternion.copy(q2)
    }
  }

  function chooseLook(ctx, moving) {
    const cand = ctx.interest ? ctx.interest() : []
    const opts = []
    if (moving > 0.3) opts.push(['ahead', 3 * moving])
    opts.push(['glance', 0.4 + me.curious])
    opts.push(['rest', 0.6 + (1 - me.curious) * 0.6])
    for (const c of cand) opts.push([c, c.w])
    let sum = 0; for (const x of opts) sum += x[1]
    let r = R() * sum, pick = opts[0][0]
    for (const x of opts) { r -= x[1]; if (r <= 0) { pick = x[0]; break } }
    look.tilt = 0
    if (typeof pick === 'string') {
      look.kind = pick
      look.gy = pick === 'glance' ? (R() * 2 - 1) * 1.1 : (R() * 2 - 1) * 0.12
      look.gp = pick === 'glance' ? (R() * 2 - 1) * 0.35 : -0.05 - R() * 0.1
      look.hold = (pick === 'glance' ? 0.6 + R() * 1.4 : 1 + R() * 3) / me.tempo
    } else {
      look.kind = 'point'; look.p.copy(pick.p)
      look.hold = (1.4 + R() * 3.6) / me.tempo
      if (R() < 0.35 * me.curious + (pick.tilt || 0)) look.tilt = (R() < 0.5 ? -1 : 1) * (0.14 + R() * 0.16)
    }
    look.tiltT = 0.8 + R() * 1.2
  }

  function gaze(dt, ctx, moving, weight) {
    look.hold -= dt
    if (look.hold <= 0) chooseLook(ctx, moving)
    look.tiltT -= dt
    let gy = 0, gp = 0
    if (look.kind === 'ahead') { gy = Math.max(-0.7, Math.min(0.7, yawRate * 0.28)); gp = -0.12 }
    else if (look.kind === 'point') {
      at(bone.head, v2)
      v3.copy(look.p).sub(v2).applyQuaternion(q2.copy(q1).invert())
      gy = Math.atan2(v3.x, v3.z); gp = Math.atan2(v3.y, Math.hypot(v3.x, v3.z))
      if (Math.abs(gy) > 1.9) { look.hold = Math.min(look.hold, 0.2) }       // 在身后就别扭着看了，换一个
      gy = Math.max(-1.2, Math.min(1.2, gy))
    } else { gy = look.gy; gp = look.gp }
    // 眼神不是钉死的：一点点小的游移
    const t = breathT * 0.8 + me.phase
    gy += 0.03 * Math.sin(t * 1.7) + 0.02 * Math.sin(t * 3.1)
    gp = Math.max(-0.6, Math.min(0.5, gp + 0.02 * Math.sin(t * 2.3)))
    spring(look.yaw, gy * weight, dt, 70, 15)
    spring(look.pitch, gp * weight, dt, 60, 14)
    spring(look.roll, (look.tiltT > 0 ? look.tilt : 0) * weight, dt, 25, 8)
  }

  function applyLook(lean, sway) {
    const Y = look.yaw.p, P = look.pitch.p, Rl = look.roll.p
    const share = [['spine', 0.15, 0, 0], ['neck', 0.35, 0.4, 0], ['head', 0.5, 0.6, 1]]
    for (const [n, ys, ps, rs] of share) {
      const b = bone[n]; if (!b) continue
      // 往哪个方向看：身子朝向再转 yaw
      fwd.set(0, 0, 1).applyQuaternion(q1); fwd.y = 0; fwd.normalize()
      q2.setFromAxisAngle(UP, Y * ys + (n === 'spine' ? sway.yaw : 0))
      v2.copy(fwd).applyQuaternion(q2)
      v3.crossVectors(v2, UP).normalize()          // 抬头低头的轴
      q3.setFromAxisAngle(v3, P * ps + (n === 'spine' ? lean + sway.pitch : 0))
      q2.premultiply(q3)
      const roll = Rl * rs + (n === 'spine' ? sway.roll : 0)
      if (roll) { q3.setFromAxisAngle(v2, roll); q2.premultiply(q3) }
      turnWorld(b, q2)
    }
  }

  function legsToGround(dt, ctx) {
    const { thighL, shinL, footL, thighR, shinR, footR, hips } = bone
    if (!thighL || !shinL || !footL || !thighR || !shinR || !footR) return
    const ry = was.y
    const off = {}
    for (const [k, f] of [['L', footL], ['R', footR]]) {
      at(f, v2)
      const gy = ctx.ground(v2.x, v2.z, ry)
      let d = Number.isFinite(gy) ? gy - ry : 0
      d = Math.max(-0.06, Math.min(0.05, d))
      leg[k] += (d - leg[k]) * Math.min(1, dt * 12)
      off[k] = leg[k]
    }
    const drop = Math.min(0, Math.min(off.L, off.R)) * 0.6
    leg.drop += (drop - leg.drop) * Math.min(1, dt * 10)
    if (Math.abs(leg.drop) > 0.002 && hips) {
      hips.parent.matrixWorld.decompose(v5, q2, s1)
      v2.set(0, leg.drop / (s1.y || 1), 0).applyQuaternion(q2.invert())
      hips.position.add(v2); hips.updateMatrixWorld(true)
    }
    for (const [k, a, b, c] of [['L', thighL, shinL, footL], ['R', thighR, shinR, footR]]) {
      if (Math.abs(off[k] - leg.drop) < 0.003) continue
      at(c, v4); v4.y += off[k] - leg.drop
      reach(a, b, c, v4)
    }
  }

  /** 两节腿：弯膝盖让大腿根到脚的距离合适，再转大腿让脚对准目标。 */
  function reach(a, b, c, target) {
    const A = at(a, new T.Vector3()), Bp = at(b, new T.Vector3()), C = at(c, new T.Vector3())
    const la = A.distanceTo(Bp), lb = Bp.distanceTo(C)
    const d = Math.max(Math.abs(la - lb) + 1e-4, Math.min(la + lb - 1e-4, A.distanceTo(target)))
    v1.copy(A).sub(Bp); v2.copy(C).sub(Bp)
    const cur = v1.angleTo(v2), want = Math.acos(Math.max(-1, Math.min(1, (la * la + lb * lb - d * d) / (2 * la * lb))))
    v3.crossVectors(v1, v2)
    if (v3.lengthSq() > 1e-10) { q1.setFromAxisAngle(v3.normalize(), want - cur); turnWorld(b, q1) }
    at(c, C)
    v1.copy(C).sub(A).normalize(); v2.copy(target).sub(A).normalize()
    q1.setFromUnitVectors(v1, v2); turnWorld(a, q1)
  }

  const out = {
    me, get speed() { return speedW }, get exert() { return exert }, get stride() { return amp },
    rates: rate, gait: loco, look, tail,
    /**
     * ctx：{ near（离镜头近才做细的）, interest()（[{ p, w, tilt }] 想看的东西）, ground(x, z, y)（脚下的地）,
     *        grounded（站在地上）, still（这一会儿不要东张西望，0 到 1）, sleeping, toy（白天的奥兰：不呼吸、不看，只有手脚甩） }
     */
    update(dt, ctx = {}) {
      const scale = motion(dt)
      const best = pace(dt, scale)
      touched.forEach((b, i) => { b.position.copy(saved[i][0]); b.quaternion.copy(saved[i][1]); b.scale.copy(saved[i][2]) })
      mixer.update(dt)
      touched.forEach((b, i) => { saved[i][0].copy(b.position); saved[i][1].copy(b.quaternion); saved[i][2].copy(b.scale) })
      idleT += dt
      if (ctx.near === false) return
      root.updateWorldMatrix(false, true)
      root.matrixWorld.decompose(v1, q1, s1)
      const moving = Math.min(1, speedW / (0.25 * scale / 0.52))
      stride(best)
      // 呼吸
      const sleeping = !!ctx.sleeping
      const hz = sleeping ? me.breath * 0.55 : me.breath * (1 + 1.7 * exert)
      breathT += dt * hz * 2 * Math.PI
      const toy = !!ctx.toy
      const deep = toy ? 0 : (sleeping ? 0.03 : 0.016) * (1 + 0.8 * exert)
      const b = Math.sin(breathT), bb = b > 0 ? b : b * 0.7            // 吸气快、呼气慢一点
      if (bone.spine && bone.neck) { bone.spine.scale.setScalar(1 + deep * bb); bone.neck.scale.setScalar(1 / (1 + deep * bb)) }
      // 站着时轻轻晃；走起来往前倾、拐弯往里压
      const idle = toy ? 0 : (1 - moving) * me.fidget * (sleeping ? 0.25 : 1), t = idleT * 0.55 * me.tempo + me.phase
      const sw = me.sway
      spring(bank, Math.max(-0.12, Math.min(0.12, yawRate * speedW * 0.05)), dt, 50, 12)
      const sway = {
        yaw: idle * (0.045 * Math.sin(t * 0.9 + sw[0]) + 0.025 * Math.sin(t * 2.3 + sw[1]) + 0.012 * Math.sin(t * 5.17 + sw[3])),
        roll: idle * (0.035 * Math.sin(t * 0.7 + sw[2]) + 0.015 * Math.sin(t * 1.9 + sw[3])) - bank.p,
        // 吸气时胸口挺一点
        pitch: idle * (0.02 * Math.sin(t * 1.3 + sw[1]) + 0.01 * Math.sin(t * 3.7 + sw[0])) - (toy ? 0 : 0.012 * bb * (sleeping ? 1.5 : 1)),
      }
      acc.copy(vel).sub(velWas).divideScalar(Math.max(dt, 1e-4)); velWas.copy(vel)
      if (acc.length() > 40) acc.setLength(40)
      const fwdAcc = acc.x * fwd.x + acc.z * fwd.z
      // 往前倾也慢慢来：急停时身子先往前一冲再直起来，不是一下子折过去
      spring(leanS, -Math.max(-0.12, Math.min(0.12, 0.04 * moving + fwdAcc * 0.012)), dt, 60, 11)
      const lean = leanS.p
      // 视线
      const clip = ctx.clip || ''
      const quiet = sleeping ? 0 : clip === 'look_up' ? 0.25 : ['eat', 'drink', 'groom', 'count', 'stir', 'feed'].includes(clip) ? 0.45 : 1
      const weight = toy ? 0 : quiet * (1 - (ctx.still || 0))
      if (clip !== lastClip) { lastClip = clip; if (look.kind === 'ahead' && moving < 0.3) look.hold = 0 }
      gaze(dt, ctx, moving, weight)
      if (bone.head) applyLook(lean, sway)
      // 尾巴：拐弯时甩向外侧，跑起来翘一点，停下来晃两下
      if (bone.tail) {
        spring(tail.yaw, Math.max(-0.6, Math.min(0.6, -yawRate * 0.22)) + 0.12 * idle * Math.sin(t * 1.1 + sw[2]), dt, 38, 3.5)
        spring(tail.pitch, -0.25 * moving - Math.max(-0.3, Math.min(0.3, acc.y * 0.03)), dt, 45, 4)
        fwd.set(0, 0, 1).applyQuaternion(q1); fwd.y = 0; fwd.normalize()
        q2.setFromAxisAngle(UP, tail.yaw.p)
        v3.crossVectors(fwd, UP).normalize(); q3.setFromAxisAngle(v3, tail.pitch.p); q2.premultiply(q3)
        turnWorld(bone.tail, q2)
      }
      // 奥兰：被抱着、被拖着时手脚跟着惯性甩
      if (o.dangly) {
        q2.copy(q1).invert(); v3.copy(acc).applyQuaternion(q2)
        spring(limbs.az, Math.max(-0.7, Math.min(0.7, -v3.z * 0.05)) + 0.06 * Math.sin(breathT * 0.5), dt, 28, 3)
        spring(limbs.ax, Math.max(-0.5, Math.min(0.5, v3.x * 0.05 + yawRate * 0.15)), dt, 28, 3)
        fwd.set(0, 0, 1).applyQuaternion(q1); v4.crossVectors(fwd, UP).normalize()
        for (const [n, k] of [['upperarmL', 1], ['upperarmR', 1], ['thighL', 0.6], ['thighR', 0.6]]) {
          const bb2 = bone[n]; if (!bb2) continue
          q2.setFromAxisAngle(v4, limbs.az.p * k); q3.setFromAxisAngle(fwd, limbs.ax.p * k); q2.premultiply(q3)
          turnWorld(bb2, q2)
        }
      }
      if (ctx.ground && ctx.grounded) legsToGround(dt, ctx)
      else { leg.L *= 0.8; leg.R *= 0.8; leg.drop *= 0.8 }
    },
  }
  return out
}
