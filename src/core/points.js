// 光点（Points）在透视镜头下的大小（第七轮）：花园里的光点都按像素给大小，正交镜头下正好；
// 第三人称换成透视镜头时，要近大远小。这里把 three.js 内置的点着色器里「大小」那一行换掉：
// 透视镜头下按离镜头 10 的地方为准缩放，贴着镜头的淡掉。只影响透视镜头，俯看全岛的画面不变。
// 这个文件是自己新写的。
import * as T from 'three'

const lib = T.ShaderLib.points
lib.vertexShader = lib.vertexShader
  .replace(/#ifdef USE_SIZEATTENUATION[\s\S]*?#endif/, '')
  .replace('gl_PointSize = size;', 'gl_PointSize = size;\n\tif (projectionMatrix[3][3] < 0.5) gl_PointSize = -mvPosition.z < 0.7 ? 0.0 : size * clamp(10.0 / -mvPosition.z, 0.12, 4.0);')
