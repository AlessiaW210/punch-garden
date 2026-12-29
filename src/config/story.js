// 神奇叶子的名字、颜色、使命和形状。改名字和使命只改这里（和 docs/world-design.md 保持一致）。
// slot 是它在神树叶序里的位置：0 是最顶上的新叶，越大越老、越低。

// 叶子的几种形状
export const SHAPES = {
  // 低、平、宽，两半向上折成兜，叶尖上翘：能坐能躺
  cradle: { rise: 0.42, droop: 0.95, curl: 1.15, fold: -0.55, width: 0.46, grow: 1.05, petiole: 0.2 },
  // 长长地斜下去，叶尖微翘：滑梯
  slide: { rise: 0.15, droop: 0.75, curl: 0.35, fold: -0.35, width: 0.36, grow: 1.3, petiole: 0.12 },
  // 斜着向上张开：风筝
  kite: { rise: 0.95, droop: 0.7, curl: 0.2, fold: -0.25, width: 0.5, grow: 1.0, petiole: 0.2 },
  // 高高立着：星星叶
  tall: { rise: 1.25, droop: 0.5, curl: 0, fold: 0.15, width: 0.38, grow: 1.0, petiole: 0.15 },
  // 一般的叶形，但完整不撕
  plain: { rise: 0.75, droop: 1.1, curl: 0.3, fold: 0.1, width: 0.42, grow: 1.05, petiole: 0.16 },
}

export const MAGIC_LEAVES = [
  { id: 'star', slot: 1, shape: 'tall', name: '星星叶', glow: 0xc9b8ff,
    text: '长在最高处。夜里叶脉亮起来，给看雪、看星星的伙伴照路。' },
  { id: 'kite', slot: 3, shape: 'kite', name: '飞叶', glow: 0x8fd8ff,
    text: '折起来像风筝，载着 Punch 飞到别的山头去看朝霞。' },
  { id: 'memory', slot: 5, shape: 'plain', name: '回忆叶', glow: 0xffa8c8,
    text: '叶面上会浮现 Punch 在人间被爱过的画面。' },
  { id: 'cradle', slot: 7, shape: 'cradle', name: '摇篮叶', glow: 0xffc865,
    text: '治愈的叶子。躺上去会被轻轻摇着睡着，醒来时难过就轻了。' },
  { id: 'dew', slot: 9, shape: 'cradle', name: '露水叶', glow: 0x7fe0e8,
    text: '每天清晨在叶心攒一捧甜甜的露水，想喝就喝。' },
  { id: 'fruit', slot: 11, shape: 'cradle', name: '果篮叶', glow: 0xff9a6a,
    text: '替 Punch 收着山里的野果，每天都有新的。' },
  { id: 'slide', slot: 13, shape: 'slide', name: '滑梯叶', glow: 0xb8f07a,
    text: '长长地斜下去，从树冠一路滑到溪边。' },
]

export const TREE_DOOR = {
  name: '树里的世界',
  text: '假茎根部有一扇小门，只有小猴子钻得进去。门后面是另一个世界（下一步做）。',
}
