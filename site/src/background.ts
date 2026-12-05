// Home page background: a square grid lit by two slow glows (two accent colors read from CSS tokens), drawn by one fragment shader.
// three.js is loaded on demand after first paint. A CSS grid is always there underneath, so the page
// looks right before three loads, when WebGL is missing, and when the canvas is paused.
const FPS = 30
const MAX_DPR = 1.5

const fragment = /* glsl */ `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
varying vec2 vUv;

float gridLine(vec2 p, float size, float width) {
  vec2 g = abs(fract(p / size - 0.5) - 0.5) / fwidth(p / size);
  return 1.0 - min(min(g.x, g.y) / width, 1.0);
}

void main() {
  vec2 px = vUv * uRes;
  float cell = 56.0;
  float minor = gridLine(px, cell, 1.0);
  float major = gridLine(px, cell * 4.0, 1.0);

  vec2 a = vec2(0.30 + 0.16 * sin(uTime * 0.11), 0.62 + 0.10 * cos(uTime * 0.09)) * uRes;
  vec2 b = vec2(0.74 + 0.12 * cos(uTime * 0.08), 0.44 + 0.14 * sin(uTime * 0.12)) * uRes;
  float reach = max(uRes.x, uRes.y) * 0.42;
  float la = exp(-pow(distance(px, a) / reach, 2.0) * 2.2);
  float lb = exp(-pow(distance(px, b) / (reach * 1.1), 2.0) * 2.2);

  vec3 glow = uA * la + uB * lb;

  float lines = minor * 0.05 + major * 0.06;
  vec3 col = vec3(1.0) * lines + glow * (minor * 0.27 + major * 0.17) + glow * 0.045;

  float fade = smoothstep(0.0, 0.22, vUv.y) * 0.8 + 0.2;
  gl_FragColor = vec4(col * fade, max(max(col.r, col.g), col.b));
}
`

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
`

const cssRgb = (name: string, fallback: string): [number, number, number] => {
  const hex = (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback).replace("#", "")
  const n = parseInt(hex.length === 3 ? hex.replace(/./g, "$&$&") : hex.slice(0, 6), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) as [number, number, number]
}

export const mountBackground = (host: HTMLElement): (() => void) => {
  let disposed = false
  let stop = () => {}
  const start = async () => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    let three: typeof import("three")
    try {
      three = await import("three")
    } catch {
      return
    }
    if (disposed) return
    const canvas = document.createElement("canvas")
    canvas.className = "bg-canvas"
    canvas.setAttribute("aria-hidden", "true")
    let renderer: import("three").WebGLRenderer
    try {
      renderer = new three.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" })
    } catch {
      return
    }
    const scene = new three.Scene()
    const camera = new three.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const uniforms = { uRes: { value: new three.Vector2(1, 1) }, uTime: { value: 0 }, uA: { value: new three.Vector3(...cssRgb("--glow-a", "#6fb8f0")) }, uB: { value: new three.Vector3(...cssRgb("--glow-b", "#3b6fd4")) } }
    const material = new three.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false })
    scene.add(new three.Mesh(new three.PlaneGeometry(2, 2), material))
    host.appendChild(canvas)

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      const w = host.clientWidth
      const h = host.clientHeight
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      uniforms.uRes.value.set(w * dpr, h * dpr)
    }
    const draw = (t: number) => {
      uniforms.uTime.value = t
      renderer.render(scene, camera)
    }
    resize()
    draw(12)
    requestAnimationFrame(() => canvas.classList.add("is-on"))

    let raf = 0
    let last = 0
    const t0 = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 1000 / FPS) return
      last = now
      draw(12 + (now - t0) / 1000)
    }
    const running = () => !document.hidden && !reduced.matches
    const sync = () => {
      cancelAnimationFrame(raf)
      if (running()) raf = requestAnimationFrame(loop)
      else draw(12)
    }
    const onResize = () => { resize(); if (!running()) draw(12) }
    const ro = new ResizeObserver(onResize)
    ro.observe(host)
    document.addEventListener("visibilitychange", sync)
    reduced.addEventListener("change", sync)
    sync()

    stop = () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener("visibilitychange", sync)
      reduced.removeEventListener("change", sync)
      material.dispose()
      renderer.dispose()
      canvas.remove()
    }
  }
  const idle = (window as any).requestIdleCallback as undefined | ((f: () => void, o?: object) => number)
  if (idle) idle(() => void start(), { timeout: 1200 })
  else setTimeout(() => void start(), 200)
  return () => { disposed = true; stop() }
}
