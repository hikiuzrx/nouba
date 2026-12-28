import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import { BoxGeometry, Vector3, type Group, type Material } from 'three'
import { mat, type MatName } from './materials'

type V3 = [number, number, number]

const geoCache = new Map<string, BoxGeometry>()

/**
 * Box geometry whose UVs are expressed in world units / `tex`, so a tiled texture
 * keeps its real-world size whatever the box dimensions.
 * BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 vertices each).
 */
function boxGeo(w: number, h: number, d: number, tex: number) {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${tex}`
  const hit = geoCache.get(key)
  if (hit) return hit
  const g = new BoxGeometry(w, h, d)
  const uv = g.attributes.uv
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) {
    const [su, sv] = dims[f]
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i
      uv.setXY(k, (uv.getX(k) * su) / tex, (uv.getY(k) * sv) / tex)
    }
  }
  uv.needsUpdate = true
  geoCache.set(key, g)
  return g
}

export type MatRef = MatName | Material
const resolve = (m: MatRef) => (typeof m === 'string' ? mat(m) : m)

export interface BoxProps {
  /** size: width (x), height (y), depth (z) */
  s: V3
  /** position of the box's MIN corner (x, y, z) — easier for architecture than centres */
  at?: V3
  /** or position of the centre */
  c?: V3
  m: MatRef | MatRef[]
  rotY?: number
  shadow?: boolean
}

/** Axis-aligned box positioned by its min corner (`at`) or its centre (`c`). */
export function Box({ s, at, c, m, rotY, shadow = true }: BoxProps) {
  const mats = Array.isArray(m) ? m.map(resolve) : resolve(m)
  const tex = (Array.isArray(mats) ? mats[0] : mats).userData.tex ?? 1
  const geo = useMemo(() => boxGeo(s[0], s[1], s[2], tex), [s, tex])
  const pos: V3 = c ?? [at![0] + s[0] / 2, at![1] + s[1] / 2, at![2] + s[2] / 2]
  return (
    <mesh geometry={geo} material={mats} position={pos} rotation={rotY ? [0, rotY, 0] : undefined} castShadow={shadow} receiveShadow />
  )
}

export interface Opening {
  /** distance from the wall's start point to the opening's start (m) */
  from: number
  width: number
  /** sill height (0 for doors) */
  bottom: number
  /** head height */
  top: number
}

export interface WallProps {
  /** start and end on the floor plane; walls must be axis-aligned */
  a: [number, number]
  b: [number, number]
  y: number
  h: number
  t?: number
  /** material on the side facing +normal (left of a→b when looking down) and the other side */
  outer?: MatRef
  inner?: MatRef
  openings?: Opening[]
}

/**
 * A straight wall split into solid pieces around door/window openings.
 * `outer` is applied to the face pointing to +x (for walls running along z) or +z (along x).
 */
export function Wall({ a, b, y, h, t = 0.15, outer = 'paint', inner = 'paint', openings = [] }: WallProps) {
  const alongX = a[1] === b[1]
  const start = alongX ? Math.min(a[0], b[0]) : Math.min(a[1], b[1])
  const len = alongX ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1])
  const fixed = alongX ? a[1] : a[0]
  const mOut = resolve(outer)
  const mIn = resolve(inner)
  const edge = resolve('paint')
  // face order +x,-x,+y,-y,+z,-z
  const mats = alongX ? [edge, edge, edge, edge, mOut, mIn] : [mOut, mIn, edge, edge, edge, edge]

  const pieces: { u0: number; u1: number; y0: number; y1: number }[] = []
  const ops = [...openings].sort((p, q) => p.from - q.from)
  let cursor = 0
  for (const o of ops) {
    if (o.from > cursor) pieces.push({ u0: cursor, u1: o.from, y0: 0, y1: h })
    if (o.bottom > 0) pieces.push({ u0: o.from, u1: o.from + o.width, y0: 0, y1: o.bottom })
    if (o.top < h) pieces.push({ u0: o.from, u1: o.from + o.width, y0: o.top, y1: h })
    cursor = o.from + o.width
  }
  if (cursor < len) pieces.push({ u0: cursor, u1: len, y0: 0, y1: h })

  return (
    <group>
      {pieces.map((p, i) => {
        const L = p.u1 - p.u0
        const H = p.y1 - p.y0
        const s: V3 = alongX ? [L, H, t] : [t, H, L]
        const at: V3 = alongX ? [start + p.u0, y + p.y0, fixed - t / 2] : [fixed - t / 2, y + p.y0, start + p.u0]
        return <Box key={i} s={s} at={at} m={mats} />
      })}
    </group>
  )
}

/**
 * Hides its children when the camera is on the `normal` side of `point` — used for the
 * dollhouse cut-away so exterior walls facing the viewer disappear.
 */
export function CutAway({ normal, point, enabled, children }: { normal: V3; point: V3; enabled: boolean; children: ReactNode }) {
  const ref = useRef<Group>(null)
  const n = useMemo(() => new Vector3(...normal), [normal])
  const p = useMemo(() => new Vector3(...point), [point])
  const tmp = useMemo(() => new Vector3(), [])
  const wp = useMemo(() => new Vector3(), [])
  useFrame(({ camera }) => {
    const g = ref.current
    if (!g) return
    if (!enabled) { g.visible = true; return }
    // the plan point lives in the model's local space; compare in world space
    wp.copy(p)
    if (g.parent) wp.applyMatrix4(g.parent.matrixWorld)
    g.visible = tmp.copy(camera.position).sub(wp).dot(n) < 0
  })
  return <group ref={ref}>{children}</group>
}
