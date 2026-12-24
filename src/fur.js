// 第十六轮：一层一层的毛（壳层毛）。这个文件是自己新写的。
// 做法：把身子的网格再画十几遍，每一遍沿法线往外推一点点；每一层只留下一根根毛所在的小点，
// 越往外留得越少、点越细，叠起来就是一根根往外变尖的毛。脸、手脚、眼睛、鼻子按顶点颜色认出来，不长毛。
// 毛根暗一点、毛尖亮一点，逆光时边上一圈发亮，看起来就软了，不再像橡皮泥。
// 层和身子共用同一副骨骼，所以动作、呼吸、东张西望都跟着走，不用另算。
import * as T from 'three'

/**
 * mesh：带骨骼的身子；o.layers：几层；o.len：毛多长（模型单位）；o.dense：每单位多少根；
 * o.mask：'monkey'（粉色的脸和手脚不长毛）或 'plush'（只有很暗和很亮的地方不长毛）
 */
export function addFur(mesh, o = {}) {
  const layers = o.layers ?? 12, len = o.len ?? 0.03, dense = o.dense ?? 70, mask = o.mask ?? 'monkey'
  const geo = mesh.geometry, col = geo.getAttribute('color'), n = geo.getAttribute('position').count
  const fur = new Float32Array(n)
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  for (let i = 0; i < n; i++) {
    const r = col ? col.getX(i) : 0.5, g = col ? col.getY(i) : 0.5, b = col ? col.getZ(i) : 0.5
    const lum = 0.3 * r + 0.59 * g + 0.11 * b
    let k = sm(0.01, 0.05, lum) * sm(0.85, 0.6, lum)            // 眼睛（很暗）和眼里的光（很白）不长毛
    if (mask === 'monkey') k *= sm(0.3, 0.16, r - g)               // 粉色的脸、耳朵、手脚不长毛
    fur[i] = k
  }
  geo.setAttribute('fur', new T.BufferAttribute(fur, 1))
  sheen(mesh.material)
  const shells = []
  for (let l = 1; l <= layers; l++) {
    const h = l / layers
    const mat = new T.MeshLambertMaterial({ vertexColors: true })
    mat.onBeforeCompile = sh => {
      sh.uniforms.uH = { value: h }
      sh.uniforms.uLen = { value: len }
      sh.uniforms.uDense = { value: dense }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float fur;\nuniform float uH, uLen, uDense;\nvarying vec3 vFurP;\nvarying float vFur;')
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
          vFur = fur; vFurP = position * uDense;
          // 第十六轮改：毛顺着身体往下、往后贴着长（像真的猴子毛被梳过），不是直直地竖着扎出来
          transformed += normalize(objectNormal) * uLen * uH * fur;
          transformed.y -= uLen * uH * uH * 1.1 * fur;
          transformed.z -= uLen * uH * uH * 0.4 * fur;`)
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform float uH;
          varying vec3 vFurP;
          varying float vFur;
          float furHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          {
            // 每个小格子里一根毛：格子里随机一个位置是毛的中心，毛越往外越细；有的毛短，提前断掉
            vec3 cell = floor(vFurP), f = fract(vFurP);
            vec3 c = vec3(furHash(cell), furHash(cell + 17.3), furHash(cell + 41.9)) * 0.5 + 0.25;
            float tall = 0.45 + 0.55 * furHash(cell + 7.1);
            float r = length(f - c);
            if (vFur < 0.08 || uH > tall * vFur || r > 0.7 * (1.0 - 0.8 * uH / tall)) discard;
            diffuseColor.rgb *= mix(0.88, 1.08, uH) * (0.96 + 0.08 * furHash(cell + 3.3));
          }`)
    }
    sheen(mat, null, true)
    mat.customProgramCacheKey = () => 'fur-shell'
    const s = new T.SkinnedMesh(geo, mat)
    s.bind(mesh.skeleton, mesh.bindMatrix)
    s.position.copy(mesh.position); s.quaternion.copy(mesh.quaternion); s.scale.copy(mesh.scale)
    s.frustumCulled = false
    s.castShadow = false
    s.receiveShadow = true
    s.renderOrder = l
    mesh.parent.add(s)
    shells.push(s)
  }
  return shells
}

// 毛的边上一圈柔光：越是侧着对镜头的地方越亮一点，像逆光里的绒毛。身子本身和每一层毛都加。
function sheen(mat, _ = null, chain = false) {
  const before = chain ? mat.onBeforeCompile : null
  mat.onBeforeCompile = (sh, r) => {
    if (before) before(sh, r)
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fr = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        totalEmissiveRadiance += diffuseColor.rgb * pow(fr, 2.5) * 0.35; }`)
  }
  if (!chain) mat.customProgramCacheKey = () => 'fur-sheen'
}
