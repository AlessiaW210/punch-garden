# 建模指南 · Modeling guide

欢迎 Blender 建模师、角色艺术家和动画师参与！不必理解整个 Three.js 项目，也可以为 Punch 制作更真实的造型和动作。

## 1. 找到模型与脚本

| 位置 | 用途 |
|---|---|
| `blender/friends.py` | Punch、奥兰、猕猴家庭的几何、骨骼、蒙皮与动画 |
| `blender/lounger.py` | 观星台躺椅 |
| `assets/models/glb/` | 导出的 GLB 资源；可导入 Blender 检查 |
| `assets/models/embedded/` | 由工具自动生成的网页数据，不直接编辑 |
| `src/characters/friends.js` | Punch 与奥兰的游戏内行为和加载 |
| `src/characters/life.js` | 呼吸、视线、步态等额外生命感 |
| `src/characters/fur.js` | 网页中的壳层毛发 |
| `src/core/models.js` | 读取已打包的模型 |

## 2. 保持角色可用

正式 Punch 的模型代码位于 `blender/friends.py` 的 `_build_punch`，`CUTE` 控制 Punch 特有的造型，`punch_poses` 定义动画。调整或替换模型时：

- 以现有 `punch.glb` 的比例、原点、朝向、材质和动画为参考；不要只做一张静态好看的脸。
- 保留现有骨骼与层级：`root`、`hips`、`spine`、`neck`、`head`、`tail`；左右肢体 `upperarm.L/R`、`forearm.L/R`、`hand.L/R`、`thigh.L/R`、`shin.L/R`、`foot.L/R`。
- 保留当前程序依赖的动画名称和动作，检查走、跑、跳、抱奥兰、转头与坐下等状态。更改骨骼或动画接口时，要同步修改对应角色代码。
- 可新增眨眼、表情、手指细节等，但要说明新增的接口和如何在游戏中触发。

## 3. 导出并验证

在仓库根目录运行（macOS，或将 Blender 命令换为当地安装路径）：

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python blender/friends.py -- "$PWD" punch-only
python3 tools/pack_models.py
python3 tests/check_paths.py
python3 tools/serve.py 5178
```

去掉 `punch-only` 会重新生成完整角色集。加 `preview` 可生成本地预览图（已排除在 Git 仓库外）。修改躺椅时把 Blender 脚本改为 `blender/lounger.py`。

浏览器打开 http://localhost:5178/ ，分别测试俯视和「和 Punch 一起走」模式，观察角色造型、毛发、动画、手持奥兰以及性能。提交时同时包含修改过的建模脚本、GLB 和对应网页模型数据，并附截图或短视频方便审核。

## 4. 素材授权与资料

不要公开未经授权的动物参考照片、模型或其他素材。使用第三方资源时，先检查许可证并在 [来源记录](asset-credits.md) 登记。更多运行与贡献要求见 [CONTRIBUTING.md](../CONTRIBUTING.md)。
