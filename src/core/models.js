// 读模型：模型数据在 assets/models/embedded/<名字>.js 里（tools/pack_models.py 从 assets/models/glb/*.glb 打包），
// 解码成二进制再交给 GLTFLoader。这样分享用的网页托管也能用（它不接受 .glb 文件）。
// 这个文件是自己新写的。
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const cache = {}
export function loadModel(name) {
  cache[name] ||= import(`../../assets/models/embedded/${name}.js`).then(m => {
    const bin = atob(m.default), bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes.buffer
  })
  // 每次都重新解析一份，用的地方会各自改材质和骨骼
  return cache[name].then(buf => new Promise((ok, fail) => new GLTFLoader().parse(buf, '', ok, fail)))
}
