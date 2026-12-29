# 系统架构 · Architecture

Punch 的空中花园是离线可运行的静态 Three.js 网页。无需 npm、打包器或 AI 工具。入口是 `index.html` → `src/core/main.js`。

## 按功能找代码 · Source map

| 模块 | 文件 | 负责什么 |
|---|---|---|
| `src/core/` | `main.js`, `models.js`, `points.js`, `weave.js` | 初始化渲染器、相机、场景和循环；加载模型、光点与网格工具 |
| `src/config/` | `layout.js`, `palette.js`, `scale.js`, `story.js` | 统一坐标、配色、尺寸、神奇叶子与故事设定 |
| `src/characters/` | `friends.js`, `cast.js`, `life.js`, `fur.js`, `gear.js`, `monkeys.js`, `troop.js`, `herd.js` | Punch 与奥兰、其他猴子、骨骼动作、生命感、毛发及装备 |
| `src/characters/legacy/` | `punch.js` | 早期比例参考模型，并非正式 Punch 的模型入口 |
| `src/gameplay/` | `player.js`, `world.js`, `routes.js`, `acts.js`, `stages.js`, `seasonplay.js`, `shelter.js`, `summer.js` | 第三人称操作、地面和碰撞、路线、互动及季节玩法 |
| `src/world/terrain/` | `island.js`, `mountains.js`, `waters.js`, `bumpy.js` | 地形、山、水域与地表起伏 |
| `src/world/regions/` | `centre.js`, `stage.js`, `places.js`, `wonders.js`, `windmill.js`, `beach.js`, `wetland.js`, `reef.js`, `lotus.js`, `countryside.js`, `snacks.js`, `magic.js` | 中心花园、村庄、景点和设施 |
| `src/world/architecture/` | `houses.js`, `lamps.js` | 可复用房屋、建筑造型和路灯 |
| `src/world/vegetation/` | `banana.js`, `trees.js`, `flora.js`, `groves.js`, `meadows.js`, `blooms.js`, `shrubs.js`, `sprays.js` | 神树、树木、草地、花和灌木 |
| `src/environment/` | `clock.js`, `seasons.js`, `weather.js`, `autumn.js`, `drift.js`, `clouds.js`, `sky.js`, `skydome.js`, `birds.js`, `butterflies.js`, `harvest.js`, `particles.js` | 时间、四季、天气、天空与生态效果 |
| `src/ui/` | `ui.js`, `mapview.js`, `labels.js` | 界面、俯视控制、名字牌 |
| `src/audio/` | `sound.js` | WebAudio 合成的环境声音 |
| `src/kit/` | 桃源工具包，保留原目录及 MIT 许可 | 数学、网格、材质、树叶和后期处理 |

## 模块关系 · How it fits together

```text
index.html
    └── src/core/main.js  (初始化、组装、每帧更新)
        ├── config/       (位置、尺寸、故事、色彩)
        ├── world/        (场景)
        ├── environment/  (季节与自然)
        ├── characters/   (角色与动画)
        ├── gameplay/     (操作与互动)
        ├── ui/           (显示与手势)
        └── audio/        (声音)
```

各模块仍可按原功能互相引用。目录整理没有改变既有依赖关系，也没有要求新增框架。

## 想修改什么 · Where to start

- 改 Punch 的造型：`blender/friends.py`；先读 [建模指南](modeling-guide.md)。
- 改脸部毛发效果：`src/characters/fur.js`；改呼吸、视线、步态的生命感：`src/characters/life.js`。
- 添加地点：`src/config/layout.js`、相应的 `src/world/regions/` 文件，并按需登记 `src/gameplay/world.js` 的地面和阻挡。
- 增加玩法：`src/gameplay/acts.js` 或对应的季节、景点互动模块。
- 改世界观：先读 [世界设定](world-design.md)，涉及素材先看 [来源和许可](asset-credits.md)。
- 其他运行、调试与贡献步骤见 [参与指南](../CONTRIBUTING.md)。

## 模型资源 · Model assets

`blender/`（源脚本） → `assets/models/glb/`（GLB 导出） → `tools/pack_models.py` → `assets/models/embedded/`（网页模型） → `src/core/models.js`。

`vendor/three/` 是离线 Three.js，保持原版目录与许可证。修改前先运行 `python3 tests/check_paths.py`，然后通过 `python3 tools/serve.py 5178` 在浏览器实际试玩。
