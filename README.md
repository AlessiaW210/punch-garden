# Punch 的空中花园 · Punch's Sky Garden

![春天的空中花园](docs/screenshots/spring.jpg)

**一座给小猕猴 Punch 的空中花园。在浏览器里运行的 3D 小世界，开源，欢迎一起来让它变得更好。**
*A small 3D world in the browser, built for a baby macaque named Punch. Open source, and help is very welcome.*

[English below](#english)

---

## Punch 是谁

Punch 是日本市川市动植物园的一只小日本猕猴，2025 年 7 月出生。他出生后被妈妈放弃，是饲养员把他养大的。他总是抱着一只橙色的猩猩玩偶，走到哪儿，就拖到哪儿。

后来，Punch 离开了这个世界。

## 为什么做这座花园

我想给他造一个地方：一座浮在云上的空中花园。这里有爱，也有自由，他可以在这里被好好治愈。

在这里，Punch 还是一只小猴子：他可以在山林间穿梭，喝山间的溪水，尝遍山里的野果，在山顶看朝霞，冬天和伙伴抱在一起看雪。他的玩偶奥兰白天是玩具，晚上会活过来，陪他看萤火虫、看星星。

| 春 | 秋 | 冬 |
|---|---|---|
| ![春](docs/screenshots/spring.jpg) | ![秋](docs/screenshots/autumn.jpg) | ![冬](docs/screenshots/winter.jpg) |

| Punch 和奥兰 | 观星台上的夜空 |
|---|---|
| ![Punch](docs/screenshots/punch.jpg) | ![星空](docs/screenshots/stars.jpg) |

## 花园里有什么

- **一年四季**：春天开满粉色的樱花；夏天可以在荷花荡里划船；秋天满山枫叶红了，可以去枫林扫落叶；冬天整座岛都会下雪。还有二十四节气、白天黑夜、雨、雷雨和彩虹。
- **香蕉神树**：岛中央一棵巨大的香蕉树，种在层层叠叠的空中花园上，树上的每一片神奇叶子都有自己的使命。
- **很多地方**：猴子村、花果山、水帘洞、美食天地、观星台、沙滩乐园、潜水湾、候鸟湿地、大风车……
- **和 Punch 一起走**：用键盘或摇杆带着他走、跑、跳、游泳、划船，和其他小猴子抱抱、追着玩。
- **程序化场景与声音**：树、房子、山、水、天空都是代码画出来的，四季的声音也是浏览器现场合成的。角色模型则通过 Blender 制作，并包含在 `assets/models/`。

## 运行

只需要 Python 3 和浏览器，**不需要网络，也不用安装别的东西**。

```bash
git clone https://github.com/AlessiaW210/punch-garden.git
cd punch-garden
python3 tools/serve.py 5178
```

然后用浏览器打开 http://localhost:5178/ 。（不能直接双击 `index.html`，一定要经过这个小服务器。）

**Mac 上更简单**：下载后双击 `启动花园.command`，浏览器会自动打开花园。第一次如果提示「无法验证开发者」，右键点它 → 打开。

**操作**：
- 鼠标左键拖动是移动，右键拖动是转动，滚轮是缩放。
- 点左上角「和 Punch 一起走」：WASD 或摇杆走路，Shift 跑，空格跳，拖动画面转头。

## 诚邀帮手

这座花园是我自己做的。我很想让 Punch 更像真实的他，也想让花园更美、更温暖，但很多地方我还不知道怎么做好。如果你会下面任何一样，非常欢迎来帮忙：

- **3D 建模和动画**：让 Punch 更像真实的小猕猴，包括脸、眼睛、毛、表情、眨眼和更自然的动作。
- **代码**：性能、手机上的体验、新的玩法和小故事。
- **设计**：让岛更有仙气（云海、垂下的藤和发光的根、化成雾的瀑布），还有村子的样子和界面。

怎么开始、每个文件管什么、怎么重新生成模型，都写在 **[CONTRIBUTING.md](CONTRIBUTING.md)** 里。有想法也可以直接开一个 Issue。

## 怎么做出来的

- **方法**：用的是饭团老师（Longzhu Dong）的 [桃源 skills](https://github.com/longzhudong/taoyuan-skill)：一套做童话微缩小世界的画法和工具包（`src/kit/` 来自这里）。桃源的画法学自 Ethan Mollick 的开源小游戏 [Mossmere](https://github.com/emollick/mossmere)，本项目没有用它的代码。
- **写代码**：Claude Code（Anthropic 的 Claude）。
- **3D 引擎**：[three.js](https://threejs.org/) 0.180.0。
- **模型和动作**：[Blender](https://www.blender.org/)，用 Python 脚本生成（`blender/`）。
- **声音**：浏览器自带的 WebAudio，现场合成。

## 文档

- [CONTRIBUTING.md](CONTRIBUTING.md)：参与指南，包括运行、常见修改和协作流程
- [系统架构 · Architecture](docs/architecture.md)：按功能查找代码
- [建模指南 · Modeling guide](docs/modeling-guide.md)：角色、骨骼、导出与打包
- [世界设定 · World design](docs/world-design.md)：花园的设定，以后的修改都以它为准
- [更新记录 · Changelog](CHANGELOG.md)：每一轮改了什么
- [来源记录 · Asset credits](docs/asset-credits.md)：每个文件的来源和许可

## 许可

代码以 [MIT 许可](LICENSE) 开源，© 2026 Ting Wang。`src/kit/` 来自桃源 skills（© 2026 Longzhu Dong，MIT），`vendor/three/` 是 three.js（MIT）。详见 [LICENSE](LICENSE)。

建模用的 Punch 参考照片属于各自的拍摄者，不在这个仓库里。

---

<a id="english"></a>

## English

**Who is Punch?** Punch was a baby Japanese macaque at Ichikawa City Zoo in Japan, born in July 2025. His mother abandoned him, and his keepers raised him. He always carried an orange orangutan plush toy wherever he went. Later, Punch passed away.

**Why this garden?** I wanted to build him a place: a garden floating above the clouds, full of love and freedom, where he can heal. Here he is still a little monkey. He can roam the woods, drink from the streams, taste every wild fruit, watch the sunrise from the hilltops, and cuddle with friends in the snow. His plush friend Oran is a toy by day and comes alive at night.

**What's inside:** four seasons (cherry blossoms, a lotus pond with boats, red maple forests, a snowy island), day and night, rain and rainbows, a giant banana tree at the center, a monkey village, a stargazing terrace, and many more places. You can walk with Punch using the keyboard or a joystick. The scenery is drawn in code, and the seasonal sounds are synthesized in the browser. Blender-generated character models are included in `assets/models/`.

**Run it:** you only need Python 3 and a browser. No internet connection and no install needed.

```bash
git clone https://github.com/AlessiaW210/punch-garden.git
cd punch-garden
python3 tools/serve.py 5178
```

Then open http://localhost:5178/ . On a Mac you can also double-click `启动花园.command` (right-click → Open the first time).

**Help wanted:** I built this garden myself, and I'd love help in any of these areas:
- **3D modeling and animation:** make Punch look more like the real baby macaque (face, eyes, fur, expressions, natural motion).
- **Code:** performance, the mobile experience, new activities.
- **Design:** a more ethereal island, the village, the interface.

See [CONTRIBUTING.md](CONTRIBUTING.md) to get started, [Architecture](docs/architecture.md) for the source map, and [Modeling guide](docs/modeling-guide.md) for the character model workflow. The detailed guides and code comments are mostly in Chinese; issues and pull requests in English are welcome.

**Credits:** built with the [Taoyuan skill](https://github.com/longzhudong/taoyuan-skill) by Longzhu Dong (whose drawing methods were learned from Ethan Mollick's [Mossmere](https://github.com/emollick/mossmere); no Mossmere code is included). Also built with Claude Code, [three.js](https://threejs.org/) and [Blender](https://www.blender.org/).

**License:** [MIT](LICENSE), © 2026 Ting Wang. `src/kit/` © 2026 Longzhu Dong (MIT). `vendor/three/` is three.js (MIT).
