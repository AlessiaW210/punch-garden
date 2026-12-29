// Punch 的比例参考：一只坐着的小猴，只用几个圆团拼出来，用来看叶子够不够大、坐不坐得下。
// 正式的 Punch 以后单独设计。
import * as T from 'three'
import { Batch } from '../../kit/tools.js'
import { COLOR } from '../../config/palette.js'
import { SIZE } from '../../config/scale.js'

export function makePunch(grain) {
  const s = SIZE.punch / 0.42
  const B = new Batch()
  const fur = new T.Color(COLOR.fur), light = new T.Color(COLOR.furLight), face = new T.Color(COLOR.face), eye = new T.Color(COLOR.eye)
  B.puff(fur, 0, 0.13 * s, 0, 0.13 * s, 0.14 * s, 0.12 * s)                  // 身子
  B.puff(light, 0, 0.12 * s, 0.07 * s, 0.08 * s, 0.09 * s, 0.05 * s)          // 肚子
  B.puff(fur, 0, 0.32 * s, 0.01 * s, 0.11 * s)                                // 头
  B.puff(face, 0, 0.31 * s, 0.085 * s, 0.075 * s, 0.07 * s, 0.045 * s)        // 脸
  B.puff(face, -0.1 * s, 0.34 * s, 0, 0.035 * s, 0.04 * s, 0.02 * s)          // 耳朵
  B.puff(face, 0.1 * s, 0.34 * s, 0, 0.035 * s, 0.04 * s, 0.02 * s)
  B.dot(eye, -0.03 * s, 0.33 * s, 0.125 * s, 0.013 * s)
  B.dot(eye, 0.03 * s, 0.33 * s, 0.125 * s, 0.013 * s)
  B.puff(fur, -0.09 * s, 0.05 * s, 0.09 * s, 0.05 * s, 0.04 * s, 0.08 * s)    // 腿
  B.puff(fur, 0.09 * s, 0.05 * s, 0.09 * s, 0.05 * s, 0.04 * s, 0.08 * s)
  B.puff(fur, -0.11 * s, 0.17 * s, 0.05 * s, 0.035 * s, 0.08 * s, 0.035 * s, 0, 0.4)  // 手
  B.puff(fur, 0.11 * s, 0.17 * s, 0.05 * s, 0.035 * s, 0.08 * s, 0.035 * s, 0, 0.4)
  B.beam(fur, 0, 0.05 * s, -0.1 * s, 0.08 * s, 0.03 * s, -0.28 * s, 0.018 * s)   // 尾巴
  return B.mesh(grain.apply(new T.MeshLambertMaterial({ vertexColors: true }), 'walls'))
}
