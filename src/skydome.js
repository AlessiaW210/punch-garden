// 第三人称时的天空（第七轮）：俯看全岛时背景是一片纯色，站到地上抬头看就需要一个真的天。
// 一个大球，从天顶到地平线慢慢变色，太阳那边有一团暖光，夜里有星星和月亮；四季的底色跟着整体气氛走。
// 这个文件是自己新写的。
import * as T from 'three'

const TOP = { spring: 0x86bfee, summer: 0x2f8ee6, autumn: 0x6fa6d8, winter: 0x8fb4e2 }
export function makeSkyDome(scene) {
  const u = { low: { value: new T.Color() }, top: { value: new T.Color() }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color() }, night: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms: u, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 low, top, sunDir, sunCol; uniform float night; varying vec3 vDir;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(vec3(i, 1.0)), h(vec3(i + vec2(1, 0), 1.0)), f.x), mix(h(vec3(i + vec2(0, 1), 1.0)), h(vec3(i + vec2(1, 1), 1.0)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float up = max(0.0, d.y);
        vec3 col = mix(low, top, pow(smoothstep(0.0, 0.75, up), 0.62));
        float s = max(0.0, dot(d, normalize(sunDir)));
        col += sunCol * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.3 + smoothstep(0.9985, 0.9992, s) * 1.2) * (1.0 - 0.45 * night);
        // 薄薄的云丝
        vec2 q = d.xz / (up + 0.18) * 1.6;
        float c = n2(q) * 0.55 + n2(q * 2.3 + 4.0) * 0.28 + n2(q * 5.1) * 0.17;
        col = mix(col, vec3(1.0) * mix(1.0, 0.36, night), smoothstep(0.5, 0.78, c) * smoothstep(0.03, 0.22, up) * 0.5 * (1.0 - 0.6 * night));
        // 星星
        vec3 cell = floor(d * 90.0); float r = h(cell);
        vec3 at = (cell + 0.5 + 0.3 * (vec3(h(cell + 1.0), h(cell + 2.0), h(cell + 3.0)) - 0.5)) / 90.0;
        col += vec3(0.9, 0.94, 1.0) * step(0.985, r) * smoothstep(0.0045, 0.001, distance(d, at)) * night * smoothstep(0.0, 0.25, up) * (0.5 + 80.0 * (r - 0.985));
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
  const ball = new T.Mesh(new T.SphereGeometry(800, 48, 32), mat)
  ball.frustumCulled = false; ball.renderOrder = -10; ball.visible = false
  scene.add(ball)
  const c = new T.Color()
  function update(on, camera, L, dir, season) {
    ball.visible = on
    if (!on) return
    ball.position.copy(camera.position)
    u.low.value.copy(L.bg)
    u.top.value.copy(L.bg).lerp(c.set(TOP[season] || TOP.spring), 0.75 * (1 - L.night)).multiplyScalar(1 - 0.45 * L.night)
    u.sunDir.value.copy(dir); u.sunCol.value.copy(L.sun); u.night.value = L.night
  }
  return { update }
}
