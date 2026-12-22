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

const VERTEX_HEAD = 'uniform vec4 grainMe;\nuniform vec4 grainPals[3];\nvarying vec3 grainAt;\nvarying float grainUp;\n'
const VERTEX_BODY = `#include <begin_vertex>
  vec4 grainP = vec4(position, 1.0);
  vec3 grainN = normal;
  #ifdef USE_INSTANCING
    grainP = instanceMatrix * grainP;
    grainN = normalize(mat3(instanceMatrix) * grainN);
  #endif
  #ifdef USE_TUFT
    // 主角脚边的草伏下去，不把他的腿埋住
    vec3 tuftAt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float press = grainMe.w * smoothstep(0.62, 0.2, distance(tuftAt.xz, grainMe.xz)) * step(abs(tuftAt.y - grainMe.y), 0.6);
    // 第十一轮：跟着 Punch 的三个小伙伴走过，花和草也让开，腿不被花埋住
    for (int i = 0; i < 3; i++) press = max(press, grainPals[i].w * smoothstep(0.5, 0.16, distance(tuftAt.xz, grainPals[i].xz)) * step(abs(tuftAt.y - grainPals[i].y), 0.6));
    transformed.y *= 1.0 - 0.78 * press;
    transformed.xz *= 1.0 + 0.5 * press;
  #endif
  #if defined(USE_BEND) && defined(USE_INSTANCING)
    // 第十二轮：庄稼、香蒲、灌木、高草这些一棵一棵摆的植物，主角和小伙伴走过时枝叶往两边分开，不从中间穿过去
    {
      mat4 bendM = modelMatrix * instanceMatrix;
      vec3 bendBase = (bendM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vec3 bendW = (bendM * vec4(transformed, 1.0)).xyz;
      float bendUp = bendW.y - bendBase.y;
      float bendH = clamp(bendUp / 0.3, 0.0, 1.0) * smoothstep(1.7, 1.1, bendUp);
      vec3 bendPush = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec4 P = i == 0 ? grainMe : grainPals[i - 1];
        vec2 d = bendW.xz - P.xz; float r = length(d);
        float k = P.w * step(abs(bendBase.y - P.y), 0.9) * bendH * smoothstep(0.62, 0.3, r);
        vec2 dir = r > 0.001 ? d / r : vec2(1.0, 0.0);
        bendPush.xz += dir * k * (0.48 - min(r, 0.48));
        bendPush.y -= k * 0.35 * bendUp;
      }
      transformed += inverse(mat3(bendM)) * bendPush;
    }
  #endif
  grainAt = (modelMatrix * grainP).xyz;
  grainUp = (mat3(modelMatrix) * grainN).y;`
const FRAGMENT_HEAD = 'varying vec3 grainAt;\nvarying float grainUp;\nuniform sampler2D grainMap;\nuniform float grainGain, grainSnow, grainLeaf, grainLand, grainLive;\nuniform vec4 grainSeeA, grainSeeB;\nuniform float grainWet;\nuniform vec3 grainSky;\nfloat grainPool = 0.0;\n'
const FRAGMENT_BODY = `#include <color_fragment>
  // 第三人称的时候，镜头和主角之间那一条里的树叶、墙和屋顶按网点淡掉，主角就不会被挡住。地面不淡。
  if (grainSeeA.w > 0.5 && grainLand < 0.5) {
    vec3 axis = grainSeeB.xyz - grainSeeA.xyz;
    float span = max(0.001, length(axis));
    float along = dot(grainAt - grainSeeA.xyz, axis) / (span * span);
    vec3 aside = grainAt - grainSeeA.xyz - axis * along;
    // 视线以下的部分一起淡掉，地上不留一截截树桩似的木块
    aside.y = max(0.0, aside.y);
    float off = length(aside);
    float wide = mix(0.62, 0.24, clamp(along, 0.0, 1.0));
    // 第九轮：脚边的地板、台阶、桌面、木箱的顶不淡，不然跑过的地方会露出黑灰的底；只有真的挡在他身前、比他高的才淡
    float feet = grainSeeB.y - 0.4, tall = smoothstep(0.06, 0.2, grainAt.y - feet) * (1.0 - step(0.75, grainUp) * step(grainAt.y, feet + 0.3));
    float clearing = step(-0.2, along) * smoothstep(0.97, 0.84, along) * smoothstep(wide, wide * 0.7, off) * tall;
    // 猴子、动物和花不淡出半截身子（淡了一半像鬼影），只有贴到镜头上了才让开
    // 第十轮：船、房子、小摊、树干也不再变透明，镜头自己绕开它们（player.js）；只有树叶还会让出一条缝
    if (abs(grainLive) > 0.5) clearing = smoothstep(0.42, 0.24, length(grainAt - grainSeeA.xyz));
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
    // 雨后（第八轮）：颜色吸了水深一点、浓一点；平的地面上汪着一小片一小片的水，映着天
    if (grainWet > 0.01) {
      float g0 = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb = mix(vec3(g0), diffuseColor.rgb, 1.0 + 0.22 * grainWet) * (1.0 - 0.13 * grainWet);
      // 水洼的形状要圆润，用几道错开的正弦波叠出来，边上再抖一点点
      vec2 w = grainAt.xz + 0.5 * vec2(sin(grainAt.z * 1.7), sin(grainAt.x * 1.9));
      float hollow = sin(w.x * 0.83 + 1.7 * sin(w.y * 0.31)) * sin(w.y * 0.97 + 1.4 * sin(w.x * 0.27)) * (0.6 + 0.4 * sin(w.x * 0.11 + w.y * 0.13)) + 0.05 * fine;
      grainPool = grainLand * grainWet * smoothstep(0.975, 0.995, grainUp) * smoothstep(0.7, 0.78, hollow);
    }
  }`
const FRAGMENT_POOL = `if (grainPool > 0.0) {
    vec3 ray = normalize(grainAt - cameraPosition);
    float shine = mix(0.5, 0.9, pow(1.0 - abs(ray.y), 2.0));
    outgoingLight = mix(outgoingLight, grainSky * (0.74 + 0.07 * sin(grainAt.x * 9.0 + grainAt.z * 7.0)), grainPool * shine);
  }
  #include <opaque_fragment>`

/**
 * 做一套颗粒。返回 { apply(material, kind), snow, dispose() }。snow.value 是 0 到 1 的积雪程度，默认 0。
 * apply 只处理不透明的 Lambert 材质，同一个材质只处理一次。kind 是 'grass'、'walls' 或 'leaf'。
 */
export function makeGrain(seed) {
  const grainMap = { value: grainTexture(seed) }, snow = { value: 0 }
  // 第三人称：从镜头 seeA 到主角 seeB 的一条线，seeA.w 是 1 才起作用
  const wet = { value: 0 }, sky = { value: new T.Color(0xdde8f0) }, me = { value: new T.Vector4() }, pals = { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }
  const seeA = { value: new T.Vector4() }, seeB = { value: new T.Vector4() }
  function apply(material, kind = 'walls') {
    if (!material.isMeshLambertMaterial || material.transparent || material.userData.grained) return material
    material.userData.grained = true; material.userData.grainKind = kind
    const gain = { value: GRAIN[kind === 'live' ? 'leaf' : kind] ?? GRAIN.walls }
    const before = material.onBeforeCompile
    material.customProgramCacheKey = () => 'grain-' + kind + (material.defines?.USE_TUFT ? 'tuft' : '') + (material.defines?.USE_BEND ? 'bend' : '')
    material.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer)
      shader.uniforms.grainMap = grainMap
      shader.uniforms.grainGain = gain
      shader.uniforms.grainSnow = snow
      shader.uniforms.grainLeaf = { value: kind === 'leaf' || kind === 'live' ? 1 : 0 }
      shader.uniforms.grainLive = { value: kind === 'leaf' || kind === 'grass' ? 0 : 1 }
      shader.uniforms.grainLand = { value: kind === 'grass' ? 1 : 0 }
      shader.uniforms.grainSeeA = seeA
      shader.uniforms.grainWet = wet
      shader.uniforms.grainSky = sky
      shader.uniforms.grainMe = me
      shader.uniforms.grainPals = pals
      shader.uniforms.grainSeeB = seeB
      shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <begin_vertex>', VERTEX_BODY)
      shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace('#include <color_fragment>', FRAGMENT_BODY).replace('#include <opaque_fragment>', FRAGMENT_POOL).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_TUFT\n totalEmissiveRadiance += diffuseColor.rgb * grainSky * 0.5;   // 花瓣和草叶透光，逆着光看也不发黑\n#endif')
    }
    return material
  }
  return { apply, snow, wet, sky: sky.value, me: me.value, pals: pals.value, seeA: seeA.value, seeB: seeB.value, dispose: () => grainMap.value.dispose() }
}
