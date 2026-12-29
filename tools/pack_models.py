# 把 assets/models/glb/*.glb 打包成 assets/models/embedded/<名字>.js（模型数据写成 base64 字符串）。
# 原因：分享用的网页托管不接受 .glb 文件，但接受 .js；页面用 src/core/models.js 读回来，画面一样。
# 每次在 Blender 里重新导出模型以后，跑一次：python3 tools/pack_models.py
# 这个文件是自己新写的。
import base64, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
source = root / 'assets' / 'models' / 'glb'
out = root / 'assets' / 'models' / 'embedded'
out.mkdir(parents=True, exist_ok=True)
for glb in sorted(source.glob('*.glb')):
    data = base64.b64encode(glb.read_bytes()).decode()
    (out / (glb.stem + '.js')).write_text(f'// 由 tools/pack_models.py 从 assets/models/glb/{glb.name} 生成，不要手改\nexport default "{data}"\n')
    print(glb.name, '->', f'assets/models/embedded/{glb.stem}.js')
