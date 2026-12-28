/**
 * Furniture & fixtures modelled after the walkthrough video.
 * Every piece is built in local space: centred on x, standing on y = 0, with its
 * FRONT facing +z. Place it with <Place> (position + quarter-turn rotation).
 */
import type { ReactNode } from 'react'
import { MeshStandardMaterial } from 'three'
import { Box, type MatRef } from './primitives'

type V3 = [number, number, number]

/** q = quarter turns: 0 → front faces +z, 1 → +x, 2 → -z, 3 → -x */
export function Place({ p, q = 0, children }: { p: V3; q?: number; children: ReactNode }) {
  return <group position={p} rotation={[0, (q * Math.PI) / 2, 0]}>{children}</group>
}

// ── seating ───────────────────────────────────────────────────
export function Sofa({ w = 2.2, d = 0.92, m = 'fabricGrey' as MatRef, arms = 'both' as 'both' | 'left' | 'right' | 'none' }) {
  const arm = 0.2
  const l = arms === 'both' || arms === 'left'
  const r = arms === 'both' || arms === 'right'
  return (
    <group>
      <Box s={[w, 0.42, d]} c={[0, 0.21, 0]} m={m} />
      <Box s={[w, 0.45, 0.22]} c={[0, 0.62, -d / 2 + 0.11]} m={m} />
      {l && <Box s={[arm, 0.62, d]} c={[-w / 2 + arm / 2, 0.31, 0]} m={m} />}
      {r && <Box s={[arm, 0.62, d]} c={[w / 2 - arm / 2, 0.31, 0]} m={m} />}
      {/* seat cushions */}
      {[-1, 0, 1].map((i) => (
        <Box key={i} s={[(w - 0.45) / 3 - 0.03, 0.12, d - 0.3]} c={[(i * (w - 0.45)) / 3, 0.48, 0.07]} m={m} />
      ))}
      <Box s={[0.42, 0.36, 0.12]} c={[-w / 2 + 0.5, 0.68, -d / 2 + 0.3]} m="pillow" />
      <Box s={[0.42, 0.36, 0.12]} c={[w / 2 - 0.5, 0.68, -d / 2 + 0.3]} m="pillow" />
    </group>
  )
}

/** L-shaped corner sofa: main run along x, chaise returning toward +z on the right. */
export function SofaL({ w = 2.6, chaise = 1.7, m = 'fabricGrey' as MatRef }) {
  return (
    <group>
      <Sofa w={w} m={m} arms="left" />
      <group position={[w / 2 - 0.46, 0, chaise / 2 - 0.0]}>
        <Box s={[0.92, 0.42, chaise - 0.92]} c={[0, 0.21, 0.46]} m={m} />
        <Box s={[0.2, 0.62, chaise - 0.92]} c={[0.36, 0.31, 0.46]} m={m} />
        <Box s={[0.6, 0.12, chaise - 1.0]} c={[-0.07, 0.48, 0.46]} m={m} />
      </group>
    </group>
  )
}

export function Armchair({ m = 'fabricBeige' as MatRef }) {
  return <Sofa w={0.95} d={0.88} m={m} />
}

export function CoffeeTable({ w = 1.1, d = 0.6, h = 0.42, top = 'whiteMatte' as MatRef, legs = 'mahogany' as MatRef }) {
  return (
    <group>
      <Box s={[w, 0.05, d]} c={[0, h - 0.025, 0]} m={top} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <Box key={i} s={[0.06, h - 0.05, 0.06]} c={[sx * (w / 2 - 0.06), (h - 0.05) / 2, sz * (d / 2 - 0.06)]} m={legs} />
      ))}
      {/* tablecloth drape like in the video */}
      {top === 'whiteMatte' && <Box s={[w + 0.06, 0.18, d + 0.06]} c={[0, h - 0.1, 0]} m="whiteMatte" />}
    </group>
  )
}

// ── TV / storage ─────────────────────────────────────────────
export function TV({ w = 1.1 }) {
  const h = w * 0.58
  return (
    <group>
      <Box s={[w, h, 0.05]} c={[0, 0.12 + h / 2, 0]} m="screen" />
      <Box s={[0.3, 0.02, 0.2]} c={[0, 0.01, 0]} m="blackMetal" />
      <Box s={[0.05, 0.12, 0.04]} c={[0, 0.06, -0.01]} m="blackMetal" />
    </group>
  )
}

/** Built-in white shelving with books (salon, first floor). */
export function Bookshelf({ w = 0.8, h = 2.4, d = 0.35, rows = 6 }) {
  const books = ['#7a2e3a', '#2f4f7f', '#c9a14a', '#5b6b3a', '#8f5a2c', '#3a3a3a', '#a33b3b']
  const out: ReactNode[] = []
  for (let r = 0; r < rows; r++) {
    const y = 0.1 + (r * (h - 0.1)) / rows
    out.push(<Box key={'s' + r} s={[w, 0.04, d]} c={[0, y, 0]} m="paint" />)
    if (r > 0 && r % 2 === 1) {
      let x = -w / 2 + 0.06
      let i = r
      while (x < w / 2 - 0.25) {
        const bw = 0.03 + ((i * 7) % 5) * 0.008
        const bh = 0.2 + ((i * 3) % 4) * 0.025
        out.push(<Box key={`b${r}-${i}`} s={[bw, bh, d * 0.7]} at={[x, y + 0.02, -d / 2 + 0.03]} m={matFor(books[i % books.length])} shadow={false} />)
        x += bw + 0.004
        i++
      }
    }
  }
  return (
    <group>
      <Box s={[0.04, h, d]} c={[-w / 2, h / 2, 0]} m="paint" />
      <Box s={[0.04, h, d]} c={[w / 2, h / 2, 0]} m="paint" />
      <Box s={[w, h, 0.02]} c={[0, h / 2, -d / 2]} m="paint" />
      {out}
    </group>
  )
}

const colorMats = new Map<string, MatRef>()
function matFor(color: string): MatRef {
  let m = colorMats.get(color)
  if (!m) {
    const mm = new MeshStandardMaterial({ color, roughness: 0.8 })
    mm.userData.tex = 1
    m = mm
    colorMats.set(color, m)
  }
  return m
}
export const colorMat = matFor

export function SlidingWardrobe({ w = 2.4, h = 2.5, d = 0.62, doors = 3 }) {
  return (
    <group>
      <Box s={[w, h, d]} c={[0, h / 2, 0]} m="whiteGloss" />
      {Array.from({ length: doors - 1 }, (_, i) => (
        <Box key={i} s={[0.02, h - 0.06, 0.01]} c={[-w / 2 + ((i + 1) * w) / doors, h / 2, d / 2 + 0.005]} m="steel" shadow={false} />
      ))}
      <Box s={[w, 0.03, 0.02]} c={[0, h - 0.015, d / 2]} m="oak" shadow={false} />
      <Box s={[w, 0.03, 0.02]} c={[0, 0.015, d / 2]} m="oak" shadow={false} />
    </group>
  )
}

export function DisplayCabinet({ w = 1.1, h = 2.0, d = 0.45 }) {
  return (
    <group>
      <Box s={[w, 0.8, d]} c={[0, 0.4, 0]} m="mahogany" />
      <Box s={[w, h - 0.8, d * 0.8]} c={[0, 0.8 + (h - 0.8) / 2, -d * 0.1]} m="mahogany" />
      <Box s={[w - 0.12, h - 0.95, 0.01]} c={[0, 0.85 + (h - 0.95) / 2, d * 0.3 + 0.006]} m="glass" shadow={false} />
    </group>
  )
}

export function ShoeCabinet({ w = 0.8, h = 1.15, d = 0.32 }) {
  return (
    <group>
      <Box s={[w, h, d]} c={[0, h / 2, 0]} m={['oak', 'oak', 'oak', 'oak', 'whiteGloss', 'oak']} />
      {[1, 2].map((i) => <Box key={i} s={[w - 0.04, 0.01, 0.01]} c={[0, (i * h) / 3, d / 2 + 0.005]} m="paint" shadow={false} />)}
    </group>
  )
}

/** Mahogany shoe cabinet with mirror door (first-floor landing). */
export function MirrorCabinet() {
  return (
    <group>
      <Box s={[0.35, 1.2, 0.4]} c={[-0.45, 0.6, 0]} m="mahogany" />
      <Box s={[0.25, 0.8, 0.01]} c={[-0.45, 0.55, 0.205]} m="mirror" shadow={false} />
      <Box s={[0.75, 0.95, 0.4]} c={[0.12, 0.475, 0]} m="mahogany" />
      <Box s={[0.75, 0.02, 0.4]} c={[0.12, 0.96, 0]} m="glass" />
    </group>
  )
}

// ── dining ───────────────────────────────────────────────────
export function Chair({ m = 'mahogany' as MatRef, seat = 'fabricBeige' as MatRef }) {
  return (
    <group>
      <Box s={[0.45, 0.06, 0.45]} c={[0, 0.46, 0]} m={seat} />
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <Box key={i} s={[0.04, 0.44, 0.04]} c={[sx * 0.19, 0.22, sz * 0.19]} m={m} />
      ))}
      <Box s={[0.45, 0.6, 0.05]} c={[0, 0.8, -0.2]} m={m} />
    </group>
  )
}

export function DiningTable({ w = 1.6, d = 0.9, chairs = 6, cloth = true }) {
  const per = Math.floor(chairs / 2)
  return (
    <group>
      <Box s={[w, 0.05, d]} c={[0, 0.75, 0]} m="mahogany" />
      {cloth && <Box s={[w + 0.08, 0.12, d + 0.08]} c={[0, 0.7, 0]} m="whiteMatte" />}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <Box key={i} s={[0.07, 0.72, 0.07]} c={[sx * (w / 2 - 0.1), 0.36, sz * (d / 2 - 0.1)]} m="mahogany" />
      ))}
      {Array.from({ length: per }, (_, i) => {
        const x = -w / 2 + ((i + 0.5) * w) / per
        return (
          <group key={i}>
            <group position={[x, 0, d / 2 + 0.2]} rotation={[0, Math.PI, 0]}><Chair /></group>
            <group position={[x, 0, -d / 2 - 0.2]}><Chair /></group>
          </group>
        )
      })}
    </group>
  )
}

// ── kitchen ──────────────────────────────────────────────────
/** Base run of cabinets with worktop. `open` = open oak shelving like the ground-floor kitchen. */
export function KitchenRun({ w = 2.4, open = false, carcass = 'mahogany' as MatRef, top = 'blackCounter' as MatRef, oven = true, hob = true, sink = false, uppers = false }) {
  const d = 0.6
  return (
    <group>
      {open ? (
        <group>
          <Box s={[w, 0.86, 0.03]} c={[0, 0.43, -d / 2 + 0.015]} m="oak" />
          {[0.05, 0.45].map((y) => <Box key={y} s={[w, 0.03, d - 0.05]} c={[0, y, 0]} m="oak" />)}
          {Array.from({ length: Math.round(w / 0.6) + 1 }, (_, i) => (
            <Box key={i} s={[0.03, 0.86, d - 0.05]} c={[-w / 2 + (i * w) / Math.round(w / 0.6), 0.43, 0]} m="oak" />
          ))}
          {/* pots & jars on the shelves */}
          {Array.from({ length: Math.round(w / 0.25) }, (_, i) => (
            <Box key={'j' + i} s={[0.14, 0.16 + (i % 3) * 0.04, 0.14]} c={[-w / 2 + 0.15 + i * 0.25, 0.55, 0]} m={colorMat(['#d9c27a', '#b5462f', '#e6e3db', '#5d7f9a'][i % 4])} shadow={false} />
          ))}
        </group>
      ) : (
        <group>
          <Box s={[w, 0.8, d - 0.02]} c={[0, 0.48, -0.01]} m={carcass} />
          <Box s={[w, 0.08, d - 0.08]} c={[0, 0.04, -0.04]} m="blackMetal" />
          {Array.from({ length: Math.round(w / 0.6) - 1 }, (_, i) => (
            <Box key={i} s={[0.008, 0.76, 0.01]} c={[-w / 2 + ((i + 1) * w) / Math.round(w / 0.6), 0.48, d / 2 - 0.015]} m="blackMetal" shadow={false} />
          ))}
        </group>
      )}
      <Box s={[w + 0.02, 0.04, d + 0.02]} c={[0, 0.9, 0]} m={top} />
      {oven && <Box s={[0.58, 0.58, 0.02]} c={[open ? -w / 2 + 0.6 : 0, 0.45, d / 2]} m={['blackMetal', 'blackMetal', 'blackMetal', 'blackMetal', 'screen', 'blackMetal']} />}
      {hob && <Box s={[0.58, 0.01, 0.5]} c={[open ? -w / 2 + 0.6 : 0, 0.925, 0]} m="screen" />}
      {sink && <Box s={[0.7, 0.012, 0.44]} c={[w / 2 - 0.55, 0.925, 0]} m="steel" />}
      {uppers && <Box s={[w, 0.7, 0.35]} c={[0, 1.95, -d / 2 + 0.175]} m={carcass} />}
    </group>
  )
}

export function Fridge() {
  return (
    <group>
      <Box s={[0.6, 1.86, 0.65]} c={[0, 0.93, 0]} m="steel" />
      <Box s={[0.6, 0.01, 0.01]} c={[0, 1.15, 0.326]} m="darkSteel" shadow={false} />
      <Box s={[0.02, 0.5, 0.04]} c={[0.25, 1.45, 0.34]} m="darkSteel" shadow={false} />
    </group>
  )
}

/** Wall-hung gas water heater (seen above the first-floor kitchen). */
export function Boiler() {
  return <Box s={[0.42, 0.7, 0.3]} c={[0, 0.35, 0]} m="whiteGloss" />
}

// ── bedrooms ─────────────────────────────────────────────────
export function Bed({ w = 1.6, l = 2.05, frame = 'mahogany' as MatRef, head = 1.15, cover = 'fabricBeige' as MatRef }) {
  return (
    <group>
      <Box s={[w, 0.3, l]} c={[0, 0.15, 0]} m={frame} />
      <Box s={[w - 0.06, 0.22, l - 0.08]} c={[0, 0.41, 0.02]} m="mattress" />
      <Box s={[w - 0.04, 0.05, l * 0.7]} c={[0, 0.54, l * 0.15]} m={cover} />
      <Box s={[w + 0.06, head, 0.08]} c={[0, head / 2, -l / 2 - 0.04]} m={frame} />
      <Box s={[w + 0.06, 0.5, 0.06]} c={[0, 0.25, l / 2 + 0.03]} m={frame} />
      <Box s={[Math.min(0.55, w / 2 - 0.05), 0.12, 0.35]} c={[-w / 4, 0.58, -l / 2 + 0.25]} m="pillow" />
      {w > 1.2 && <Box s={[0.55, 0.12, 0.35]} c={[w / 4, 0.58, -l / 2 + 0.25]} m="pillow" />}
    </group>
  )
}

export function Nightstand() {
  return (
    <group>
      <Box s={[0.48, 0.55, 0.4]} c={[0, 0.275, 0]} m="mahogany" />
      <Box s={[0.5, 0.03, 0.42]} c={[0, 0.565, 0]} m="mahogany" />
    </group>
  )
}

export function Desk({ w = 1.1, d = 0.55 }) {
  return (
    <group>
      <Box s={[w, 0.04, d]} c={[0, 0.74, 0]} m="mahogany" />
      <Box s={[0.04, 0.72, d]} c={[-w / 2 + 0.02, 0.36, 0]} m="mahogany" />
      <Box s={[0.4, 0.72, d]} c={[w / 2 - 0.2, 0.36, 0]} m="mahogany" />
    </group>
  )
}

export function Rug({ w = 1.6, d = 1.1, m = 'rug' as MatRef }) {
  return <Box s={[w, 0.012, d]} c={[0, 0.006, 0]} m={m} shadow={false} />
}

// ── bathroom ─────────────────────────────────────────────────
export function Toilet() {
  return (
    <group>
      <Box s={[0.36, 0.4, 0.5]} c={[0, 0.2, 0.05]} m="porcelain" />
      <Box s={[0.4, 0.04, 0.48]} c={[0, 0.42, 0.06]} m="porcelain" />
      <Box s={[0.42, 0.38, 0.18]} c={[0, 0.6, -0.22]} m="porcelain" />
    </group>
  )
}

export function Shower({ w = 0.9, d = 0.9 }) {
  return (
    <group>
      <Box s={[w, 0.06, d]} c={[0, 0.03, 0]} m="blackCounter" />
      <Box s={[w, 1.95, 0.01]} c={[0, 1.0, d / 2]} m="frosted" shadow={false} />
      <Box s={[0.01, 1.95, d]} c={[w / 2, 1.0, 0]} m="glass" shadow={false} />
      <Box s={[w, 0.02, 0.02]} c={[0, 1.98, d / 2]} m="steel" shadow={false} />
    </group>
  )
}

export function Vanity({ w = 0.8 }) {
  return (
    <group>
      <Box s={[w, 0.5, 0.45]} c={[0, 0.6, 0]} m="whiteGloss" />
      <Box s={[w, 0.05, 0.47]} c={[0, 0.875, 0]} m="porcelain" />
      <Box s={[w * 0.8, 0.7, 0.02]} c={[0, 1.5, -0.22]} m="mirror" shadow={false} />
    </group>
  )
}

// ── services ─────────────────────────────────────────────────
export function Radiator({ w = 0.8 }) {
  const fins = Math.round(w / 0.08)
  return (
    <group>
      {Array.from({ length: fins }, (_, i) => (
        <Box key={i} s={[0.06, 0.55, 0.08]} c={[-w / 2 + 0.04 + i * 0.08, 0.42, 0]} m="whiteGloss" shadow={false} />
      ))}
    </group>
  )
}

/** Split-system indoor unit; place at y≈2.2 on a wall. */
export function ACUnit({ on = false }) {
  return (
    <group>
      <Box s={[0.85, 0.28, 0.2]} c={[0, 0.14, 0]} m="whiteGloss" />
      <Box s={[0.7, 0.02, 0.01]} c={[0, 0.04, 0.101]} m={on ? 'glow' : 'paint'} shadow={false} />
    </group>
  )
}

/** Outdoor condenser unit (courtyard). */
export function ACOutdoor() {
  return (
    <group>
      <Box s={[0.8, 0.55, 0.3]} c={[0, 0.275, 0]} m="whiteMatte" />
      <mesh position={[-0.1, 0.275, 0.151]}>
        <circleGeometry args={[0.2, 24]} />
        <meshStandardMaterial color="#9da1a6" />
      </mesh>
    </group>
  )
}

export function LaundryRack() {
  return (
    <group>
      <Box s={[0.04, 1.0, 0.6]} c={[-0.45, 0.5, 0]} m="pvc" />
      <Box s={[0.04, 1.0, 0.6]} c={[0.45, 0.5, 0]} m="pvc" />
      {[0, 1, 2, 3, 4].map((i) => <Box key={i} s={[0.92, 0.015, 0.015]} c={[0, 1.0, -0.25 + i * 0.12]} m="pvc" shadow={false} />)}
      <Box s={[0.35, 0.6, 0.02]} c={[-0.15, 0.68, -0.13]} m="fabricRed" />
      <Box s={[0.3, 0.55, 0.02]} c={[0.22, 0.7, 0.11]} m="fabricBlue" />
    </group>
  )
}

/** Tiered corner shelf (salon). */
export function CornerShelf() {
  return (
    <group>
      {[0.3, 0.75, 1.2, 1.65].map((y) => <Box key={y} s={[0.35, 0.03, 0.35]} c={[0, y, 0]} m="mahogany" />)}
      <Box s={[0.04, 1.9, 0.04]} c={[0.15, 0.95, 0.15]} m="mahogany" />
    </group>
  )
}

// ── openings ─────────────────────────────────────────────────
export type DoorKind = 'walnut' | 'pine' | 'grille' | 'glass'

/**
 * Door inside a wall opening. Local frame: opening runs along +x from 0 to `w`,
 * wall thickness centred on z = 0. `swing` = +1 opens toward +z, -1 toward -z.
 */
export function Door({ w = 0.9, h = 2.1, t = 0.15, kind = 'pine' as DoorKind, open = 1.1, swing = 1, hingeEnd = false }) {
  const frameMat: MatRef = kind === 'grille' ? 'blackMetal' : kind === 'walnut' ? 'blackMetal' : 'pine'
  const leafMat: MatRef = kind === 'walnut' ? 'walnut' : kind === 'pine' ? 'pine' : 'blackMetal'
  const hingeX = hingeEnd ? w - 0.04 : 0.04
  const dir = hingeEnd ? -1 : 1
  const lw = w - 0.08
  return (
    <group>
      {/* frame / architrave */}
      <Box s={[0.05, h, t + 0.04]} c={[0.025, h / 2, 0]} m={frameMat} />
      <Box s={[0.05, h, t + 0.04]} c={[w - 0.025, h / 2, 0]} m={frameMat} />
      <Box s={[w, 0.05, t + 0.04]} c={[w / 2, h - 0.025, 0]} m={frameMat} />
      {/* leaf, pivoting at the hinge */}
      <group position={[hingeX, 0, swing * (t / 2)]} rotation={[0, -dir * swing * open, 0]}>
        <group position={[(dir * lw) / 2, 0, 0]}>
          {kind === 'grille' ? (
            <GrilleLeaf w={lw} h={h - 0.06} />
          ) : (
            <>
              <Box s={[lw, h - 0.06, 0.045]} c={[0, (h - 0.06) / 2, 0]} m={leafMat} />
              {kind === 'pine' && [0.35, 0.95, 1.55].map((y) => (
                <Box key={y} s={[lw * 0.7, 0.45, 0.012]} c={[0, y + 0.1, 0.028]} m="pine" shadow={false} />
              ))}
              {kind === 'walnut' && <Box s={[0.03, 1.1, 0.05]} c={[dir * (lw / 2 - 0.12), 1.05, 0.05]} m="blackMetal" shadow={false} />}
              <Box s={[0.12, 0.02, 0.06]} c={[dir * (lw / 2 - 0.1), 1.0, 0.04]} m="steel" shadow={false} />
            </>
          )}
        </group>
      </group>
    </group>
  )
}

/** Black metal door with a grid of frosted panes — the building entrance. */
function GrilleLeaf({ w, h }: { w: number; h: number }) {
  const bars: ReactNode[] = []
  const cols = 3
  const rows = 9
  for (let i = 0; i <= cols; i++) bars.push(<Box key={'v' + i} s={[0.035, h, 0.05]} c={[-w / 2 + (i * w) / cols, h / 2, 0]} m="blackMetal" />)
  for (let j = 0; j <= rows; j++) bars.push(<Box key={'h' + j} s={[w, 0.035, 0.05]} c={[0, (j * h) / rows, 0]} m="blackMetal" />)
  return (
    <group>
      <Box s={[w, h, 0.01]} c={[0, h / 2, 0]} m="frosted" shadow={false} />
      {bars}
    </group>
  )
}

/**
 * White PVC window with two sliding panes and an external roller-shutter box.
 * Local frame like <Door>; `out` = +1 when the exterior is toward +z.
 */
export function Window({ w = 1.2, bottom = 1.0, top = 2.2, t = 0.25, out = 1, shutter = 0.15 }) {
  const h = top - bottom
  return (
    <group>
      <Box s={[w, 0.06, t + 0.04]} c={[w / 2, bottom + 0.03, 0]} m="pvc" />
      <Box s={[w, 0.06, t]} c={[w / 2, top - 0.03, 0]} m="pvc" />
      <Box s={[0.06, h, t]} c={[0.03, bottom + h / 2, 0]} m="pvc" />
      <Box s={[0.06, h, t]} c={[w - 0.03, bottom + h / 2, 0]} m="pvc" />
      <Box s={[0.05, h - 0.1, 0.06]} c={[w / 2, bottom + h / 2, 0]} m="pvc" />
      <Box s={[w - 0.12, h - 0.12, 0.01]} c={[w / 2, bottom + h / 2, 0]} m="glass" shadow={false} />
      {/* shutter box + partly lowered slats on the outside */}
      <Box s={[w + 0.06, 0.2, 0.14]} c={[w / 2, top + 0.1, out * (t / 2 + 0.07)]} m="pvc" />
      {shutter > 0 && <Box s={[w - 0.04, h * shutter, 0.02]} c={[w / 2, top - (h * shutter) / 2, out * (t / 2 + 0.03)]} m="shutter" />}
    </group>
  )
}

/** Ribbed metal roll-up garage shutter filling an opening. */
export function RollUpShutter({ w = 2.6, h = 2.4 }) {
  return (
    <group>
      <Box s={[w, h, 0.05]} c={[w / 2, h / 2, 0]} m="shutter" />
      {Array.from({ length: Math.floor(h / 0.08) }, (_, i) => (
        <Box key={i} s={[w, 0.01, 0.01]} c={[w / 2, 0.04 + i * 0.08, 0.03]} m="darkSteel" shadow={false} />
      ))}
      <Box s={[w + 0.1, 0.25, 0.3]} c={[w / 2, h + 0.125, 0]} m="blackMetal" />
    </group>
  )
}

// ── ground-floor entry pieces (seen right inside the flat door) ─────────
/** White chest freezer with a lid seam. */
export function ChestFreezer({ w = 0.55, h = 0.85, d = 0.55 }) {
  return (
    <group>
      <Box s={[w, h, d]} c={[0, h / 2, 0]} m="whiteGloss" />
      <Box s={[w + 0.01, 0.01, d + 0.01]} c={[0, h - 0.08, 0]} m="steel" shadow={false} />
      <Box s={[0.18, 0.03, 0.02]} c={[0, h - 0.12, d / 2 + 0.01]} m="darkSteel" shadow={false} />
    </group>
  )
}

/** Small open oak cart / shoe & storage shelf with baskets. */
export function StorageCart({ w = 0.45, h = 0.85, d = 0.4 }) {
  return (
    <group>
      {[-1, 1].map((sx) => <Box key={sx} s={[0.03, h, d]} c={[(sx * (w - 0.03)) / 2, h / 2, 0]} m="oak" />)}
      {[0.05, 0.32, 0.58, h - 0.02].map((y) => <Box key={y} s={[w, 0.025, d]} c={[0, y, 0]} m="oak" />)}
      {[0.12, 0.39, 0.65].map((y, i) => (
        <Box key={'b' + y} s={[w - 0.08, 0.14, d - 0.08]} c={[0, y + 0.05, 0]} m={colorMat(['#8a3b2e', '#c99a3e', '#6b4b2c'][i])} shadow={false} />
      ))}
    </group>
  )
}

/** Little wall shelf with the Wi-Fi router/modem on it. */
export function ModemShelf() {
  return (
    <group>
      <Box s={[0.5, 0.025, 0.2]} c={[0, 0, 0]} m="oak" />
      <Box s={[0.22, 0.04, 0.15]} c={[-0.08, 0.035, 0]} m="screen" />
      <Box s={[0.01, 0.14, 0.01]} c={[-0.17, 0.12, -0.04]} m="screen" shadow={false} />
      <Box s={[0.01, 0.14, 0.01]} c={[0.01, 0.12, -0.04]} m="screen" shadow={false} />
    </group>
  )
}
