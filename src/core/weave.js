// 自己的网格编织器：攒顶点、颜色和「随风摆」的权重，做成一个网格。
// 和工具包的 Batch 不同的是每个顶点多带一个 sway（摆幅, 相位），叶子和果串在顶点着色器里随风摆。
import * as T from 'three'

const UP = new T.Vector3(0, 1, 0)
const SIDE = new T.Vector3(1, 0, 0)

export const wind = { time: { value: 0 }, gust: { value: 1 } }

export class Weave {
  constructor() { this.p = []; this.c = []; this.s = []; this.i = [] }

  get count() { return this.p.length / 3 }

  vert(v, color, w = 0, phase = 0) {
    this.p.push(v.x, v.y, v.z)
    this.c.push(color.r, color.g, color.b)
    this.s.push(w, phase)
    return this.count - 1
  }

  tri(a, b, c) { this.i.push(a, b, c) }

  /** a b 是下边，c d 是上边。 */
  quad(a, b, c, d) { this.i.push(a, b, c, c, b, d) }

  /**
   * 沿一串点做一根管子。radii 和 points 一样长；paint(k, j) 给第 k 圈第 j 个顶点的颜色；
   * sway(k) 给第 k 圈的 [摆幅, 相位]。
   */
  tube(points, radii, sides, paint, sway = () => [0, 0]) {
    const rings = []
    let normal = null
    const tangent = new T.Vector3(), binormal = new T.Vector3(), at = new T.Vector3()
    for (let k = 0; k < points.length; k++) {
      const prev = points[Math.max(0, k - 1)], next = points[Math.min(points.length - 1, k + 1)]
      tangent.subVectors(next, prev).normalize()
      if (!normal) {
        const ref = Math.abs(tangent.y) < 0.9 ? UP : SIDE
        normal = new T.Vector3().crossVectors(ref, tangent).normalize()
      } else {
        normal.addScaledVector(tangent, -normal.dot(tangent)).normalize()
      }
      binormal.crossVectors(tangent, normal)
      const [w, ph] = sway(k)
      const ring = []
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2
        at.copy(points[k]).addScaledVector(normal, Math.cos(a) * radii[k]).addScaledVector(binormal, Math.sin(a) * radii[k])
        ring.push(this.vert(at, paint(k, j), w, ph))
      }
      rings.push(ring)
    }
    for (let k = 0; k < rings.length - 1; k++) {
      for (let j = 0; j < sides; j++) {
        const j2 = (j + 1) % sides
        this.quad(rings[k][j], rings[k][j2], rings[k + 1][j], rings[k + 1][j2])
      }
    }
    return this
  }

  mesh(material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.setAttribute('sway', new T.Float32BufferAttribute(this.s, 2))
    g.setIndex(this.i)
    g.computeVertexNormals()
    const m = new T.Mesh(g, material)
    m.castShadow = true
    m.receiveShadow = true
    return m
  }
}

/**
 * 会随风摆的 Lambert 材质，正反两面都画，背面法线翻过来、颜色淡一点（叶背比叶面浅）。
 * grain 是工具包的 makeGrain 结果，kind 是颗粒的种类。
 */
export function swayMaterial(grain, kind = 'leaf') {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  grain.apply(m, kind)
  const before = m.onBeforeCompile
  m.customProgramCacheKey = () => 'sway-' + kind
  m.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer)
    shader.uniforms.windTime = wind.time
    shader.uniforms.windGust = wind.gust
    shader.vertexShader = 'attribute vec2 sway;\nuniform float windTime, windGust;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      {
        float w = sway.x * windGust, p = sway.y;
        float slow = sin(windTime * 0.9 + p) + 0.45 * sin(windTime * 2.3 + 1.7 * p);
        transformed.x += w * (0.07 * slow);
        transformed.z += w * (0.05 * cos(windTime * 0.7 + 1.3 * p));
        transformed.y += w * (0.06 * sin(windTime * 1.4 + 0.6 * p) - 0.02);
      }`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  if (!gl_FrontFacing) normal = -normal;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb *= vec3(1.06, 1.1, 0.9);')
  }
  return m
}
