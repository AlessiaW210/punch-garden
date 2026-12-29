# 来源记录

| 文件 | 来源 |
|---|---|
| index.html | 自己新写 |
| src/core/main.js | 自己新写 |
| src/config/palette.js | 自己新写 |
| src/config/scale.js | 自己新写 |
| src/core/weave.js | 自己新写 |
| src/world/vegetation/banana.js | 自己新写 |
| src/world/regions/stage.js | 自己新写 |
| src/config/layout.js | 自己新写 |
| src/config/story.js | 自己新写（叶子的名字和使命，来自作者的设定） |
| src/world/regions/magic.js | 自己新写 |
| src/world/terrain/island.js | 自己新写 |
| src/world/vegetation/flora.js | 自己新写 |
| src/world/architecture/lamps.js | 自己新写 |
| src/environment/clock.js | 自己新写 |
| src/environment/particles.js | 自己新写 |
| src/environment/clouds.js | 自己新写 |
| src/characters/friends.js | 自己新写 |
| src/gameplay/routes.js | 自己新写 |
| src/world/architecture/houses.js | 自己新写 |
| src/world/regions/places.js | 自己新写 |
| src/world/regions/centre.js | 自己新写 |
| src/world/vegetation/trees.js | 自己新写 |
| src/world/terrain/mountains.js | 自己新写 |
| src/characters/monkeys.js | 自己新写 |
| src/world/regions/countryside.js | 自己新写 |
| src/ui/labels.js | 自己新写 |
| src/world/terrain/waters.js | 自己新写（第四轮：河、镜湖、海湾、桥和沿河栈道、码头和帆船） |
| src/world/vegetation/blooms.js | 自己新写（第四轮：真叶片的花，一丛丛自然散开） |
| src/world/regions/wonders.js | 自己新写（第四轮：彩虹果市、水果塔、灶屋、超级滑梯塔、造浪池、豪华躺椅、望远镜、二十八宿观星环和星图、偷果子现场、猴子雪人） |
| 二十八宿的名字和每宿星数 | 中国古代天文的公共知识；星图的位置是画出来的，不是照真星图摆的 |
| blender/friends.py | 自己新写，在 Blender 5.3.1 里运行（Blender 是 GPL 软件，用它做出来的模型归我们自己） |
| assets/models/glb/punch.glb, assets/models/glb/oran.glb | 由 blender/friends.py 生成，照作者收集的 Punch 照片做造型，不含照片本身 |
| 参考/Punch/*.jpg, *.webp | 作者收集的 Punch 照片，只用来照着做造型，不放进花园，不对外发布 |
| src/characters/legacy/punch.js | 自己新写（Punch 的比例参考，不是正式造型） |
| src/environment/seasons.js | 自己新写（第五轮：四季各自飘的东西，花瓣、柳絮、枫叶、银杏叶、鹅毛大雪都是画布上自己画的；燕子、荷塘、桂花香；第六轮：飘落的东西挪到 drift.js，这里加了夏天的蝴蝶、暖光点和积云） |
| src/environment/drift.js | 自己新写（第六轮：全岛随风飘落的花瓣、枫叶、银杏叶、桂花和雪；形状图集在画布上自己画，动画在着色器里算） |
| src/world/regions/windmill.js | 自己新写（第六轮：戏水乐园旁的超大观景风车，座舱里坐着小猴子跟着转；小猴子用项目自己的 macaque-kid.glb） |
| src/core/models.js、tools/pack_models.py、assets/models/embedded/*.js | 自己新写（分享用：把 assets/models/glb/*.glb 打包成脚本，页面再解回来；重新导出模型后要跑一次 pack_models.py） |
| src/characters/troop.js | 自己新写（第五轮：Punch 的同类，几家日本猕猴） |
| blender/lounger.py | 自己新写（第五轮：观星台的实心豪华大躺椅），在 Blender 5.3.1 里运行 |
| assets/models/glb/lounger-punch.glb, assets/models/glb/lounger-oran.glb | 由 blender/lounger.py 生成 |
| assets/models/glb/macaque-dad.glb, assets/models/glb/macaque-mum.glb, assets/models/glb/macaque-kid.glb | 由 blender/friends.py 生成（第五轮：和 Punch 同一套做法，身子更大、头相对小、毛色深一点、脸更红） |
| tools/serve.py | 自己新写（第五轮：本地预览用的小服务器，等候队列放大，不缓存） |
| src/kit/*.js | 桃源工具包（Longzhu Dong），原样复制；第六轮在 post.js 里加了两个可调的数 gradeSat、gradeTint（四季调色用，默认不改变画面），这是我们自己加的 |
| three.js r180 | 第十六轮起放在 vendor/three/（见下面），MIT 许可 |
| src/gameplay/player.js、src/gameplay/world.js、src/gameplay/acts.js、src/ui/ui.js | 自己新写（第七轮：第三人称走位和镜头、脚下的高度和挡路、能做的事、气泡和按钮） |
| src/characters/cast.js、src/gameplay/stages.js、src/characters/troop.js | 自己新写（第七轮：会演戏的猴子、大厨和学堂和水帘洞和火塘的布景、一家人的小戏；troop.js 重写） |
| src/environment/harvest.js、src/audio/sound.js | 自己新写（第七轮：丰年的草垛谷仓灯笼青蛙；声音全部用 WebAudio 现场合成，没有声音文件） |
| src/core/points.js、src/environment/skydome.js | 自己新写（第七轮：光点在透视镜头下的大小、第三人称时的天空） |
| src/kit/grain.js、src/kit/post.js 的改动 | 第七轮我们自己加的：镜头和主角之间的东西自动变透、积雪有厚薄、成批画的树也按世界位置铺颗粒；虚化强度可调、透视镜头的对焦 |
| 「稻花香里说丰年，听取蛙声一片」 | 辛弃疾《西江月·夜行黄沙道中》，古诗词，公共领域 |
| tools/dev/dev.js | 自己新写（开发时手动推进画面用，网页不引用） |
| src/world/terrain/bumpy.js、src/world/vegetation/groves.js、src/environment/autumn.js、src/world/regions/snacks.js、src/world/regions/lotus.js、src/world/vegetation/shrubs.js、src/characters/herd.js、src/gameplay/seasonplay.js、src/world/vegetation/meadows.js | 自己新写（第八轮：坑洼和树根、三片秋林的位置、雨后的秋天和扫树叶、四季小吃车、荷花荡和小船、奇特的灌木、更多猴子、秋夏的玩法、小花海） |
| src/kit/grain.js 的改动 | 第八轮我们自己加的：雨后地面变湿、水洼、草被脚踩弯 |
| 「空山新雨后」「落霞与孤鹜齐飞」「停车坐爱枫林晚，霜叶红于二月花」「接天莲叶无穷碧，映日荷花别样红」 | 王维《山居秋暝》、王勃《滕王阁序》、杜牧《山行》、杨万里《晓出净慈寺送林子方》，公共领域 |
| src/world/vegetation/sprays.js、src/environment/birds.js、src/environment/butterflies.js、src/environment/sky.js、src/environment/weather.js、src/characters/gear.js、src/world/regions/reef.js | 自己新写（第九轮：枫叶和树叶的枝叶片、十四种鸟、蝴蝶、会变形会飘的云、阴晴雨和彩虹、救生衣泳圈潜水服和香蕉叶伞、珊瑚礁）。蝴蝶的翅膀花纹是自己在画布上画的，没有用网上的素材库 |
| src/kit/grain.js 的改动 | 第九轮我们自己加的：挡在镜头前的东西变透时，地板、矮东西、猴子和花不再淡掉一半 |
| src/ui/mapview.js、src/world/regions/beach.js、src/world/regions/wetland.js、src/gameplay/shelter.js、src/gameplay/summer.js | 自己新写（第十轮：俯看时的拖动缩放和能搬家的摇杆、沙滩乐园、候鸟湿地、躲雨和几种伞、夏天的青蛙蜻蜓知了蟋蟀） |
| src/audio/sound.js、src/environment/weather.js | 自己重写（第十轮：四季的声音，全部用 WebAudio 现场合成，没有声音文件；微雨、阵雨、暴雨、闪电和雷） |
| src/world/vegetation/trees.js 的改动 | 第十轮自己新写：垂柳的柳条、椰子树的羽状叶 |
| src/kit/grain.js、src/kit/post.js 的改动 | 第十轮我们自己加的：墙和船不再变透；虚化不抹主角；接触阴影先扣掉平面的斜度；正午热浪 |
| tools/dev/dev2.js | 自己新写（开发时测试用，网页不引用） |
| src/kit/grain.js 的改动 | 第十一轮我们自己加的：跟着 Punch 的小伙伴走过，花草也伏下去 |
| src/gameplay/world.js 的 clear、safePath，src/characters/friends.js 的散步让路，src/world/vegetation/shrubs.js 的 spots（第十一轮补充） | 自己新写 |
| 第十二轮：src/kit/grain.js 的 USE_BEND、src/characters/cast.js 的换动作缓冲、src/ui/labels.js 的分层、src/ui/mapview.js 的俯视、src/core/main.js 和 index.html 的按钮 | 自己新写 |
| 第十三轮：src/characters/life.js（生命感：步幅、呼吸、视线、弹簧、脚贴地），src/characters/cast.js、src/characters/friends.js、src/core/main.js 接上它 | 自己新写 |
| tools/dev/measure.js | 自己新写（开发时量打滑和姿势用，不放进网页） |
| 第十四轮：src/core/main.js 的 climbPath()、src/characters/friends.js 的爬树（climbing） | 自己新写 |
| 第十五轮：src/ui/mapview.js、src/gameplay/player.js 的触控板手势；blender/friends.py 重做的头和脸 | 自己新写 |
| 第十六轮：面板收起、一起走的起点和开场镜头、螺旋坡口的花拱门、草的大小、星宿只在天上（index.html、src/core/main.js、src/gameplay/player.js、src/world/terrain/island.js、src/world/regions/wonders.js） | 自己新写 |
| 第十六轮：src/characters/fur.js（壳层毛）、blender/friends.py 里可爱的 Punch、奥兰抱的位置（src/characters/friends.js） | 自己新写 |
| vendor/three/（three.module.js、three.core.js、OrbitControls.js、GLTFLoader.js、SkeletonUtils.js、BufferGeometryUtils.js） | three.js 0.180.0，npm 包 three@0.180.0 原样复制，MIT 许可，原文在 vendor/three/LICENSE |
| LICENSE、README.md、CONTRIBUTING.md、docs/screenshots/*.jpg | 自己新写；截图是游戏画面 |
| tools/launch.py、启动花园.command、.github/ISSUE_TEMPLATE/*.md | 自己新写（双击启动；提 Issue 的模板） |


2026-12-29：目录整理、架构与建模指南、路径检查工具属于项目维护内容，沿用仓库 MIT 许可。`src/kit/` 与 `vendor/three/` 的原始授权和来源保持不变。