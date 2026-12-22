// 只在开发时用（不放进网页）：量脚底打滑、站着时的姿势重复、动作切换时的跳变。
import * as T from 'three'
const v = new T.Vector3()
export function feet(root) { return ['footL', 'footR'].map(n => root.getObjectByName(n)) }
/** 每帧调用 sample()，最后 report() 给出每一步的打滑（厘米，按世界尺寸）。 */
export function slipMeter(root, ground) {
  const F = feet(root), tr = F.map(() => [])
  return {
    sample() { root.updateWorldMatrix(true, true); F.forEach((f, i) => { f.getWorldPosition(v); tr[i].push([v.x, ground ? v.y - ground(v.x, v.z, v.y + 0.3) : v.y, v.z]) }) },
    report() {
      const steps = []
      for (const t of tr) {
        if (t.length < 10) continue
        const ys = t.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), th = lo + Math.max(0.004, (hi - lo) * 0.2)
        let run = 0, n = 0
        for (let i = 1; i < t.length; i++) {
          const st = t[i][1] <= th && t[i - 1][1] <= th
          if (st) { run += Math.hypot(t[i][0] - t[i - 1][0], t[i][2] - t[i - 1][2]); n++ }
          else if (n) { if (n >= 2) steps.push(run); run = 0; n = 0 }
        }
        if (n >= 2) steps.push(run)
      }
      steps.sort((a, b) => a - b)
      const avg = steps.reduce((a, b) => a + b, 0) / (steps.length || 1)
      return { steps: steps.length, avgCm: +(avg * 100).toFixed(1), medianCm: +((steps[steps.length >> 1] || 0) * 100).toFixed(1) }
    },
  }
}
/** 姿势指纹：所有骨头的本地旋转拼起来。 */
export function pose(root) { const a = []; root.traverse(o => { if (o.isBone) a.push(...o.quaternion.toArray()) }); return a }
export function poseGap(a, b) { let s = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3]); s = Math.max(s, 2 * Math.acos(Math.min(1, d))) } return s }
