// 成片的林子（第八轮，2026-12-18）：一片枫林（「停车坐爱枫林晚，霜叶红于二月花」），一条银杏大道，几处丹桂院子，山坡上漫山的枫和银杏。
// 树一年四季都在，秋天才红透。这里只挑位置，树的样子在 trees.js。
// 这个文件是自己新写的。
import { rng } from '../../kit/tools.js'
import { LAYOUT, PLACES, FIELDS, ROAD_LINES, MOUNTAINS, pathDist, placeDist, riverDist, lakeDist, coastR, RIVER_LINES, LAKES } from '../../config/layout.js'
import { islandY, mountainH } from '../terrain/island.js'

export const GROVE = { maple: null, ginkgo: [], osmanthus: [] }
const open = (x, z, road = 1.4) => pathDist(x, z) > road && placeDist(x, z).d > 1 && riverDist(x, z) > 4.6 && lakeDist(x, z).d > 1.5 && Math.hypot(x, z) > LAYOUT.garden + 3 && Math.hypot(x, z) < Math.min(LAYOUT.island - 6, coastR(x, z) - 13) && !FIELDS.some(F => Math.hypot(F.x - x, F.z - z) < 11.5)

export function groveSpots(old) {
  const draw = rng('groves'), out = []
  const gap = (x, z, d) => !old.some(t => Math.abs(t.x - x) < d && Math.abs(t.z - z) < d) && !out.some(t => Math.hypot(t.x - x, t.z - z) < d)
  const add = (kind, x, z, s) => out.push({ kind, x, y: islandY(x, z) - 0.03, z, s, turn: draw() * 6.28 })
  // 枫林：找岛上最空、又不太远的一片坡地，当中留一块空地（扫树叶、坐着看晚霞）
  let best = -1
  for (let k = 0; k < 900; k++) {
    const a = draw() * 6.283, r = 27 + draw() * 42, x = Math.sin(a) * r, z = Math.cos(a) * r
    let n = 0
    for (let i = 0; i < 44; i++) { const b = i * 2.399, d = 11 * Math.sqrt(i / 44), X = x + Math.sin(b) * d, Z = z + Math.cos(b) * d; if (open(X, Z) && mountainH(X, Z) < 1.2 && !old.some(t => Math.abs(t.x - X) < 0.9 && Math.abs(t.z - Z) < 0.9)) n += d < 4 ? 2 : 1 }
    n -= r * 0.06 + Math.max(0, pathDist(x, z) - 8) * 0.5
    if (n > best) { best = n; GROVE.maple = { x, z, r: 11, clear: 3.6 } }
  }
  const M = GROVE.maple
  for (let k = 0, n = 0; k < 900 && n < 64; k++) {
    const b = draw() * 6.283, d = M.clear + 0.8 + Math.sqrt(draw()) * 9.5, x = M.x + Math.sin(b) * d, z = M.z + Math.cos(b) * d
    if (!open(x, z) || !gap(x, z, 1.7)) continue
    add('maple', x, z, 0.95 + draw() * 0.65); n++
  }
  // 空地里别的树挪走不了，就把空地中心让给它们；空地上的旧树在 main.js 里去掉
  // 银杏大道：选两条长路，两边一棵接一棵
  for (const R of ROAD_LINES.filter(r => (r.from === 'hub2' && r.to === 'snow') || (r.from === 'hub0' && r.to === 'food') || (r.from === 'hub3' && r.to === 'village-west'))) {
    for (let i = 5; i < R.line.length - 5; i += 7) for (const s of [-1, 1]) {
      const p = R.line[i], x = p.x + p.dz * 2 * s, z = p.z - p.dx * 2 * s
      if (!open(x, z, 1.6) || !gap(x, z, 1.5)) continue
      add('ginkgo', x, z, 0.85 + draw() * 0.35); GROVE.ginkgo.push({ x, z })
    }
  }
  // 丹桂：村口、美食天地、观星台、秋千乐园外面围着种
  for (const p of PLACES.filter(p => ['village-east', 'village-west', 'food', 'swing', 'stars'].includes(p.id))) for (let k = 0, n = 0; k < 120 && n < 9; k++) {
    const b = draw() * 6.283, d = p.size + 1.6 + draw() * 3.4, x = p.x + Math.sin(b) * d, z = p.z + Math.cos(b) * d
    if (!open(x, z) || !gap(x, z, 1.9)) continue
    add('osmanthus', x, z, 0.95 + draw() * 0.45); GROVE.osmanthus.push({ x, z }); n++
  }
  // 漫山：外圈的山坡上再添一层枫和银杏
  for (const m of MOUNTAINS.filter(m => m.outer && !['snow', 'danxia', 'bamboo', 'tea', 'rice'].includes(m.theme))) for (let k = 0, n = 0; k < 90 && n < 13; k++) {
    const b = draw() * 6.283, d = m.r * (0.35 + draw() * 0.95), x = m.x + Math.sin(b) * d, z = m.z + Math.cos(b) * d
    if (!open(x, z) || !gap(x, z, 1.8)) continue
    add(draw() < 0.7 ? 'maple' : 'ginkgo', x, z, 0.7 + draw() * 0.5); n++
  }
  return out
}

/** 第十轮：河边和湖边的垂柳。隔一段一棵，枝条探到水面上。 */
export function willowSpots(old) {
  const out = [], draw = rng('willows')
  const tryAt = (x, z) => {
    if (pathDist(x, z) < 1.7 || placeDist(x, z).d < 1.2 || Math.hypot(x, z) < LAYOUT.garden + 2.5 || Math.hypot(x, z) > coastR(x, z) - 13 || mountainH(x, z) > 1.4) return
    if (old.some(t => Math.hypot(t.x - x, t.z - z) < 2.1) || out.some(t => Math.hypot(t.x - x, t.z - z) < 4.2)) return
    out.push({ kind: 'willow', x, z, y: islandY(x, z) - 0.04, s: 0.95 + 0.35 * draw(), turn: draw() * 6.28 })
  }
  for (const R of RIVER_LINES) for (let i = 10, s = 1; i < R.line.length - 12; i += 8, s = -s) { const p = R.line[i], o = p.w + 1.25 + 0.4 * draw(); tryAt(p.x + p.dz * o * s, p.z - p.dx * o * s) }
  for (const L of LAKES) for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28, u = Math.cos(a) * (L.rx + 1.3), w = Math.sin(a) * (L.rz + 1.3); tryAt(L.x + Math.cos(L.turn) * u + Math.sin(L.turn) * w, L.z - Math.sin(L.turn) * u + Math.cos(L.turn) * w) }
  return out
}
