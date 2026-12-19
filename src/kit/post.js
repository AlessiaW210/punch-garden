// 桃源工具包：镜头后期。先把场景画进一张带深度的高动态范围贴图，再用一个全屏着色器做七件事：
//   1. 接触阴影（物体贴近别的表面的地方压暗）
//   2. 微缩模型的景深（离对焦面远的、靠画面上下边的地方变模糊）
//   3. 很轻的柔化
//   4. 云影（一张噪声图慢慢飘过地面）和画面左上角的暖色天光
//   5. 亮处的光晕（灯、窗、水面高光）
//   6. 调色（饱和度、暖色、暗部偏蓝、中间调提亮、暗角）
//   7. 高光压缩（最亮的地方收一收，不死白）
// 所有数值都在 LOOK 里，可以在调用 makeLens 时改。
// 这个文件是我们自己写的（Copyright (c) 2026 Longzhu Dong），不含别的项目的代码。
import * as T from 'three'
import { clamp, octaves, tileTexture } from './tools.js'

/** 云影用的噪声图：128 像素，五层平滑的值噪声，越细的层越淡。只有一个通道。 */
export function cloudTexture(draw) {
  const size = 128, layers = []
  for (let k = 0, cells = 4; cells <= 64; k++, cells *= 2) layers.push([cells, 0.5 * Math.pow(0.555, k)])
  const field = octaves(size, layers, draw, true).sum
  const bytes = new Uint8Array(size * size)
  for (let k = 0; k < bytes.length; k++) bytes[k] = Math.min(255, 245 * field[k])
  return tileTexture(bytes, size, T.RedFormat)
}

export const LOOK = {
  // 光晕
  glowFrom: 0.43,          // 亮度超过这个值的像素才开始发光
  glowCap: 1.6,            // 单个像素参与光晕的亮度上限
  glowNear: 0.13,          // 近处一圈光晕的强度
  glowWide: 0.39,          // 大范围柔光的强度
  glowDay: 0.36,           // 白天光晕的总系数
  glowNight: 0.91,         // 夜晚光晕的总系数
  glowTint: [1.0, 0.91, 0.79],
  // 接触阴影
  shadeGapFrom: 0.025, shadeGapTo: 0.17,   // 前后相差多少开始算被挡住
  shadeFadeFrom: 0.23, shadeFadeTo: 1.35,  // 相差太多就不算（那是远处的东西）
  shadeGain: 0.066, shadeMax: 0.6,
  // 景深（正交相机，沙盘视角）
  focusFrom: 0.32, focusTo: 1.38,          // 离对焦面多远开始模糊、多远最模糊（以半个画面高为单位）
  edgeFrom: 0.29, edgeTo: 0.78,            // 画面上下边的模糊从哪里开始、到哪里最强
  blurMix: 1.58,
  // 景深（透视相机，第三人称）
  photoFocus: 0.48, photoEdge: 0.19, photoFar: 72, photoFarGain: 0.28,
  soften: 0.165,
  // 云影和天光
  cloudScale: 0.012, cloudDetail: 0.036,
  cloudFrom: 0.42, cloudTo: 0.68,
  sunlit: [1.07, 1.05, 1.02],              // 没有云影的地方乘这个颜色
  shaded: [0.76, 0.82, 0.94],              // 云影下面乘这个颜色
  hazeAt: [0.11, 1.06],                    // 暖色天光的中心（画面坐标，左下角是 0,0）
  hazeColor: [0.63, 0.37, 0.137],
  // 调色
  saturation: 1.055,
  warmth: [1.071, 1.045, 1.046],
  shadowLift: [0.001, 0.003, 0.009],
  midBoost: 0.118,
  vignette: 0.315,
  gamma: [1.078, 1.066, 1.055],
  knee: 0.78,                              // 亮度超过这个值的部分被压缩
}

const num = v => Number(v).toFixed(4)
const vec3 = a => `vec3(${a.map(num).join(',')})`

const QUAD_VERTEX = 'varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'

// 第一步的小着色器：取出画面里亮的部分并抹开。跑两遍，第二遍抹得更开。
function glowShader(L) {
  return `
    varying vec2 vUv;
    uniform sampler2D source;
    uniform vec2 stride;
    uniform bool pickBright;
    void main(){
      vec3 total = vec3(0.0);
      float weight = 0.0;
      for (int ix = -2; ix <= 2; ix++) {
        for (int iy = -2; iy <= 2; iy++) {
          vec2 step2 = vec2(float(ix), float(iy));
          vec3 sampleColor = texture2D(source, vUv + step2 * stride).rgb;
          float peak = max(sampleColor.r, max(sampleColor.g, sampleColor.b));
          float keep = pickBright ? smoothstep(${num(L.glowFrom)}, 1.0, peak) : 1.0;
          float w = exp(-0.36 * dot(step2, step2));
          total += min(sampleColor, vec3(${num(L.glowCap)})) * keep * w;
          weight += w;
        }
      }
      gl_FragColor = vec4(total / weight, 1.0);
    }`
}

function finishShader(L) {
  return `
    varying vec2 vUv;
    uniform sampler2D frame, depthMap, glowNear, glowWide, clouds;
    uniform vec2 texel;
    uniform vec4 lens;          // 近平面、远平面、对焦距离、是否透视相机
    uniform float shadeReach, blurSize, daylight, halfHeight, seconds, overcast, heat;
    uniform bool outdoors;
    uniform float gradeSat;     // 整体饱和度再乘一个数（四季调色用，默认 1）
    uniform vec3 gradeTint;     // 整体颜色再乘一个色（默认白）
    uniform mat4 clipToWorld;

    // 每次转一个黄金角，十二个采样点就能均匀铺满一个圆盘。
    const mat2 TURN = mat2(-0.7374, 0.6755, -0.6755, -0.7374);

    float eyeDistance(float stored){
      if (lens.w > 0.5) return lens.x * lens.y / (lens.y - stored * (lens.y - lens.x));
      return mix(lens.x, lens.y, stored);
    }

    // 1. 接触阴影：周围一圈像素里，比自己靠前一点的越多，自己越暗。
    // 第十轮：一左一右成对地比，先扣掉平面自己的斜度。原来海面、湖面会整片把自己压暗，只有主角身边一圈没压，看着像一圈发亮的影子跟着他跑
    float contactShade(float here){
      float blocked = 0.0;
      vec2 arm = vec2(1.0, 0.0);
      for (int k = 0; k < 8; k++) {
        arm = TURN * arm;
        vec2 reach = texel * arm * shadeReach * (0.16 + 0.15 * float(k));
        float p = eyeDistance(texture2D(depthMap, vUv + reach).x), q = eyeDistance(texture2D(depthMap, vUv - reach).x);
        float flat_ = lens.w > 0.5 ? 2.0 * p * q / (p + q) : 0.5 * (p + q);
        float gap = min(2.0 * (here - flat_), max(here - p, here - q)), front = max(here - p, here - q);
        blocked += smoothstep(${num(L.shadeGapFrom)}, ${num(L.shadeGapTo)}, gap) * (1.0 - smoothstep(${num(L.shadeFadeFrom)}, ${num(L.shadeFadeTo)}, front));
      }
      return 1.0 - min(${num(L.shadeMax)}, ${num(L.shadeGain)} * 1.5 * blocked);
    }

    // 2. 这个像素该模糊多少。
    float blurAmount(float here, vec2 fromCentre){
      if (lens.w > 0.5) {
        float off = abs(lens.z - here) / max(0.5, here);
        float amount = ${num(L.photoFocus)} * smoothstep(0.42, 1.26, off) + ${num(L.photoEdge)} * smoothstep(0.43, 0.79, length(fromCentre));
        if (here > ${num(L.photoFar)}) amount *= ${num(L.photoFarGain)};
        return blurSize * amount;
      }
      float off = abs(here - lens.z) / halfHeight;
      float byDepth = 0.97 * smoothstep(${num(L.focusFrom)}, ${num(L.focusTo)}, off);
      float byEdge = smoothstep(${num(L.edgeFrom)}, ${num(L.edgeTo)}, 0.89 * abs(fromCentre.y) + 0.52 * fromCentre.x * fromCentre.x);
      return blurSize * max(byDepth, byEdge);
    }

    // 第十轮：模糊背景时不把前面清楚的主角也抹进去，不然他跑起来身边拖着一圈影子
    vec3 discBlur(vec3 sharp, float amount, float here){
      vec3 total = sharp * 1.9; float heavy = 1.9;
      vec2 arm = vec2(1.0, 0.0);
      for (int k = 0; k < 12; k++) {
        arm = TURN * arm;
        vec2 spot = vUv + arm * texel * amount * (1.1 + 0.37 * float(k));
        float keep = 1.0;
        if (lens.w > 0.5) { float there = eyeDistance(texture2D(depthMap, spot).x); keep = smoothstep(0.86, 0.95, there / here); }
        total += texture2D(frame, spot).rgb * keep; heavy += keep;
      }
      return mix(sharp, total / heavy, min(1.0, amount * ${num(L.blurMix)}));
    }

    // 3. 上下左右各取半个多像素，和原图轻轻混一下。
    vec3 softened(vec3 color, float amount){
      vec2 dx = vec2(texel.x * 0.63, 0.0), dy = vec2(0.0, texel.y * 0.63);
      vec3 around = 0.25 * (texture2D(frame, vUv + dx).rgb + texture2D(frame, vUv - dx).rgb + texture2D(frame, vUv + dy).rgb + texture2D(frame, vUv - dy).rgb);
      return mix(color, around, ${num(L.soften)} * (1.0 - min(1.0, amount * 1.7)));
    }

    // 4. 云影和天光。
    vec3 skyLight(vec3 color, float stored){
      vec4 world = clipToWorld * vec4(vec3(vUv, stored) * 2.0 - 1.0, 1.0);
      world.xyz /= world.w;
      // 高的地方把取样点顺着太阳的方向推一点，云影才会爬上屋顶和山坡。
      vec2 ground = world.xz + world.y * vec2(0.48, 0.25);
      vec2 drift = seconds * vec2(-0.0041, 0.0016);
      float cloud = 0.74 * texture2D(clouds, ground * ${num(L.cloudScale)} + drift).r + 0.26 * texture2D(clouds, ground * ${num(L.cloudDetail)} + drift * 1.68).r;
      float cover = smoothstep(${num(L.cloudFrom)}, ${num(L.cloudTo)}, cloud + 0.07 * overcast);
      float sun = daylight * (1.0 - 0.79 * overcast);
      color *= mix(${vec3(L.sunlit)}, ${vec3(L.shaded)}, cover * sun);
      float haze = pow(max(0.0, 1.0 - 1.27 * distance(vUv, vec2(${num(L.hazeAt[0])}, ${num(L.hazeAt[1])}))), 3.0);
      float rays = 0.74 + 0.14 * sin(18.0 * vUv.x - 7.0 * vUv.y) + 0.07 * sin(43.0 * vUv.x + 22.0 * vUv.y);
      color += ${vec3(L.hazeColor)} * haze * sun * rays;
      return color + vec3(0.009, 0.007, 0.004) * sun;
    }

    // 6 和 7. 调色和高光压缩。
    vec3 grade(vec3 color, vec2 fromCentre){
      float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color = mix(vec3(grey), color, ${num(L.saturation)} * gradeSat);
      color *= ${vec3(L.warmth)} * gradeTint;
      color += ${vec3(L.shadowLift)} * (1.0 - smoothstep(0.0, 0.12, grey));
      color *= 1.0 + ${num(L.midBoost)} * smoothstep(0.12, 0.54, grey);
      color *= 1.04 - ${num(L.vignette)} * smoothstep(0.36, 0.8, length(fromCentre));
      color = pow(max(color, vec3(0.0)), ${vec3(L.gamma)});
      float knee = ${num(L.knee)}, room = 1.0 - knee;
      vec3 over = max(color - knee, vec3(0.0));
      return min(color, vec3(knee)) + room * (1.0 - exp(-over / room));
    }

    void main(){
      float stored = texture2D(depthMap, vUv).x;
      float here = eyeDistance(stored);
      // 热浪（第十轮）：贴着地面的远处，热气往上飘，画面跟着一点点晃
      vec2 seen = vUv;
      if (heat > 0.01 && lens.w > 0.5) { float far = smoothstep(9.0, 34.0, here) * smoothstep(0.82, 0.5, vUv.y) * heat; seen += far * texel * 2.6 * vec2(sin(vUv.y * 190.0 - seconds * 5.2) + 0.6 * sin(vUv.y * 83.0 - seconds * 3.1 + vUv.x * 24.0), 0.0); }
      vec3 color = texture2D(frame, seen).rgb;
      vec2 fromCentre = (vUv - 0.5) * vec2(1.0, 1.35);
      float shade = contactShade(here);
      float amount = blurAmount(here, fromCentre);
      color = discBlur(color, amount, here);
      color = softened(color, amount);
      color *= shade;
      if (outdoors && here < 86.0) color = skyLight(color, stored);
      vec3 glow = ${num(L.glowNear)} * texture2D(glowNear, vUv).rgb + ${num(L.glowWide)} * texture2D(glowWide, vUv).rgb;
      color += glow * mix(${num(L.glowNight)}, ${num(L.glowDay)}, daylight) * ${vec3(L.glowTint)};
      gl_FragColor = vec4(grade(color, fromCentre), 1.0);
      #include <colorspace_fragment>
    }`
}

/**
 * 做一个镜头。返回 render(options)：
 *   night     0 是白天，1 是深夜
 *   blur      是否开景深，默认开
 *   scene     要画的场景，默认是 makeLens 时给的
 *   camera    用哪台相机，默认是 makeLens 时给的。相机的 userData.focus 是对焦距离
 *   weather   室外场景给 { clouds: 云影贴图, seconds: 时间, overcast: 0 到 1 的阴天程度 }，室内不给
 * soft 为真时不用高动态范围和抗锯齿（给性能差的机器）。look 里可以改 LOOK 的任何一项。
 */
export function makeLens(renderer, defaultScene, defaultCamera, { soft = false, look = {} } = {}) {
  const L = { ...LOOK, ...look }
  const floats = !soft && renderer.extensions.has('EXT_color_buffer_float')
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: floats ? T.HalfFloatType : T.UnsignedByteType,
    samples: soft ? 0 : 4,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const glowNear = new T.WebGLRenderTarget(1, 1), glowWide = new T.WebGLRenderTarget(1, 1)
  const material = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader: QUAD_VERTEX, fragmentShader, depthTest: false, depthWrite: false })

  const glowUniforms = { source: { value: null }, stride: { value: new T.Vector2() }, pickBright: { value: true } }
  const glowPass = material(glowUniforms, glowShader(L))
  const u = {
    frame: { value: frame.texture }, depthMap: { value: frame.depthTexture },
    glowNear: { value: glowNear.texture }, glowWide: { value: glowWide.texture }, clouds: { value: null },
    texel: { value: new T.Vector2() }, lens: { value: new T.Vector4() },
    shadeReach: { value: 1 }, blurSize: { value: 1 }, daylight: { value: 1 }, halfHeight: { value: 15 },
    seconds: { value: 0 }, overcast: { value: 0 }, heat: { value: 0 }, outdoors: { value: false }, clipToWorld: { value: new T.Matrix4() },
    gradeSat: { value: 1 }, gradeTint: { value: new T.Vector3(1, 1, 1) },
  }
  const finishPass = material(u, finishShader(L))

  const quadScene = new T.Scene(), quadCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), finishPass)
  quadScene.add(quad)
  const runQuad = (pass, target) => { quad.material = pass; renderer.setRenderTarget(target); renderer.render(quadScene, quadCamera) }

  return function render({ night = 0, blur = true, scene = defaultScene, camera = defaultCamera, weather = null, grade = null } = {}) {
    // grade：{ sat, tint: [r, g, b] }，在 LOOK 的调色上再调一层（比如按季节），不给就不变
    u.gradeSat.value = grade ? grade.sat ?? 1 : 1
    if (grade && grade.tint) u.gradeTint.value.set(...grade.tint); else u.gradeTint.value.set(1, 1, 1)
    const width = renderer.domElement.width, height = renderer.domElement.height
    if (frame.width !== width || frame.height !== height) {
      frame.setSize(width, height)
      glowNear.setSize(Math.ceil(width / 4), Math.ceil(height / 4))
      glowWide.setSize(Math.ceil(width / 10), Math.ceil(height / 10))
    }
    const top = camera.top || 15
    u.lens.value.set(camera.near, camera.far, camera.userData.focus || 50, camera.isPerspectiveCamera ? 1 : 0)
    u.texel.value.set(1 / width, 1 / height)
    u.shadeReach.value = clamp(0.102 * height / top, 3, 16)
    u.blurSize.value = clamp(height / 935, 0.74, 1.34) * Number(blur)   // blur 可以是 0 到 1 之间的数：虚化的轻重
    u.daylight.value = 1 - night
    u.halfHeight.value = top
    u.outdoors.value = !!weather
    u.clouds.value = weather ? weather.clouds : null
    u.seconds.value = weather ? weather.seconds || 0 : 0
    u.overcast.value = weather ? weather.overcast || 0 : 0
    u.heat.value = weather ? weather.heat || 0 : 0
    u.clipToWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)

    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    glowUniforms.source.value = frame.texture
    glowUniforms.pickBright.value = true
    glowUniforms.stride.value.set(1.53 / width, 1.53 / height)
    runQuad(glowPass, glowNear)
    glowUniforms.source.value = glowNear.texture
    glowUniforms.pickBright.value = false
    glowUniforms.stride.value.set(7.6 / width, 7.6 / height)
    runQuad(glowPass, glowWide)
    runQuad(finishPass, null)
  }
}
