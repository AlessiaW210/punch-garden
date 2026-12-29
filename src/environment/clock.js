// 花园里的时间：年、月、日、二十四小时，二十四节气，四季。
// 一年 12 个月，一个月 30 天。四季照节气分：立春到立夏之前是春（2 到 4 月），立夏起是夏（5 到 7 月），
// 立秋起是秋（8 到 10 月），立冬起是冬（11 月到来年 1 月）。每个月前 15 天是第一个节气，后 15 天是第二个。
import { DAY_KEYS } from '../config/palette.js'
import { clamp } from '../kit/tools.js'
import * as T from 'three'

const TERMS = [
  ['小寒', '大寒'], ['立春', '雨水'], ['惊蛰', '春分'], ['清明', '谷雨'], ['立夏', '小满'], ['芒种', '夏至'],
  ['小暑', '大暑'], ['立秋', '处暑'], ['白露', '秋分'], ['寒露', '霜降'], ['立冬', '小雪'], ['大雪', '冬至'],
]
const SEASON_OF_MONTH = ['winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter']
const PARTS = [[5, '凌晨'], [7, '清晨'], [11, '上午'], [13, '中午'], [17, '下午'], [19.5, '傍晚'], [23, '夜里'], [24, '深夜']]

export const SPEEDS = { pause: 0, slow: 12, fast: 360 }   // 每过一秒现实时间，花园里过多少分钟

export class Clock {
  constructor({ month = 4, day = 5, hour = 7.5 } = {}) {
    this.minutes = ((month - 1) * 30 + (day - 1)) * 1440 + hour * 60
    this.speed = SPEEDS.slow
  }
  advance(seconds) { this.minutes += seconds * this.speed }
  get hour() { return (this.minutes / 60) % 24 }
  get dayOfYear() { return Math.floor(this.minutes / 1440) % 360 }
  get year() { return 1 + Math.floor(this.minutes / (1440 * 360)) }
  get month() { return 1 + Math.floor(this.dayOfYear / 30) }
  get day() { return 1 + this.dayOfYear % 30 }
  get term() { return TERMS[this.month - 1][this.day <= 15 ? 0 : 1] }
  get season() { return SEASON_OF_MONTH[this.month - 1] }
  get part() { return PARTS.find(([h]) => this.hour < h)[1] }

  /** 跳到某个季节的第一个节气那天，保留现在的钟点。 */
  jumpToSeason(season) {
    const month = { spring: 2, summer: 5, autumn: 8, winter: 11 }[season]
    const yearStart = (this.year - 1) * 360 * 1440
    this.minutes = yearStart + (month - 1) * 30 * 1440 + this.hour * 60
  }
  setHour(h) { this.minutes = Math.floor(this.minutes / 1440) * 1440 + h * 60 }

  label() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour % 1) * 60)
    return `第${this.year}年 ${this.month}月${this.day}日 · ${this.term} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${this.part}`
  }
}

/** 某个钟点的光：在 DAY_KEYS 的关键帧之间平滑过渡。返回颜色都是 T.Color。 */
export function lightAt(hour) {
  let k = 0
  while (k < DAY_KEYS.length - 2 && DAY_KEYS[k + 1].h <= hour) k++
  const a = DAY_KEYS[k], b = DAY_KEYS[k + 1]
  let t = clamp((hour - a.h) / (b.h - a.h))
  t = t * t * (3 - 2 * t)
  const c = key => new T.Color(a[key]).lerp(new T.Color(b[key]), t)
  const n = key => a[key] + (b[key] - a[key]) * t
  return { sky: c('sky'), ground: c('ground'), hemi: n('hemi'), sun: c('sun'), sunI: n('sunI'), fill: c('fill'), fillI: n('fillI'), bg: c('bg'), night: n('night') }
}

/** 太阳（白天）和月亮（夜里）的方向，按夜晚程度混合，免得天一黑影子突然跳。 */
export function lightDirection(hour, night) {
  const a = ((hour - 6) / 12) * Math.PI
  const sun = new T.Vector3(Math.cos(a) * 0.9, Math.max(0.12, Math.sin(a)), 0.45).normalize()
  const moon = new T.Vector3(-0.45, 0.85, 0.4).normalize()
  return sun.lerp(moon, night).normalize()
}
