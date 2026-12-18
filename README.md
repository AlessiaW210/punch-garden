# Punch 的空中花园

给小猕猴 Punch 的童话微缩空中花园：一座浮空岛，中间是香蕉神树和层叠高台，四周有山、湖、猴子村、乐园、观星台和一座彩色大风车。可以切换春夏秋冬和白天黑夜，Punch 和它的玩偶奥兰在岛上散步。

## 在本机打开

```bash
python3 tools/serve.py 5178
```

然后用浏览器打开 http://localhost:5178/

## 文件

- `index.html`、`src/`：页面和全部场景代码（three.js r180，从 CDN 加载）
- `src/kit/`：桃源工具包（后期、水面、树叶、颗粒）
- `assets/`：Punch、奥兰、猕猴和躺椅的模型（`.glb`），`assets/models/` 是给网页用的打包版本，重新导出模型后运行 `python3 tools/pack_models.py`
- `blender/`：生成模型的 Blender 脚本和预览图
- `视频/`：四季的演示视频
- `世界设定.md`：这座花园的设定和每一轮的改动
- `来源记录.md`：每个文件的来源

参考照片不在仓库里。
