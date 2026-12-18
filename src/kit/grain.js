// 桃源工具包：表面颗粒。给带顶点色的 Lambert 材质加一层按世界坐标铺开的明暗颗粒，
// 这样大片的纯色（草地、墙、树叶）不会像塑料。颗粒贴图是一张可平铺的噪声，只做一次，所有材质共用。
// 这个文件是我们自己写的（Copyright (c) 2026 Longzhu Dong），不含别的项目的代码。
import * as T from 'three'
import { rng, clamp, octaves, tileTexture } from './tools.js'

// 三种表面的颗粒强度：草地最重，墙和木头居中，树叶最轻。
export const GRAIN = { grass: 1.1, walls: 0.8, leaf: 0.45 }

const SIZE = 512

/** 颗粒贴图。R 是大小不一的色斑，G 是逐像素的白噪声，B 是色斑加一点碎点。 */
function grainTexture(seed) {
  const draw = rng('grain-' + seed)
  const layers = []
  for (let cells = 4; cells <= SIZE; cells *= 2) layers.push([cells, 1])
  const blotch = octaves(SIZE, layers, () => draw() - 0.5, false).sum
  const bytes = new Uint8Array(SIZE * SIZE * 4)
  for (let k = 0; k < blotch.length; k++) {
    const v = blotch[k]
    bytes[k * 4] = clamp(125 + 77 * v, 0, 255)
    bytes[k * 4 + 1] = 255 * draw()
    bytes[k * 4 + 2] = clamp(140 + 46 * v + 80 * (draw() - 0.5), 0, 255)
    bytes[k * 4 + 3] = 255
  }
  return tileTexture(bytes, SIZE)
}

const VERTEX_HEAD = 'varying vec3 grainAt;\nvarying float grainUp;\n'
const VERTEX_BODY = `#include <begin_vertex>
  vec4 grainP = vec4(position, 1.0);
  vec3 grainN = normal;
  #ifdef USE_INSTANCING
    grainP = instanceMatrix * grainP;
    grainN = normalize(mat3(instanceMatrix) * grainN);
  #endif
  grainAt = (modelMatrix * grainP).xyz;
  grainUp = (mat3(modelMatrix) * grainN).y;`
const FRAGMENT_HEAD = 'varying vec3 grainAt;\nvarying float grainUp;\nuniform sampler2D grainMap;\nuniform float grainGain, grainSnow, grainLeaf, grainLand;\nuniform vec4 grainSeeA, grainSeeB;\n'
const FRAGMENT_BODY = `#include <color_fragment>
  // 第三人称的时候，镜头和主角之间那一条里的树叶、墙和屋顶按网点淡掉，主角就不会被挡住。地面不淡。
  if (grainSeeA.w > 0.5 && grainLand < 0.5) {
    vec3 axis = grainSeeB.xyz - grainSeeA.xyz;
    float span = max(0.001, length(axis));
    float along = dot(grainAt - grainSeeA.xyz, axis) / (span * span);
    float off = length(grainAt - grainSeeA.xyz - axis * along);
    float wide = mix(0.62 * span * 0.5 + 0.3, 0.26, clamp(along, 0.0, 1.0));
    float clearing = step(-0.2, along) * smoothstep(0.97, 0.84, along) * smoothstep(wide, wide * 0.55, off);
    float net = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (clearing > 0.02 + net * 0.97) discard;
  }
  {
    // 把世界坐标斜着压到一个平面上，竖墙和平地都能取到不重复的颗粒。
    vec2 plane = vec2(grainAt.x + 0.37 * grainAt.z, grainAt.y + 0.72 * grainAt.z - 0.23 * grainAt.x);
    vec3 coarse = texture2D(grainMap, plane * 0.22).rgb - 0.5;
    float fine = texture2D(grainMap, plane * 0.54).r - 0.5;
    float speck = 0.46 * coarse.r + 0.22 * coarse.g + 0.29 * coarse.b + 0.37 * fine;
    diffuseColor.rgb *= 1.0 + grainGain * speck;
    // 朝上的面落一层浅色。grainSnow 是 0 时只在颗粒最亮的地方有一点点（像落的灰、反的天光），越大盖得越满，1 是积雪。
    float topSide = smoothstep(0.39, 0.84, grainUp + 0.4 * speck);
    // 积雪厚薄不一：地面上按大块的斑和被风刮出来的纹，有的地方厚厚一层，有的地方露出底下的草和土（冬天才有层次）。
    float deep = smoothstep(0.12, 0.6, grainSnow);
    float drift = texture2D(grainMap, grainAt.xz * 0.013).b, ridge = texture2D(grainMap, vec2(grainAt.x * 0.05 + grainAt.z * 0.03, grainAt.z * 0.012 - grainAt.x * 0.006)).b;
    float lie = smoothstep(0.36, 0.66, 0.62 * drift + 0.38 * ridge);
    float cover = smoothstep(0.08, 0.89, grainSnow * mix(1.0, mix(0.3, 1.12, lie), deep * (0.35 + 0.65 * grainLand)) + 0.34 * coarse.b);
    // 树叶上盖得少一些，露出叶子。
    cover *= mix(1.0, 0.28 + 0.66 * smoothstep(0.35, 0.73, coarse.b + 0.5 + 0.3 * speck), grainLeaf);
    vec3 pale = vec3(0.815, 0.914, 0.99) * (0.925 + 0.37 * coarse.b);
    // 雪的颜色也分层：雪厚朝天的地方是暖一点的白，薄的、背着天的地方是淡蓝和淡紫
    pale = mix(pale, mix(vec3(0.58, 0.7, 0.92), vec3(0.97, 0.96, 0.97), smoothstep(0.2, 0.95, 0.75 * lie + 0.4 * (grainUp - 0.6) + 0.5 * coarse.b)), deep * 0.75);
    diffuseColor.rgb = mix(diffuseColor.rgb, pale, topSide * cover);
  }`

/**
 * 做一套颗粒。返回 { apply(material, kind), snow, dispose() }。snow.value 是 0 到 1 的积雪程度，默认 0。
 * apply 只处理不透明的 Lambert 材质，同一个材质只处理一次。kind 是 'grass'、'walls' 或 'leaf'。
 */
export function makeGrain(seed) {
  const grainMap = { value: grainTexture(seed) }, snow = { value: 0 }
  // 第三人称：从镜头 seeA 到主角 seeB 的一条线，seeA.w 是 1 才起作用
  const seeA = { value: new T.Vector4() }, seeB = { value: new T.Vector4() }
  function apply(material, kind = 'walls') {
    if (!material.isMeshLambertMaterial || material.transparent || material.userData.grained) return material
    material.userData.grained = true
    const gain = { value: GRAIN[kind] ?? GRAIN.walls }
    const before = material.onBeforeCompile
    material.customProgramCacheKey = () => 'grain-' + kind
    material.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer)
      shader.uniforms.grainMap = grainMap
      shader.uniforms.grainGain = gain
      shader.uniforms.grainSnow = snow
      shader.uniforms.grainLeaf = { value: kind === 'leaf' ? 1 : 0 }
      shader.uniforms.grainLand = { value: kind === 'grass' ? 1 : 0 }
      shader.uniforms.grainSeeA = seeA
      shader.uniforms.grainSeeB = seeB
      shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', VERTEX_BODY)
      shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace('#include <color_fragment>', FRAGMENT_BODY)
    }
    return material
  }
  return { apply, snow, seeA: seeA.value, seeB: seeB.value, dispose: () => grainMap.value.dispose() }
}
