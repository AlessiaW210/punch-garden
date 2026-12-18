// 颜色表。造型文件里不写色值，都从这里取。
export const COLOR = {
  // 叶子
  leaf: 0x4f9e2c,          // 正常的叶片
  leafYoung: 0x8ccd45,     // 新叶，偏黄绿
  leafDry: 0x9a7340,       // 枯边、枯叶
  leafYellow: 0xc9b24a,    // 将枯未枯的黄边
  midrib: 0xc8d27e,        // 叶脉和叶柄，浅黄绿
  blotch: 0x7a2f3a,        // 小香蕉叶子上的紫红斑
  cigar: 0xb6cf6a,         // 卷着的新叶
  // 假茎
  stem: 0x86a548,
  stemSpot: 0x4b3a2c,
  sheath: 0x8d6c45,        // 下部干枯的叶鞘
  // 果串
  peduncle: 0x6f7d3a,
  ripe: 0xe9c94a,          // 熟的香蕉
  unripe: 0x9fbf3e,        // 青香蕉
  fruitTip: 0x3b2a1c,
  heart: 0x7a2540,         // 花苞
  heartLight: 0xa8445a,
  flower: 0xf1d37a,
  // 转台
  soil: 0x5a4330,
  grass: 0x5d8038,
  grassLight: 0x7fa24a,
  wood: 0x8a6440,
  woodDark: 0x5c4129,
  stone: 0x8b826c,
  petals: [0xf3b6c4, 0xfff2d6, 0xf6d35b, 0xb9a3e3],
  // Punch 比例参考
  fur: 0x8f7a63,
  furLight: 0xb9a68c,
  face: 0xe6b2a2,
  eye: 0x2a1d16,
  // 浮空台地
  terrace: 0xcdb791,       // 巴比伦式的砂岩
  terraceDark: 0x9c8461,
  rockUnder: 0x9a8a72,     // 台地下面的岩块
  vine: 0x4c8a34,
  root: 0x6a5240,
  // 树门
  doorLight: 0xffd38a,
  doorFrame: 0x6b4a2c,
  dew: 0x9fe6f0,
  berries: [0xd8364a, 0xf08a2a, 0x7a3fa0, 0xf2c94a],
}

COLOR.path = 0xd9ccae        // 石板路，浅一点，像白石
COLOR.marble = 0xf1eadb      // 白石：岛边石栏、场地、石柱
COLOR.marbleDark = 0xcfc4ab
COLOR.holy = 0xffe9b0        // 神光：柔和的淡金
COLOR.lampPost = 0x4a3a2c
COLOR.lampGlass = 0xffd59a   // 路灯的灯光，柔和的暖黄
COLOR.firefly = 0xd8ff8a

// 四季：草地、草丛、山花、夜里会发光的花、飘落的东西、积雪（第六轮：飘落的东西都在 drift.js 里）
export const SEASONS = {
  spring: { name: '春', grass: 0x63a33a, grassLight: 0x9ccc58, tuft: 0x86c050,
    flowers: [0xf6a5c0, 0xfff4ea, 0xf7d54a, 0xc9a5e8, 0xf28aa0, 0xffffff], amount: 1,
    fall: null, snow: 0, fireflies: 0.5 },
  summer: { name: '夏', grass: 0x4f8f2e, grassLight: 0x7db244, tuft: 0x65a03c,
    flowers: [0xf05a5a, 0x6aa8f0, 0xfff2d6, 0xf7c64a, 0xe05ab0, 0xff9a3a], amount: 0.9,
    fall: null, snow: 0, fireflies: 1 },
  autumn: { name: '秋', grass: 0x9a9a42, grassLight: 0xc9aa52, tuft: 0xc4a24a,
    flowers: [0xf08a2a, 0xb04aa0, 0xf2c94a, 0xd8504a, 0xfff0d8, 0x9a6ad8], amount: 0.75,
    fall: null, snow: 0, fireflies: 0.35 },
  winter: { name: '冬', grass: 0x8a9a78, grassLight: 0xb6bea6, tuft: 0xd4dccc,
    flowers: [0xd83a4a, 0xfff6f6, 0xf6c0d0], amount: 0.25,
    fall: null, snow: 0.85, fireflies: 0 },   // 雪在 drift.js 里全岛下
}
// 沙滩和湿润的河岸（第四轮）
COLOR.sand = 0xf0dcb0
COLOR.bank = 0x5f8a4a
// 夜里会自己发柔光的花（月光花），四季都有
COLOR.moonFlowers = [0xb8dcff, 0xdcc8ff, 0xfff0c4]

// 一天里的光：按小时排的关键帧，中间平滑过渡。
// sky 天光，ground 地光，sun 太阳（夜里是月亮）和强度，fill 补光，bg 背景（等于雾色），night 夜晚程度。
// 夜里不是一片黑：天光是柔和的蓝紫，月光够亮，看得清花草和路。
// 第四轮：整体明度上调约 18%（灯的强度乘 1.18），夜里也更明媚一点
const NIGHT = { sky: 0x7080c0, ground: 0x343a58, hemi: 1.36, sun: 0xb4c2ff, sunI: 1.47, fill: 0x8a90d0, fillI: 0.53, bg: 0x34416e, night: 1 }
export const DAY_KEYS = [
  { h: 0, ...NIGHT },
  { h: 4.5, ...NIGHT },
  { h: 6, sky: 0xf0c4c0, ground: 0x5a4a50, hemi: 1.12, sun: 0xffb090, sunI: 1.89, fill: 0xa0a0e0, fillI: 0.47, bg: 0xd8b4c4, night: 0.35 },
  { h: 7.5, sky: 0xe8eef4, ground: 0x6a5838, hemi: 1.18, sun: 0xffe4c4, sunI: 2.6, fill: 0xbcd0ff, fillI: 0.41, bg: 0xc6d4e2, night: 0 },
  { h: 11, sky: 0xd9e6f2, ground: 0x6a5838, hemi: 1.24, sun: 0xfff1d8, sunI: 2.83, fill: 0xbcd0ff, fillI: 0.41, bg: 0xb9c8d8, night: 0 },
  { h: 16, sky: 0xdde6ee, ground: 0x6a5838, hemi: 1.24, sun: 0xffecd0, sunI: 2.71, fill: 0xbcd0ff, fillI: 0.41, bg: 0xbccad8, night: 0 },
  { h: 18, sky: 0xf0c0a0, ground: 0x5a4030, hemi: 1.0, sun: 0xffa868, sunI: 2.36, fill: 0x8f8fd0, fillI: 0.47, bg: 0xe2aa94, night: 0.3 },
  { h: 19.5, sky: 0x9088c8, ground: 0x3a3450, hemi: 1.18, sun: 0xc4a8ff, sunI: 1.42, fill: 0x8a8ad0, fillI: 0.47, bg: 0x5e5c98, night: 0.75 },
  { h: 21, ...NIGHT },
  { h: 24, ...NIGHT },
]

// 小房子（2026-12-17）：墙是暖白、杏色、淡粉、浅黄的灰泥，屋顶是陶红、稻草、叶绿、蓝灰
export const HOUSE = {
  walls: [0xf4e6cf, 0xf2d3b3, 0xf0cfc8, 0xf3e2a6, 0xe6ddd0, 0xd9e3c8],
  roofs: [0xb9573c, 0xc9a35a, 0x6f9a48, 0x6f7f96, 0xa8644a],
  thatch: 0xc9a35a,
  thatchDark: 0x9d7a3c,
  timber: 0x6b4a2e,
  trim: 0xfff6e6,
  base: 0x9c8f78,        // 墙脚的石头
  door: [0x7a5233, 0x4f7a8f, 0x9a4a3c, 0x5f7f45],
  glass: 0x36465a,       // 白天的窗玻璃
  glow: 0xffc97a,        // 夜里窗里的灯光
  flowerBox: [0xf27a8a, 0xffd25a, 0xffffff, 0xb98ae6],
  awning: [0xd9574a, 0xfff2df],
  awning2: [0x4f8fc0, 0xfff2df],
  fruit: [0xf2c83c, 0xe5533c, 0xf08a2a, 0x8fbf3a, 0x9a4ad0],
  water: 0x7fc4d8,
  waterDeep: 0x4b9ab5,
  log: 0x7d5534,
  logEnd: 0xc79b6a,
  snow: 0xf6f8fb,
  barn: 0xb8493a,
  sail: 0xf3ead8,
  dome: 0x5d6f9a,
  brass: 0xc9a249,
  rope: 0xcbb38a,
  seat: 0xd98b3a,
}

// 树（2026-12-17）：树干、果子，和树冠在四季里的颜色（冬天落叶的树是枝头积雪的灰白）
export const TREE = {
  bark: 0x6e5038, figBark: 0x9a8e7e, peachBark: 0x5a3a2c, palmTrunk: 0x9b7a52,
  dates: 0xd99a2b, pomegranate: 0xc8323c, pomFlower: 0xf26a2e, fig: 0x6b3a6e,
  hawthorn: 0xd8202a, bayberry: 0x8a1e3e, buckthorn: 0xf28a1a, tamarind: 0x8a5a32, roxburgh: 0xc8c84a, roseFlower: 0xf6a0b8,
  cherryBark: 0x5e3a3a, osmanthus: 0xf08a2a, bambooCane: 0x7aa84a, greenplum: 0xa8c860, physalis: 0xf2622a, physalisStem: 0x6a8a3a,
  tint: {
    palm:        { spring: 0x6f9a3c, summer: 0x5f8e34, autumn: 0x7a8f3c, winter: 0x6f8a46 },
    cedar:       { spring: 0x3f6e4a, summer: 0x37664a, autumn: 0x3f6a48, winter: 0x5a7a6a },
    cypress:     { spring: 0x356b3e, summer: 0x2f633a, autumn: 0x3a6638, winter: 0x4f7458 },
    pomegranate: { spring: 0x6aa83c, summer: 0x4f8f2e, autumn: 0xc9a23a, winter: 0xbfb9a8 },
    fig:         { spring: 0x7fb54a, summer: 0x5e9a3a, autumn: 0xb8a640, winter: 0xb6b0a2 },
    peach:       { spring: 0xf7b3c6, summer: 0x6aa63c, autumn: 0xe0a23c, winter: 0xd8d4cc },
    willow:      { spring: 0xa6d25a, summer: 0x7cb648, autumn: 0xd2c25a, winter: 0xc4c6b4 },
    pine:        { spring: 0x3d6e3c, summer: 0x35663a, autumn: 0x3a6a3a, winter: 0x6a8a78 },
    hawthorn:    { spring: 0x7aae4a, summer: 0x5a9a3a, autumn: 0xb88a3a, winter: 0xc0b8a8 },
    bayberry:    { spring: 0x3f7a3e, summer: 0x37703a, autumn: 0x3f723c, winter: 0x557a5a },
    buckthorn:   { spring: 0xa8c0a0, summer: 0x9ab894, autumn: 0xb8b890, winter: 0xc8cac0 },
    tamarind:    { spring: 0x8ab85a, summer: 0x6aa046, autumn: 0x9aa84a, winter: 0x8a9a6a },
    roxburgh:    { spring: 0x6aa04a, summer: 0x5a9440, autumn: 0x9a8a3a, winter: 0xb8b4a6 },
    maple:       { spring: 0x8fc256, summer: 0x5f9a3e, autumn: 0xd2452e, winter: 0xc6bcb0 },
    sakura:      { spring: 0xfbd0de, summer: 0x6aa846, autumn: 0xe08a52, winter: 0xdcd2d0 },
    ginkgo:      { spring: 0x9ccc5a, summer: 0x6aaa44, autumn: 0xf6cc2c, winter: 0xd4ccb8 },
    osmanthus:   { spring: 0x3c6e3a, summer: 0x34683a, autumn: 0x3a6a38, winter: 0x587a5c },
    bamboo:      { spring: 0x7ab84a, summer: 0x5aa040, autumn: 0x8aaa48, winter: 0x7a9a6a },
    magnolia:    { spring: 0xf0d6ec, summer: 0x5f9e40, autumn: 0xb89a48, winter: 0xcfc8c0 },
    greenplum:   { spring: 0xf4f0f0, summer: 0x5e9e40, autumn: 0xa8984a, winter: 0xc8c0b8 },
    physalis:    { spring: 0x8ac050, summer: 0x6aa846, autumn: 0x9a9a48, winter: 0xb8b4a0 },
  },
}

// 中心花园（2026-12-17）：60% 翡翠绿和水蓝，30% 琥珀和陶土，10% 七彩水雾和金色高光
export const GARDEN = {
  // 第四轮：拱廊改成暖木和蜜糖色，整体更明媚
  amber: 0xf0bf72, amberDark: 0xc98d4e, terracotta: 0xe0946a, deck: 0xf6dcae,
  glaze: 0x2f6fa8, glazeLight: 0x5a93c9, gold: 0xe8c15a,
  emerald: 0x2f8a5c, ivy: 0x3f7f3a, ivyLight: 0x6aa84a,
  water: 0x5fb2c4, waterDeep: 0x2f7f96, lily: 0x7f8ff0, lilyPad: 0x4f8f3a,
  recess: 0x8a5232, glow: 0xffc674,
  roofGlaze: 0x5aa07a, column: 0xf0c890, hedge: 0x3f7a3c,
  beds: [0xf27a9a, 0xfff2e0, 0xf6c84a, 0x8f7fe0, 0xff8a5a, 0xd06ad8],
  bronze: 0xb08a4a, mist: [0xffd6e8, 0xd6f0ff, 0xfff4c8, 0xd8ffe0, 0xe8dcff],
  birds: [0xffffff, 0x3f8fd8, 0xf2c84a, 0xe86a4a],
}

// 猴子们共用的颜色（各品种的毛色在 monkeys.js 的 SPECIES 里）
export const MONKEY = { hand: 0x5a463a, eye: 0x1a1210, nose: 0xe0a080 }

// 花果山（2026-12-17）：石峰是带一点琥珀的灰，峰顶长青苔，瀑布和水潭
export const PEAK = { rock: 0x9a8f7e, rockWarm: 0xb39a78, rockDark: 0x6e6658, moss: 0x5f8f3e, mossLight: 0x8ab55a }

// 田野（2026-12-17）：田的地面、庄稼、田埂、稻草人、鸡和狗
export const FARM = {
  ground: { paddy: 0x6fa8a0, wheat: 0xb08a4e, rape: 0x6a8a3a, veg: 0x6a4e34, tea: 0x5a4a32, sunflower: 0x6e5a3a },
  crop: { paddy: 0x7fbf4a, wheat: 0xe8c25a, rape: 0xf5d838, veg: 0x5fa83c, tea: 0x3f7f3a, sunflower: 0xf2c030 },
  ridge: 0x7f9a4a, stem: 0x5f8f3a, straw: 0xd8b860, hat: 0xb89048, thatch: 0xc9a35a,
  comb: 0xd8303a, beak: 0xe8a83a, hens: [0xf6f2ea, 0xb8693a, 0x6a4a34],
  dog: 0xd08a48, dogBelly: 0xf6eee0, nose: 0x2a1e18,
}

// 八块地方各自的地面和风格（2026-12-17）
// 猴子村（第四轮）：莫兰迪色。灰粉、雾蓝、燕麦、鼠尾草绿，饱和度低、明度高；屋顶深一档，窗框奶白，百叶窗同色系
export const MORANDI = {
  walls: [0xe6cfc9, 0xcdd8e0, 0xe9dfcf, 0xcfd8c6, 0xdcd2de, 0xe8dcd4],
  roofs: [0xcaa6a2, 0xa4b6c6, 0xcdbb9c, 0xa8b89c, 0xbcaabe],
  door: [0x9a8a7e, 0x8095a0, 0xa88a84, 0x86947c],
  shutter: [0xa4b4bc, 0xbfa3a0, 0xa5b19c, 0xb9aa92],
  trim: 0xfbf7f0, timber: 0x9a8676, base: 0xcfc6b8,
  flowerBox: [0xf2b8c6, 0xfff2e6, 0xc8b8e8, 0xf6d8a0],
}

export const PLACE_STYLE = {
  ground: { 'village-east': 0xe6dccb, 'village-west': 0xe8d6c8, food: 0xc8805a, swing: 0x8fbf6a,
    water: 0x8fd0d8, stars: 0x3f4f80, orchard: 0x8aa858, snow: 0xf4f6fa },
  groundRing: { 'village-east': 0xc8b8a8, 'village-west': 0xc9b0a8, food: 0xa8603e, swing: 0xf2c84a,
    water: 0x5fb0c8, stars: 0xe8c15a, orchard: 0x6a8a40, snow: 0xd8e2ee },
  adobe: [0xe8d2b0, 0xf2e6d0, 0xd8a880, 0xf0dcc0, 0xe0b890],
  adobeTrim: 0xb88a5a, shutter: [0x3f7fb0, 0x3f9a8a, 0xc8603a],
  dome: [0x3f7fb0, 0xf2e6d0, 0x5aa0a0],
  clock: 0xfff6e0, bell: 0xd8a838, cross: 0x4faf5a, mail: 0xd8463a, books: [0xc8503a, 0x3f7fb0, 0xe8c040, 0x5a9a4a],
  fabric: [0xe86a8a, 0x5aa0e0, 0xf2c84a, 0x8ad06a, 0xb07ae0],
  carousel: [0xe86a5a, 0xfff2df], horse: [0xffffff, 0xf2c84a, 0x8fc0f0, 0xf0a0c0],
  rubber: 0xf2c84a, snowman: 0xfafcff, carrot: 0xf08a2a, scarf: [0xd83a4a, 0x3f7fd0, 0x5aa04a],
  steam: 0xffffff, cushion: [0xd85a4a, 0xe8b040, 0x4a8ad0], igloo: 0xeef4fa,
}
