import { useEffect, useRef } from 'react'
import { useTheme, type Theme } from '../theme'

/**
 * WebGL hero background: the sea at El Marsa. One full-screen fragment shader draws a paper
 * sky, the sun (it follows the pointer a little and sinks as you scroll), and a perspective
 * sea with rolling crests and the sun's reflection shimmering on it, plus paper grain.
 * Renders only while on screen; draws a single still frame for reduced motion; falls back to
 * a CSS gradient if WebGL isn't available.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uScroll;
uniform vec3 uSkyTop; uniform vec3 uSkyLow; uniform vec3 uSun; uniform vec3 uSeaNear; uniform vec3 uSeaFar; uniform vec3 uCrest; uniform vec3 uRefl;
uniform float uHorizon;

float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;            // 0..1, y up
  float aspect = uRes.x / uRes.y;
  float h = uHorizon;                           // horizon height
  // sun: right of centre, follows the pointer slightly, sinks with scroll
  vec2 sunPos = vec2(0.515 + (uMouse.x - 0.5) * 0.04, h + 0.075 - uScroll * 0.14 + (uMouse.y - 0.5) * 0.015);
  float sunR = 0.068;
  vec2 d = (uv - sunPos) * vec2(aspect, 1.0);
  float dist = length(d);

  // sky: paper at the top, warming toward the horizon (more as the sun sets)
  float warm = smoothstep(1.0, h, uv.y) * (0.65 + uScroll * 0.6);
  vec3 col = mix(uSkyTop, uSkyLow, clamp(warm, 0.0, 1.0));
  col += uSun * 0.22 * exp(-dist * 5.5);                                   // glow
  col = mix(col, uSun, smoothstep(sunR, sunR - 0.004, dist));               // disc

  if (uv.y < h) {
    float depth = (h - uv.y) / h;                    // 0 at horizon → 1 at the bottom
    float persp = 1.0 / (depth + 0.06);
    vec3 sea = mix(uSeaFar, uSeaNear, smoothstep(0.0, 1.0, depth));
    // rolling crests, denser toward the horizon
    float x = uv.x * aspect;
    float w = sin(persp * 2.6 - uTime * 1.1 + sin(x * 3.0 + uTime * 0.35) * 0.9 + noise(vec2(x * 2.5, persp * 0.5)) * 2.4);
    float crest = smoothstep(0.9, 0.985, w) * smoothstep(0.0, 0.2, depth) * (1.0 - depth * 0.55);
    sea = mix(sea, uCrest, crest * 0.6);
    // the sun's reflection: a column that widens toward the viewer and shimmers
    float width = 0.018 + depth * 0.05;
    float column = smoothstep(width, 0.0, abs(uv.x - sunPos.x) * aspect * 0.6 + (noise(vec2(gl_FragCoord.y * 0.15, uTime)) - 0.5) * 0.02);
    // fine horizontal glints that flicker, fading toward the viewer
    float shimmer = smoothstep(0.55, 0.95, sin(gl_FragCoord.y * 0.55 / (depth + 0.25) + noise(vec2(x * 14.0, gl_FragCoord.y * 0.2)) * 5.0 - uTime * 2.4));
    float sunVisible = smoothstep(h - 0.05, h + 0.06, sunPos.y + sunR);
    sea = mix(sea, uRefl, column * shimmer * (1.0 - depth * 0.7) * 0.9 * sunVisible);
    // soft line at the horizon
    sea = mix(sea, uSkyLow, smoothstep(0.012, 0.0, h - uv.y) * 0.6);
    col = sea;
  }
  // paper grain
  col += (hash(gl_FragCoord.xy + floor(uTime * 12.0)) - 0.5) * 0.035;
  gl_FragColor = vec4(col, 1.0);
}`

type Palette = { skyTop: string; skyLow: string; sun: string; seaNear: string; seaFar: string; crest: string; refl: string }
const PALETTES: Record<Theme, Palette> = {
  light: { skyTop: '#f3efe6', skyLow: '#ffd3b0', sun: '#e8552d', seaNear: '#1d5f8f', seaFar: '#4a95c4', crest: '#fffdf8', refl: '#ff9a62' },
  dark: { skyTop: '#141311', skyLow: '#4a2016', sun: '#f06a43', seaNear: '#0a1a26', seaFar: '#183a52', crest: '#8fb6cf', refl: '#ff7a45' },
  night: { skyTop: '#07070b', skyLow: '#3a2410', sun: '#e3a346', seaNear: '#08101a', seaFar: '#162636', crest: '#7d93a6', refl: '#f0a04b' },
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

export function HeroSea({ scrollRef }: { scrollRef: React.RefObject<HTMLElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { theme } = useTheme()
  const palette = useRef(PALETTES[theme])
  palette.current = PALETTES[theme]

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    // any WebGL problem (disabled, blocklisted GPU, lost context) falls back to a still CSS sea
    const fallback = () => { c.classList.add('is-fallback') }
    let gl: WebGLRenderingContext | null = null
    let prog: WebGLProgram | null = null
    try {
      gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false })
      if (!gl || gl.isContextLost()) return fallback()
      const sh = (type: number, src: string) => {
        const s = gl!.createShader(type)
        if (!s) throw new Error('no shader')
        gl!.shaderSource(s, src)
        gl!.compileShader(s)
        if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(s) ?? 'compile')
        return s
      }
      prog = gl.createProgram()
      if (!prog) throw new Error('no program')
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link')
    } catch {
      return fallback()
    }
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const u = (n: string) => gl!.getUniformLocation(prog!, n)
    const U = { res: u('uRes'), time: u('uTime'), mouse: u('uMouse'), scroll: u('uScroll'), horizon: u('uHorizon'),
      skyTop: u('uSkyTop'), skyLow: u('uSkyLow'), sun: u('uSun'), seaNear: u('uSeaNear'), seaFar: u('uSeaFar'), crest: u('uCrest'), refl: u('uRefl') }

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }
    let scroll = 0
    let visible = true
    let raf = 0
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = c.clientWidth, h = c.clientHeight
      c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr))
      gl.viewport(0, 0, c.width, c.height)
    }
    const draw = () => {
      raf = 0
      if (!gl || gl.isContextLost()) return fallback()
      mouse.x += (mouse.tx - mouse.x) * 0.06
      mouse.y += (mouse.ty - mouse.y) * 0.06
      const p = palette.current
      gl.uniform2f(U.res, c.width, c.height)
      gl.uniform1f(U.time, reduce ? 4 : (performance.now() - t0) / 1000)
      gl.uniform2f(U.mouse, mouse.x, mouse.y)
      gl.uniform1f(U.scroll, scroll)
      gl.uniform1f(U.horizon, c.clientWidth < 720 ? 0.3 : 0.36)
      gl.uniform3fv(U.skyTop, rgb(p.skyTop)); gl.uniform3fv(U.skyLow, rgb(p.skyLow)); gl.uniform3fv(U.sun, rgb(p.sun))
      gl.uniform3fv(U.seaNear, rgb(p.seaNear)); gl.uniform3fv(U.seaFar, rgb(p.seaFar)); gl.uniform3fv(U.crest, rgb(p.crest)); gl.uniform3fv(U.refl, rgb(p.refl))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (visible && !reduce) raf = requestAnimationFrame(draw)
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw) }

    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      mouse.tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
      mouse.ty = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    }
    const scroller = scrollRef.current
    const onScroll = () => { scroll = Math.min(1, (scroller?.scrollTop ?? 0) / Math.max(1, c.clientHeight)); if (reduce) kick() }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick() })
    io.observe(c)
    const ro = new ResizeObserver(() => { resize(); kick() })
    ro.observe(c)
    window.addEventListener('pointermove', onMove, { passive: true })
    scroller?.addEventListener('scroll', onScroll, { passive: true })
    resize()
    kick()
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect(); ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      scroller?.removeEventListener('scroll', onScroll)
      // free GPU objects but keep the context: React may mount this effect again on the same canvas
      gl?.deleteBuffer(buf)
      gl?.deleteProgram(prog)
    }
  }, [scrollRef])

  // redraw once when the theme changes (the loop picks up the new palette)
  return <canvas ref={canvas} className="l-sea" aria-hidden="true" data-theme-key={theme} />
}
