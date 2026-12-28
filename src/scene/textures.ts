/**
 * Procedural textures that mimic the materials seen in the walkthrough video.
 * Everything is drawn on canvases at runtime: no image assets, no network.
 * Each texture covers `size` metres of world space (see `worldSize`) and repeats.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'

type Draw = (ctx: CanvasRenderingContext2D, s: number) => void

const cache = new Map<string, Texture>()

function make(key: string, px: number, draw: Draw): Texture {
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = c.height = px
  const ctx = c.getContext('2d')!
  draw(ctx, px)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  cache.set(key, t)
  return t
}

// deterministic PRNG so textures are stable between reloads
function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

function speckle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colors: string[], density: number, maxR: number, seed: number) {
  const r = rng(seed)
  const n = Math.floor(w * h * density)
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(r() * colors.length)]
    const rad = 0.5 + r() * maxR
    ctx.beginPath()
    ctx.ellipse(x + r() * w, y + r() * h, rad, rad * (0.5 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
}

function noise(ctx: CanvasRenderingContext2D, s: number, alpha: number, seed: number) {
  const r = rng(seed)
  const img = ctx.getImageData(0, 0, s, s)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 255 * alpha
    img.data[i] += n
    img.data[i + 1] += n
    img.data[i + 2] += n
  }
  ctx.putImageData(img, 0, 0)
}

/** Polished black/white/grey granite — the staircase and landings. */
export const granite = () =>
  make('granite', 512, (ctx, s) => {
    ctx.fillStyle = '#9a9b9e'
    ctx.fillRect(0, 0, s, s)
    speckle(ctx, 0, 0, s, s, ['#2b2c2f', '#1c1d20', '#d9dadc', '#f2f2f2', '#6d6f73', '#5a5550'], 0.05, 2.6, 7)
  })

/** Courtyard: speckled terrazzo squares set on the diagonal, framed by dark mosaic bands. */
export const courtyardTiles = () =>
  make('courtyard', 512, (ctx, s) => {
    ctx.fillStyle = '#c9c9c8'
    ctx.fillRect(0, 0, s, s)
    speckle(ctx, 0, 0, s, s, ['#4b4c4f', '#8b8c8f', '#ececec', '#2d2e31'], 0.035, 1.6, 3)
    // diagonal mosaic bands (two directions), each made of small dark squares
    ctx.save()
    ctx.translate(s / 2, s / 2)
    ctx.rotate(Math.PI / 4)
    const span = s * Math.SQRT2
    const cell = span / 2
    const band = cell * 0.13
    const tile = band / 3
    const r = rng(11)
    for (let k = -2; k <= 2; k++) {
      const off = k * cell
      for (let t = -span; t < span; t += tile) {
        for (let j = 0; j < 3; j++) {
          const g = 70 + r() * 40
          ctx.fillStyle = `rgb(${g},${g + 2},${g + 6})`
          ctx.fillRect(t + 0.6, off - band / 2 + j * tile + 0.6, tile - 1.2, tile - 1.2)
          ctx.fillRect(off - band / 2 + j * tile + 0.6, t + 0.6, tile - 1.2, tile - 1.2)
        }
      }
    }
    ctx.restore()
  })

/** Large light-grey porcelain tiles with thin grout (ground-floor flat). */
export const greyTiles = () =>
  make('greyTiles', 256, (ctx, s) => {
    ctx.fillStyle = '#b9bcbf'
    ctx.fillRect(0, 0, s, s)
    noise(ctx, s, 0.06, 5)
    ctx.strokeStyle = 'rgba(120,124,128,0.9)'
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, s - 2, s - 2)
  })

/** Cream tiles laid on the diagonal (first-floor flat). */
export const creamDiagonalTiles = () =>
  make('creamTiles', 512, (ctx, s) => {
    ctx.fillStyle = '#e3ddd2'
    ctx.fillRect(0, 0, s, s)
    noise(ctx, s, 0.05, 9)
    ctx.strokeStyle = 'rgba(170,160,145,0.8)'
    ctx.lineWidth = 2
    for (let i = -s; i <= 2 * s; i += s / 2) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + s, s); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(i, s); ctx.lineTo(i + s, 0); ctx.stroke()
    }
  })

/** Exterior stone-look cladding: cream blocks in a running bond. */
export const stoneCladding = () =>
  make('stone', 512, (ctx, s) => {
    ctx.fillStyle = '#e7e1d3'
    ctx.fillRect(0, 0, s, s)
    const rows = 8
    const h = s / rows
    const r = rng(21)
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * (s / 4)
      for (let x = -s / 4; x < s; x += s / 2) {
        const tone = 222 + r() * 16
        ctx.fillStyle = `rgb(${tone},${tone - 5},${tone - 18})`
        ctx.fillRect(x + off + 2, y * h + 2, s / 2 - 4, h - 4)
      }
    }
    noise(ctx, s, 0.08, 4)
    // horizontal strata scratches
    ctx.strokeStyle = 'rgba(180,170,150,0.25)'
    for (let i = 0; i < 160; i++) {
      const y = r() * s
      ctx.beginPath(); ctx.moveTo(r() * s, y); ctx.lineTo(r() * s, y + (r() - 0.5) * 3); ctx.stroke()
    }
  })

/** Dark slate porcelain with light veins (WC). */
export const slate = () =>
  make('slate', 512, (ctx, s) => {
    ctx.fillStyle = '#5f6165'
    ctx.fillRect(0, 0, s, s)
    noise(ctx, s, 0.1, 13)
    const r = rng(17)
    ctx.strokeStyle = 'rgba(200,200,205,0.35)'
    for (let i = 0; i < 14; i++) {
      ctx.lineWidth = 0.6 + r() * 1.6
      ctx.beginPath()
      let x = r() * s, y = r() * s
      ctx.moveTo(x, y)
      for (let k = 0; k < 8; k++) { x += (r() - 0.3) * 60; y += (r() - 0.5) * 40; ctx.lineTo(x, y) }
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(40,40,44,0.8)'
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, s - 2, s / 2 - 2)
    ctx.strokeRect(1, s / 2 + 1, s - 2, s / 2 - 2)
  })

/** Light grey bathroom wall tiles, large format, horizontal. */
export const bathTiles = () =>
  make('bathTiles', 256, (ctx, s) => {
    ctx.fillStyle = '#c4c6c9'
    ctx.fillRect(0, 0, s, s)
    noise(ctx, s, 0.05, 23)
    ctx.strokeStyle = 'rgba(140,142,146,0.9)'
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, s - 2, s / 2 - 2)
    ctx.strokeRect(1, s / 2 + 1, s - 2, s / 2 - 2)
  })

/** White kitchen splash-back: long horizontal tiles. */
export const kitchenTiles = () =>
  make('kitchenTiles', 256, (ctx, s) => {
    ctx.fillStyle = '#f1f0ec'
    ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = 'rgba(190,188,182,0.9)'
    ctx.lineWidth = 2
    for (let y = 0; y < s; y += s / 4) { ctx.beginPath(); ctx.moveTo(0, y + 1); ctx.lineTo(s, y + 1); ctx.stroke() }
  })

/** 3D wave wall panel (ground-floor bedroom). */
export const waveWall = () =>
  make('wave', 512, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x += 2) {
        const v = Math.sin((x / s) * Math.PI * 4 + Math.sin((y / s) * Math.PI * 2) * 1.2 + (y / s) * Math.PI * 16)
        const g = Math.round(236 + v * 14)
        ctx.fillStyle = `rgb(${g},${g},${g - 2})`
        ctx.fillRect(x, y, 2, 1)
      }
    }
  })

/** Light marbled stucco seen on salon/bedroom walls upstairs. */
export const stucco = () =>
  make('stucco', 512, (ctx, s) => {
    ctx.fillStyle = '#ece7dc'
    ctx.fillRect(0, 0, s, s)
    const r = rng(31)
    for (let i = 0; i < 900; i++) {
      const g = 210 + r() * 40
      ctx.fillStyle = `rgba(${g},${g - 4},${g - 14},0.25)`
      ctx.beginPath()
      ctx.ellipse(r() * s, r() * s, 4 + r() * 22, 2 + r() * 8, r() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
  })

/** Small mosaic tiles (front of the ground-floor kitchen counter). */
export const mosaic = () =>
  make('mosaic', 256, (ctx, s) => {
    ctx.fillStyle = '#8e8a84'
    ctx.fillRect(0, 0, s, s)
    const r = rng(41)
    const n = 16
    const c = s / n
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const g = 160 + r() * 80
      ctx.fillStyle = `rgb(${g},${g - 6},${g - 18})`
      ctx.fillRect(x * c + 1, y * c + 1, c - 2, c - 2)
    }
  })

function woodGrain(base: string, line: string, seed: number, knots = false): Draw {
  return (ctx, s) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, s, s)
    const r = rng(seed)
    for (let i = 0; i < 180; i++) {
      ctx.strokeStyle = line
      ctx.globalAlpha = 0.08 + r() * 0.25
      ctx.lineWidth = 0.5 + r() * 2.5
      const x = r() * s
      ctx.beginPath()
      ctx.moveTo(x, 0)
      for (let y = 0; y <= s; y += 32) ctx.lineTo(x + Math.sin(y / 60 + i) * (2 + r() * 4), y)
      ctx.stroke()
    }
    if (knots) {
      for (let k = 0; k < 4; k++) {
        ctx.globalAlpha = 0.5
        ctx.strokeStyle = line
        const kx = r() * s, ky = r() * s
        for (let j = 1; j < 6; j++) { ctx.beginPath(); ctx.ellipse(kx, ky, j * 2.2, j * 5, 0, 0, Math.PI * 2); ctx.stroke() }
      }
    }
    ctx.globalAlpha = 1
  }
}

/** Walnut laminate — apartment security doors. */
export const walnut = () => make('walnut', 256, woodGrain('#6d4f36', '#2c1d12', 51))
/** Knotty pine — interior panel doors and frames. */
export const pine = () => make('pine', 256, woodGrain('#a8723f', '#5a3416', 61, true))
/** Mahogany — bedroom furniture / dark kitchen cabinets. */
export const mahogany = () => make('mahogany', 256, woodGrain('#5a2f20', '#2a130b', 71))
/** Light oak — ground-floor open kitchen shelving, shoe cabinet sides. */
export const oak = () => make('oak', 256, woodGrain('#c9a77a', '#8a6a42', 81))
/** Grey fabric (sofas). */
export const fabric = (color: string) =>
  make('fabric' + color, 128, (ctx, s) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, s, s)
    noise(ctx, s, 0.08, 91)
  })

/** World-space size (metres) that one texture repeat covers. */
export const worldSize: Record<string, number> = {
  granite: 0.8,
  courtyard: 0.8,
  greyTiles: 0.6,
  creamTiles: 0.9,
  stone: 1.6,
  slate: 0.6,
  bathTiles: 0.6,
  kitchenTiles: 0.6,
  wave: 0.8,
  stucco: 1.5,
  mosaic: 0.4,
  wood: 0.8,
}
