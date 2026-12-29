// 云雾和神光：
//   云：岛底下的岩石被一团团云包着；岛边飘一圈薄雾；很远的下面是一片云海。
//       所有云团攒在一个网格里，在顶点着色器里转成始终面向镜头的面片，一次画完。颜色随一天的光变。
//   神光：神树上方落下一道淡金色的光柱，树冠周围一圈光晕；八块地方的石柱顶上各一颗光珠，往上一缕细光。
import * as T from 'three'
import { rng, glowTexture } from '../kit/tools.js'
import { COLOR } from '../config/palette.js'
import { LAYOUT } from '../config/layout.js'

const R = LAYOUT.island

/** 一团云的贴图：几个软圆叠在一起，底边略暗。 */
function cloudSprite() {
  const size = 256, c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d'), draw = rng('cloud-sprite')
  for (let k = 0; k < 14; k++) {
    const x = size * (0.25 + 0.5 * draw()), y = size * (0.35 + 0.3 * draw()), r = size * (0.12 + 0.16 * draw())
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    const shade = Math.round(225 + 30 * (1 - y / size))
    grad.addColorStop(0, `rgba(${shade},${shade},${shade + 3},0.9)`)
    grad.addColorStop(0.6, `rgba(${shade},${shade},${shade + 3},0.5)`)
    grad.addColorStop(1, `rgba(${shade},${shade},${shade},0)`)
    g.fillStyle = grad
    g.fillRect(0, 0, size, size)
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}

function cloudLayer() {
  const draw = rng('clouds-layer')
  const centers = [], corners = [], sizes = [], alphas = [], idx = []
  const add = (x, y, z, s, a) => {
    const first = centers.length / 3
    for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      centers.push(x, y, z); corners.push(cx, cy); sizes.push(s); alphas.push(a)
    }
    idx.push(first, first + 1, first + 2, first + 2, first + 1, first + 3)
  }
  // 岛边的薄雾：贴着石栏外面，一圈
  for (let i = 0; i < 260; i++) {
    const a = draw() * Math.PI * 2, r = R + 4 + draw() * 10
    add(Math.cos(a) * r, LAYOUT.meadow - 6 - draw() * 5, Math.sin(a) * r, 4 + draw() * 4, 0.4)
  }
  // 包着岩石的云：越往下越靠里
  for (let i = 0; i < 520; i++) {
    const v = draw(), a = draw() * Math.PI * 2
    const y = LAYOUT.meadow - 3 - v * 36
    const r = (R - 1.5) * (1 - v) * (0.75 + 0.45 * draw()) + 6
    add(Math.cos(a) * r, y, Math.sin(a) * r, 9 + draw() * 14, 0.85)
  }
  // 下面很远的云海
  for (let i = 0; i < 420; i++) {
    const a = draw() * Math.PI * 2, r = 40 + Math.sqrt(draw()) * 280
    add(Math.cos(a) * r, -48 - draw() * 10, Math.sin(a) * r, 22 + draw() * 26, 0.9)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(centers, 3))
  geo.setAttribute('corner', new T.Float32BufferAttribute(corners, 2))
  geo.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  geo.setAttribute('alpha', new T.Float32BufferAttribute(alphas, 1))
  geo.setIndex(idx)
  const uniforms = { map: { value: cloudSprite() }, tint: { value: new T.Color(1, 1, 1) }, shade: { value: new T.Color(0.8, 0.82, 0.9) }, time: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec2 corner; attribute float size; attribute float alpha;
      uniform float time;
      varying vec2 vUv; varying float vAlpha; varying float vLow;
      void main(){
        vec3 p = position;
        p.x += 1.2 * sin(time * 0.05 + position.z * 0.05);
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        view.xy += corner * size;
        vUv = corner * 0.5 + 0.5;
        vAlpha = alpha;
        vLow = clamp(-(position.y + 2.0) / 50.0, 0.0, 1.0);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 tint; uniform vec3 shade;
      varying vec2 vUv; varying float vAlpha; varying float vLow;
      void main(){
        vec4 t = texture2D(map, vUv);
        vec3 c = mix(tint, tint * shade, (1.0 - vUv.y) * 0.6 + 0.2 * vLow) * t.rgb;
        gl_FragColor = vec4(c, t.a * vAlpha);
        if (gl_FragColor.a < 0.01) discard;
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2; mesh.name = 'mist'
  return { mesh, uniforms }
}

/** 一根从下往上淡掉的光柱。 */
function beam(radiusTop, radiusBottom, height, color, strength) {
  const geo = new T.CylinderGeometry(radiusTop, radiusBottom, height, 32, 1, true).translate(0, height / 2, 0)
  const uniforms = { color: { value: new T.Color(color) }, strength: { value: strength } }
  const mat = new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `
      varying float vUp; varying float vEdge;
      void main(){
        vUp = uv.y;
        vec3 n = normalize(normalMatrix * normal);
        vEdge = abs(n.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 color; uniform float strength;
      varying float vUp; varying float vEdge;
      void main(){
        float a = strength * pow(max(0.0, 1.0 - vUp), 1.6) * smoothstep(0.0, 0.06, vUp) * vEdge * vEdge;
        gl_FragColor = vec4(color * a, 1.0);
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.renderOrder = 3
  return { mesh, uniforms }
}

export function makeSkyAndHoly(scene, orbs, treeBase) {
  const clouds = cloudLayer()
  scene.add(clouds.mesh)

  const glow = glowTexture()
  const holy = COLOR.holy
  // 神树：落下的光柱和树冠周围的光晕
  const treeBeam = beam(5, 7.5, 70, holy, 0.16)
  treeBeam.mesh.position.set(treeBase.x, treeBase.y, treeBase.z)
  scene.add(treeBeam.mesh)
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: holy, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.3 }))
  halo.scale.setScalar(22)
  halo.position.set(treeBase.x, treeBase.y + 8, treeBase.z)
  scene.add(halo)

  // 八块地方的光珠和细光
  const orbSprites = [], orbBeams = []
  for (const o of orbs) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: holy, blending: T.AdditiveBlending, depthWrite: false, transparent: true }))
    s.scale.setScalar(2.4)
    s.position.copy(o.at)
    scene.add(s)
    orbSprites.push(s)
    const b = beam(0.25, 0.4, 26, holy, 0.35)
    b.mesh.position.copy(o.at)
    scene.add(b.mesh)
    orbBeams.push(b)
  }

  let time = 0
  return {
    update(dt, light) {
      time += dt
      clouds.uniforms.time.value = time
      // 云的颜色：白天近白，带一点天光；傍晚染上暖色；夜里是柔和的蓝灰
      const tint = new T.Color(1, 1, 1).lerp(light.sky, 0.35).lerp(light.bg, 0.25)
      tint.multiplyScalar(1 - 0.45 * light.night)
      clouds.uniforms.tint.value.copy(tint)
      const breathe = 0.85 + 0.15 * Math.sin(time * 0.6)
      treeBeam.uniforms.strength.value = (0.12 + 0.1 * light.night) * breathe
      halo.material.opacity = (0.22 + 0.25 * light.night) * breathe
      orbSprites.forEach((s, i) => { s.material.opacity = (0.55 + 0.45 * light.night) * (0.85 + 0.15 * Math.sin(time * 1.3 + i)) })
      orbBeams.forEach(b => { b.uniforms.strength.value = 0.15 + 0.35 * light.night })
    },
  }
}
