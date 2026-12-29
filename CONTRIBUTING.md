# 参与指南：怎么运行和修改「Punch 的空中花园」

谢谢你愿意来帮忙！这份指南写给想改这座花园的人：照着做，就能把游戏跑起来、改它、重新导出模型。不需要任何 AI 工具。

想法、问题、改好的东西都欢迎：开一个 Issue 说说你想做什么，或者直接提一个 Pull Request。最需要帮忙的地方见第十节。

## 一、这是什么

一个在浏览器里运行的三维小游戏：一座浮在云上的童话花园，中间是香蕉神树。小猕猴 Punch 抱着玩偶奥兰在岛上生活，可以切换四季、白天黑夜和天气，也可以「和 Punch 一起走」，用键盘或摇杆带着他走。

- 全部是普通的网页文件：HTML 和 JavaScript（three.js r180），**没有编译步骤**，不用 npm，不用 node。
- 模型（Punch、奥兰、猕猴一家、躺椅）是用 Blender 的 Python 脚本生成的，脚本在 `blender/` 里。
- 场景里的树、房子、山、水、天空、声音全部由代码生成，没有贴图或声音文件。

**要拿到整个仓库**（`git clone` 或下载 ZIP），只有文档跑不起来。

## 二、运行（5 分钟）

需要：
- Python 3.7 或更新版本（只用来开一个本地小服务器）
- Chrome、Edge 或 Safari 的新版本
- 不需要网络：three.js 已经放在项目的 `vendor/three/` 里（见第七节）

步骤：

1. 打开终端（Windows 用 PowerShell），进入项目文件夹：
   ```bash
   cd punch-garden
   ```
2. 启动小服务器：
   ```bash
   python3 tools/serve.py 5178
   ```
   Windows 上可能要写 `python tools/serve.py 5178`。终端窗口保持打开，关掉它游戏就停了。
3. 浏览器打开 http://localhost:5178/ ，等十几秒载入。

注意：**不能直接双击 `index.html`**。浏览器不允许用 `file://` 方式载入 JS 模块，一定要经过服务器。也可以用 `python3 -m http.server 5178`，只是改了文件后可能要强制刷新；`tools/serve.py` 关掉了缓存，改完刷新就能看到。

## 三、怎么玩

- **看全岛**：左键拖动是移动，右键拖动是转动，滚轮是缩放。触控板两指滑动是移动，Shift 加两指滑动是转动，捏合是缩放。左下角有摇杆，旁边的按钮可以放大、缩小、转动、俯视、平视。
- **左上角面板**：点「更多：时间、天气、去哪里」展开，里面能调时间、四季、天气、星图，还能飞到各个地方。
- **和 Punch 一起走**：
  - WASD 或摇杆走路，Shift 跑，Q 切换散步和跑步，空格跳。
  - 拖动画面转头，滚轮或捏合调远近，点地面就走过去。
  - 走到好玩的地方，右下角会出现能做的事（E、R、T、G）。
  - N 说不，B 发脾气，F 打闹，H 奥兰，C 坐下，P 找 Punch，Esc 停下或退出。

## 四、文件夹里有什么

| 位置 | 内容 |
|---|---|
| `index.html` | 页面、界面样式、左上角面板和按钮，加载 three.js |
| `src/main.js` | 主程序：渲染器、相机、灯光、昼夜、每一帧的循环，把各部分组装起来，并接上面板按钮 |
| `src/layout.js` | **位置表**：每块地方、路、神树在哪里。造型文件里不写坐标 |
| `src/palette.js` | **颜色表**：造型文件里不写色值，颜色都从这里取 |
| `src/scale.js` | **尺寸表**（Punch 站着约 0.55 高） |
| `src/story.js` | 神奇叶子的名字和使命，改名字只改这里 |
| `src/kit/` | 通用工具包：镜头后期（`post.js`）、水面、树叶、表面颗粒 |
| `src/island.js`、`mountains.js`、`waters.js`、`clouds.js`、`sky.js`、`skydome.js` | 岛、山、江河湖海、云雾、天空 |
| `src/stage.js`、`centre.js`、`banana.js`、`magic.js` | 中心高台、空中花园、香蕉神树、树上的神奇叶子 |
| `src/places.js`、`houses.js`、`wonders.js`、`windmill.js`、`beach.js`、`wetland.js`、`reef.js`、`lotus.js` 等 | 各块地方和里面的东西 |
| `src/trees.js`、`groves.js`、`flora.js`、`meadows.js`、`blooms.js`、`shrubs.js`、`sprays.js` | 树、林子、花、灌木 |
| `src/seasons.js`、`seasonplay.js`、`drift.js`、`weather.js`、`shelter.js`、`clock.js` | 四季、飘落的东西、天气、躲雨、时间和节气 |
| `src/friends.js` | Punch 和奥兰：载入模型、自己散步、爬神树、坐云 |
| `src/fur.js` | Punch 和奥兰身上的毛（壳层毛） |
| `src/life.js` | 叠在动作上的生命感：呼吸、视线、晃动、尾巴 |
| `src/player.js` | 「和 Punch 一起走」：第三人称镜头、走、跑、跳、游泳 |
| `src/acts.js`、`stages.js`、`ui.js` | Punch 能做的事、各地的布景和演员、屏幕上的提示 |
| `src/world.js` | Punch 脚下的世界：地面高度、哪里挡路、找路 |
| `src/troop.js`、`herd.js`、`cast.js`、`monkeys.js` | 岛上的猕猴一家和其他猴子 |
| `src/mapview.js` | 看全岛时的鼠标、触控板和按钮操作 |
| `src/sound.js` | 四季的声音，用浏览器的 WebAudio 现场合成 |
| `src/models.js` | 读 `assets/models/*.js` 里打包好的模型 |
| `assets/*.glb` | Blender 导出的模型 |
| `assets/models/*.js` | 同样的模型，打包成网页用的格式（由 `tools/pack_models.py` 生成，不要手改） |
| `blender/friends.py` | 生成 Punch、奥兰、猕猴一家的模型和全部动作 |
| `blender/lounger.py` | 生成观星台的躺椅 |
| `blender/preview/` | 模型的预览图（不在仓库里，生成模型时加 `preview` 会出来） |
| `vendor/three/` | three.js 0.180.0（只放了用到的文件，见第七节） |
| `tools/serve.py` | 本地小服务器 |
| `tools/launch.py` | 双击启动用：找一个空的端口在后台开服务器，再打开浏览器 |
| `tools/dev/` | 开发时在浏览器控制台里用的测试小工具（`dev.js`、`dev2.js`、`measure.js`），网页本身不引用 |
| `README.md` | 项目介绍 |
| `docs/更新记录.md` | 每一轮改了什么（技术记录） |
| `LICENSE` | MIT 许可 |
| `docs/screenshots/` | README 里的截图 |
| `启动花园.command` | Mac 上双击就能打开花园 |
| `.github/ISSUE_TEMPLATE/` | 提 Issue 时的模板 |
| `docs/世界设定.md` | 花园的设定，以后改都以它为准 |
| `docs/来源记录.md` | 每个文件的来源和许可 |

每个 `.js` 文件开头都有几行中文注释，说明它做什么、为什么这样做。

## 五、常见的修改

**改位置、颜色、大小**：分别改 `src/layout.js`、`src/palette.js`、`src/scale.js`，保存后刷新浏览器。

**改某样东西的样子**：先在第四节的表里找到文件，或者在 `src/` 里搜它的中文名字，比如搜「风车」：
```bash
grep -rn "风车" src/
```

**加一样新东西**：
1. 在对应的造型文件里写一个函数，用小几何体拼出来，颜色写进顶点（照同文件里已有的例子写）。
2. 位置写进 `layout.js`。
3. 在 `main.js` 或 `places.js` 里调用它。
4. 如果 Punch 不能穿过它，要在 `world.js` 的挡路地图里登记（搜 `addCircle`）。

**看报错**：浏览器按 F12（Mac 是 Option+Cmd+I），打开「控制台」（Console），红字就是错误，会写出是哪个文件第几行。

**在控制台里检查**：页面载入后，全局变量 `__garden` 里有场景（`scene`）、相机、Punch（`me`）、`friends`、`world` 等。例如在控制台输入 `__garden.me.x` 能看到 Punch 的位置。

## 六、改 Punch 和猴子的模型

需要 Blender（作者用的是 5.3.1；更老的版本没试过，Python 接口可能不同）。

1. 修改 `blender/friends.py`。Punch 的头和脸在 `_build_punch` 里，只给 Punch 用的「可爱」改动由 `CUTE` 控制，动作在 `punch_poses` 里。
2. 生成模型。Mac 上：
   ```bash
   /Applications/Blender.app/Contents/MacOS/Blender --background --python blender/friends.py -- "$PWD"
   ```
   Windows 上把 Blender 的路径换成 `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"` 这一类，`"$PWD"` 换成项目文件夹的完整路径。
   - 末尾加 `preview`：同时在 `blender/preview/` 出预览图。
   - 末尾加 `punch-only`：只做 Punch，快很多。
3. 打包给网页用（**每次导出后都要跑**，否则网页里还是旧模型）：
   ```bash
   python3 tools/pack_models.py
   ```
4. 刷新浏览器。

## 七、three.js 放在项目里（离线可用）

three.js 0.180.0 已经放在 `vendor/three/` 里，页面不向任何外部网站请求东西，没有网也能运行。文件来自 npm 包 `three@0.180.0`（校验值和 npm 登记的一致），许可是 MIT，原文在 `vendor/three/LICENSE`。

只放了用到的 6 个文件（约 2 MB）：
- `build/three.module.js`、`build/three.core.js`
- `examples/jsm/controls/OrbitControls.js`、`loaders/GLTFLoader.js`、`utils/SkeletonUtils.js`、`utils/BufferGeometryUtils.js`

`index.html` 第 110 到 111 行的地址指向这里。

**以后要用 three.js 别的附加模块**（比如某个新的 loader）：从 npm 包 `three@0.180.0` 的 `examples/jsm/` 里，把那个文件和它引用的文件按原来的路径复制到 `vendor/three/examples/jsm/` 下。漏了文件时，浏览器控制台会报 404，写出缺的是哪个。

## 八、分享给别人看

整个文件夹都是静态文件，可以原样放到任何静态网页托管上，比如 GitHub Pages 或 Netlify。模型打包成了 `.js`，就是为了让不接受 `.glb` 文件的托管也能用。

`参考/` 文件夹里是建模用的参考照片，**不要上传或公开**（`.gitignore` 已经排除了它）。

## 九、要遵守的规矩

- **代码来源**：画法学自 Ethan Mollick 的开源游戏 Mossmere（MIT 许可），但项目里没有它的代码，全部是自己写的。以后也不要复制它的代码进来。
- **记来源**：用到别人的素材或模型，先查许可，再在 `docs/来源记录.md` 加一行（来源、作者、许可）。CC BY 的素材要写作者名字。
- **每次修改都记下来**：在 `docs/世界设定.md` 末尾加一节，用花园自己的口吻写这一次的变化；技术细节写进 `docs/更新记录.md`。
- **设定的前提**：岛上所有猴子都和 Punch 友好相处，这个世界是为他建的安乐窝。
- **性能**：电脑上一帧目前约 4 到 5 毫秒。加大量东西后，在第三人称和看全岛两种视角下都检查一下会不会卡。

## 十、最需要帮忙的地方，和现在的状态

**最需要帮忙的地方**
- **3D 建模和动画**：让 Punch 更像真实的小日本猕猴（脸、眼睛、毛、表情、眨眼、手指、耳朵）。现在的模型由 `blender/friends.py` 生成，没有眨眼和表情的骨骼。你也可以直接做一个新模型：只要骨骼名字和 `friends.py` 里的一样（root、hips、spine、neck、head、tail、upperarm/forearm/hand、thigh/shin/foot 的 .L/.R），现有的动作和生命感都能接上。
- **代码**：手机上的流畅度、远处少画一些、新的玩法和小故事。
- **设计**：更有仙气的岛底、村子的样子、界面。

**现在的状态**

- 已经做到第十六轮。最近加了：面板收起、开场的起点、神树螺旋坡口的花拱门、星宿只在天上、可爱的 Punch 和他身上的毛。
- **大猴子一家**：以后想换成更写实的模型，候选是 Sketchfab 上 CC BY 的「Medium Poly Monkey animal 3d model free」（作者 iRahulRajput）。要登录才能下载，还没下载；下载后要装上 `friends.py` 里的那套骨骼才能动。
- **讨论过、还没做的**：
  - 更有仙气的岛底：云海、垂下的藤和发光的根、化成雾的瀑布、周围的小浮岛。
  - 减少画面里堆得太满的东西，让远处少画一些。
  - 村子的样式。
  - 开场的一段镜头。
- **已知的小问题**：Punch 低头看怀里的奥兰时，奥兰的头会挡住一点他的嘴。
