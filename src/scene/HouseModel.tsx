/**
 * Architectural model of the house filmed in IMG_6399.MOV.
 * Units: metres. x → east, z → south (street side), y → up.
 * See src/data/house.ts for the room list and the route this layout was read from.
 */
import type { ReactNode } from 'react'
import { FLOORS } from '../data/house'
import {
  ACOutdoor, ACUnit, Armchair, ChestFreezer, ModemShelf, StorageCart, Bed, Bookshelf, Boiler, colorMat, CoffeeTable, CornerShelf, Desk, DiningTable,
  DisplayCabinet, Door, Fridge, KitchenRun, LaundryRack, MirrorCabinet, Nightstand, Place, Radiator, RollUpShutter,
  Rug, ShoeCabinet, Shower, SlidingWardrobe, Sofa, Toilet, TV, Vanity, Window, type DoorKind,
} from './furniture'
import { Box, CutAway, Wall, type MatRef, type Opening } from './primitives'

const G = FLOORS[0].elevation
const F = FLOORS[1].elevation
const EXT = 0.25 // exterior wall thickness
const INT = 0.12 // interior partition thickness
const HG = F // ground-floor exterior walls run up to the first-floor level (covers slab edge)
const HGI = FLOORS[0].height
const HF = 2.9
const ROOF = F + HF

type V3 = [number, number, number]

// ── placement helpers for doors/windows sitting in a wall ────────────────
/** Door in a wall running along x (at z) or along z (at x). `from` = start of opening along the wall. */
function DoorIn({ along, line, from, w, y, kind, h = 2.1, t = INT, swing = 1, hingeEnd = false, open = 1.1 }: {
  along: 'x' | 'z'; line: number; from: number; w: number; y: number; kind: DoorKind; h?: number; t?: number; swing?: number; hingeEnd?: boolean; open?: number
}) {
  const pos: V3 = along === 'x' ? [from, y, line] : [line, y, from]
  return (
    <group position={pos} rotation={[0, along === 'x' ? 0 : -Math.PI / 2, 0]}>
      <Door w={w} h={h} t={t} kind={kind} swing={swing} hingeEnd={hingeEnd} open={open} />
    </group>
  )
}

/** Window in a wall. `out` = which side is outside: for x-walls +1 = +z; for z-walls +1 = -x. */
function WindowIn({ along, line, from, w, y, bottom, top, out, shutter = 0.15 }: {
  along: 'x' | 'z'; line: number; from: number; w: number; y: number; bottom: number; top: number; out: number; shutter?: number
}) {
  const pos: V3 = along === 'x' ? [from, y, line] : [line, y, from]
  return (
    <group position={pos} rotation={[0, along === 'x' ? 0 : -Math.PI / 2, 0]}>
      <Window w={w} bottom={bottom} top={top} t={EXT} out={out} shutter={shutter} />
    </group>
  )
}

const op = (from: number, width: number, bottom: number, top: number): Opening => ({ from, width, bottom, top })

/** Thin plaster cove ring hugging the top of a room's walls (the gypsum ceilings in the video). */
function Cove({ x0, z0, x1, z1, y }: { x0: number; z0: number; x1: number; z1: number; y: number }) {
  const b = 0.35
  const t = 0.12
  return (
    <group>
      <Box s={[x1 - x0, t, b]} at={[x0, y - t, z0]} m="ceilingCove" shadow={false} />
      <Box s={[x1 - x0, t, b]} at={[x0, y - t, z1 - b]} m="ceilingCove" shadow={false} />
      <Box s={[b, t, z1 - z0 - 2 * b]} at={[x0, y - t, z0 + b]} m="ceilingCove" shadow={false} />
      <Box s={[b, t, z1 - z0 - 2 * b]} at={[x1 - b, y - t, z0 + b]} m="ceilingCove" shadow={false} />
    </group>
  )
}

/** Wall-mounted thing: put a furniture piece at height y on a wall. */
const On = ({ p, q, children }: { p: V3; q: number; children: ReactNode }) => <Place p={p} q={q}>{children}</Place>

// ─────────────────────────────────────────────────────────────────────────
// Stair hall: granite U-stair. Vestibule z 10..11, flight 1 (east) climbs north,
// half landing at z 7..8.1, flight 2 (west) climbs back south to the first floor.
// ─────────────────────────────────────────────────────────────────────────
function Stairs() {
  const n = 9
  const rise = (F - G) / 2 / n
  const run = (10.0 - 8.1) / n
  const steps: ReactNode[] = []
  for (let i = 0; i < n; i++) {
    const top = (i + 1) * rise
    steps.push(<Box key={'a' + i} s={[1.3, top, run]} at={[10.55, G, 10.0 - (i + 1) * run]} m="granite" />)
    const top2 = F / 2 + (i + 1) * rise
    steps.push(<Box key={'b' + i} s={[1.3, top2 - G, run]} at={[9.15, G, 8.1 + i * run]} m="granite" />)
  }
  return (
    <group>
      {steps}
      {/* half landing */}
      <Box s={[2.75, F / 2, 1.05]} at={[9.12, G, 7.05]} m="granite" />
      {/* spine wall between flights */}
      <Box s={[0.1, HGI, 1.9]} at={[10.45, G, 8.1]} m="paint" />
      {/* balustrade on the first floor around the stair well */}
      <Box s={[1.45, 0.95, 0.1]} at={[10.55, F, 9.95]} m="paint" />
    </group>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Ground floor — open plan, re-read from the footage (≈13–47 s).
// Standing at the flat door (from the stair vestibule, facing west) and turning right
// you pass, in order: the rectangular post → the L-shaped mosaic kitchen bar → the
// kitchen wall (tiles, clock) → a pine door (storage) → AC + radiator → the bathroom door
// with a round window → a short wall carrying the storage cart, chest freezer and the
// Wi-Fi modem shelf → the fridge → the shoe cabinet → back to the door.
// Left of the post is the living area: TV in a white built-in under a dropped beam,
// sofas, and behind them the slotted decorative partition that forms the small hallway
// along the front windows to the bedroom. Bathroom + toilet are ONE room.
// ─────────────────────────────────────────────────────────────────────────

type Seg = { len: number; hole?: number } // hole = opening height (vertically centred in its row)
type Row = { h: number; segs: Seg[] }

/** Decorative partition with rectangular openings; runs along +x from (x0, z). Rows bottom → top. */
function SlotPartition({ x0, z, y, t = 0.28, rows }: { x0: number; z: number; y: number; t?: number; rows: Row[] }) {
  const parts: ReactNode[] = []
  let yy = y
  rows.forEach((row, ri) => {
    let xx = x0
    row.segs.forEach((s, si) => {
      const key = `${ri}-${si}`
      if (s.hole === undefined) {
        parts.push(<Box key={key} s={[s.len, row.h, t]} at={[xx, yy, z - t / 2]} m="whiteMatte" />)
      } else {
        const pad = (row.h - s.hole) / 2
        if (pad > 0.001) {
          parts.push(<Box key={key + 'b'} s={[s.len, pad, t]} at={[xx, yy, z - t / 2]} m="whiteMatte" />)
          parts.push(<Box key={key + 't'} s={[s.len, pad, t]} at={[xx, yy + pad + s.hole, z - t / 2]} m="whiteMatte" />)
        }
        if (s.hole > 0.2 && (ri + si) % 3 === 0) {
          parts.push(<Box key={key + 'o'} s={[0.12, Math.min(0.2, s.hole - 0.05), 0.12]} at={[xx + s.len / 2 - 0.06, yy + pad, z - 0.06]} m={colorMat(['#c7a46b', '#8d6e63', '#d9d0c1'][(ri + si) % 3])} shadow={false} />)
        }
      }
      xx += s.len
    })
    yy += row.h
  })
  return <group>{parts}</group>
}

const P = 0.1 // partition post width
// two rows of mixed horizontal / vertical openings, then one big open row at the bottom
const PARTITION_ROWS: Row[] = [
  { h: 0.12, segs: [{ len: 2.2 }] },
  { h: 0.78, segs: [{ len: P }, { len: 2.2 - 2 * P, hole: 0.78 }, { len: P }] },
  { h: 0.1, segs: [{ len: 2.2 }] },
  { h: 0.7, segs: [{ len: P }, { len: 0.55, hole: 0.26 }, { len: P }, { len: 0.22, hole: 0.6 }, { len: P }, { len: 0.7, hole: 0.26 }, { len: P }, { len: 0.25, hole: 0.5 }, { len: 0.08 }] },
  { h: 0.1, segs: [{ len: 2.2 }] },
  { h: 0.7, segs: [{ len: P }, { len: 0.25, hole: 0.55 }, { len: P }, { len: 0.75, hole: 0.26 }, { len: P }, { len: 0.22, hole: 0.6 }, { len: P }, { len: 0.5, hole: 0.26 }, { len: 0.08 }] },
  { h: 0.1, segs: [{ len: 2.2 }] },
]

function GroundFloor({ cut }: { cut: boolean }) {
  const y = G
  return (
    <group>
      {/* ── exterior walls (stone cladding outside) ── */}
      <CutAway normal={[0, 0, 1]} point={[6, 1.5, 11]} enabled={cut}>
        <Wall a={[0, 11]} b={[4, 11]} y={y} h={HG} t={EXT} outer="stone" inner="paint" openings={[op(1.2, 1.2, 1.0, 2.2)]} />
        <Wall a={[4, 11]} b={[12, 11]} y={y} h={HG} t={EXT} outer="stone" inner="paint"
          openings={[op(0.4, 1.0, 1.0, 2.2), op(1.8, 1.0, 1.0, 2.2), op(3.4, 1.0, 1.2, 2.2), op(6.6, 1.1, 0, 2.45)]} />
        <WindowIn along="x" line={11} from={1.2} w={1.2} y={y} bottom={1.0} top={2.2} out={1} shutter={0.3} />
        <WindowIn along="x" line={11} from={4.4} w={1.0} y={y} bottom={1.0} top={2.2} out={1} shutter={0.25} />
        <WindowIn along="x" line={11} from={5.8} w={1.0} y={y} bottom={1.0} top={2.2} out={1} shutter={0.25} />
        <WindowIn along="x" line={11} from={7.4} w={1.0} y={y} bottom={1.2} top={2.2} out={1} shutter={0.3} />
        <DoorIn along="x" line={11} from={10.6} w={1.1} y={y} h={2.45} t={EXT} kind="grille" swing={-1} open={1.3} />
        <Box s={[1.1, 0.3, 0.05]} at={[10.6, 2.45, 10.98]} m="frosted" shadow={false} />
        <Box s={[1.6, 0.03, 0.75]} at={[10.35, 2.95, 11.12]} m="glass" />
        <Box s={[0.04, 0.3, 0.7]} at={[10.4, 2.68, 11.12]} m="blackMetal" />
        <Box s={[0.04, 0.3, 0.7]} at={[11.85, 2.68, 11.12]} m="blackMetal" />
        <Box s={[0.28, 0.42, 0.1]} at={[11.85, 1.4, 11.13]} m="whiteMatte" />
      </CutAway>
      <CutAway normal={[0, 0, -1]} point={[6, 1.5, 0]} enabled={cut}>
        <Wall a={[0, 0]} b={[12, 0]} y={y} h={HG} t={EXT} outer="paint" inner="stone"
          openings={[op(1.5, 1.4, 1.0, 2.2), op(6.0, 1.4, 1.1, 2.2), op(10.0, 1.0, 1.2, 2.2)]} />
        <WindowIn along="x" line={0} from={1.5} w={1.4} y={y} bottom={1.0} top={2.2} out={-1} />
        <WindowIn along="x" line={0} from={6.0} w={1.4} y={y} bottom={1.1} top={2.2} out={-1} shutter={0.1} />
        <WindowIn along="x" line={0} from={10.0} w={1.0} y={y} bottom={1.2} top={2.2} out={-1} />
      </CutAway>
      <CutAway normal={[-1, 0, 0]} point={[0, 1.5, 5.5]} enabled={cut}>
        <Wall a={[0, 0]} b={[0, 6.6]} y={y} h={HG} t={EXT} outer="paint" inner="stone" openings={[op(4.2, 1.2, 1.0, 2.2)]} />
        <Wall a={[0, 6.6]} b={[0, 11]} y={y} h={HG} t={EXT} outer="wave" inner="stone" />
        <WindowIn along="z" line={0} from={4.2} w={1.2} y={y} bottom={1.0} top={2.2} out={1} />
      </CutAway>
      <CutAway normal={[1, 0, 0]} point={[12, 1.5, 5.5]} enabled={cut}>
        <Wall a={[12, 0]} b={[12, 4.4]} y={y} h={HG} t={EXT} outer="stone" inner="paint" openings={[op(1.2, 1.0, 1.2, 2.2)]} />
        <Wall a={[12, 4.4]} b={[12, 7]} y={y} h={HG} t={EXT} outer="stone" inner="bathTiles" openings={[op(1.0, 0.6, 1.6, 2.2)]} />
        <Wall a={[12, 7]} b={[12, 11]} y={y} h={HG} t={EXT} outer="stone" inner="paint" />
        <WindowIn along="z" line={12} from={1.2} w={1.0} y={y} bottom={1.2} top={2.2} out={-1} />
        <WindowIn along="z" line={12} from={5.4} w={0.6} y={y} bottom={1.6} top={2.2} out={-1} shutter={0} />
      </CutAway>

      {/* ── stair hall + flat door ── */}
      <Wall a={[9, 7]} b={[9, 11]} y={y} h={HGI} t={INT} openings={[op(3.05, 0.9, 0, 2.15)]} />
      <DoorIn along="z" line={9} from={10.05} w={0.9} y={y} h={2.15} kind="walnut" swing={1} open={1.2} />
      <Wall a={[9, 7]} b={[12, 7]} y={y} h={HGI} t={INT} outer="paint" inner="bathTiles" />
      <Stairs />

      {/* ── bathroom (bath + toilet in ONE room); its short south wall is the stub ── */}
      <Wall a={[7.9, 4.4]} b={[7.9, 7]} y={y} h={HGI} t={INT} outer="bathTiles" inner="paint" openings={[op(0.9, 0.8, 0, 2.1)]} />
      <DoorIn along="z" line={7.9} from={5.3} w={0.8} y={y} kind="pine" swing={-1} open={1.0} />
      <Wall a={[7.9, 7]} b={[9, 7]} y={y} h={HGI} t={INT} outer="paint" inner="bathTiles" />
      <Wall a={[7.9, 4.4]} b={[12, 4.4]} y={y} h={HGI} t={INT} outer="bathTiles" inner="paint" />
      <On p={[7.78, y + 2.3, 4.85]} q={3}><ACUnit /></On>
      <Place p={[7.76, y, 4.85]} q={3}><Radiator w={0.7} /></Place>
      <Place p={[11.5, y, 4.9]}><Shower /></Place>
      <Place p={[11.7, y, 6.35]} q={3}><Toilet /></Place>
      <Place p={[9.9, y, 4.65]}><Vanity w={0.8} /></Place>

      {/* ── storage room behind the pine door next to the kitchen ── */}
      <Wall a={[9, 0]} b={[9, 4.4]} y={y} h={HGI} t={INT} outer="paint" inner="kitchenTiles" openings={[op(3.4, 0.8, 0, 2.1)]} />
      <DoorIn along="z" line={9} from={3.4} w={0.8} y={y} kind="pine" swing={-1} />
      <Box s={[0.45, 2.0, 2.6]} at={[11.45, y, 0.3]} m="oak" />

      {/* ── by the door: chest freezer + storage cart against the stub, modem shelf, fridge, shoe cabinet ── */}
      <Place p={[8.17, y, 7.27]}><StorageCart /></Place>
      <Place p={[8.7, y, 7.34]}><ChestFreezer /></Place>
      <Place p={[8.45, y + 1.45, 7.17]}><ModemShelf /></Place>
      <Place p={[8.62, y, 8.15]} q={3}><Fridge /></Place>
      <Place p={[8.8, y, 9.55]} q={3}><ShoeCabinet w={0.75} h={1.15} d={0.4} /></Place>
      <Box s={[0.04, 0.2, 0.14]} at={[8.92, y + 1.4, 9.0]} m="whiteMatte" shadow={false} />

      {/* ── rectangular post + dropped beam (kitchen on one side, living on the other) ── */}
      <Box s={[0.4, HGI, 0.45]} at={[6.7, y, 5.95]} m="paint" />
      <Box s={[2.4, 0.22, 0.2]} at={[4.3, y + HGI - 0.22, 6.08]} m="paint" />
      <Box s={[0.8, 0.22, 0.2]} at={[7.1, y + HGI - 0.22, 6.08]} m="paint" />

      {/* ── kitchen: open oak runs + L-shaped mosaic bar ── */}
      <Place p={[6.6, y, 0.42]}><KitchenRun w={3.8} open sink /></Place>
      <Box s={[1.3, 1.0, 0.02]} at={[4.7, y + 0.92, 0.14]} m="kitchenTiles" shadow={false} />
      <Box s={[1.5, 1.0, 0.02]} at={[7.4, y + 0.92, 0.14]} m="kitchenTiles" shadow={false} />
      <Place p={[8.58, y, 1.9]} q={3}><KitchenRun w={1.6} open hob={false} oven={false} /></Place>
      <Place p={[6.3, y, 2.9]}><KitchenRun w={2.4} carcass="mosaic" top="greyCounter" oven={false} hob={false} /></Place>
      <Place p={[4.8, y, 2.2]} q={3}><KitchenRun w={1.4} carcass="mosaic" top="greyCounter" oven={false} hob={false} /></Place>

      {/* ── dining ── */}
      <Place p={[2.2, y, 1.9]}><DiningTable w={1.6} d={0.9} chairs={6} /></Place>
      <Place p={[2.2, y, 0.22]}><Radiator w={1.0} /></Place>
      <Place p={[1.4, y, 6.24]} q={2}><SlidingWardrobe w={2.0} h={2.6} doors={2} /></Place>

      {/* ── living: TV in a white built-in under the beam, sofas, partition behind them ── */}
      <Box s={[2.0, 0.45, 0.4]} at={[4.3, y, 6.2]} m="whiteMatte" />
      <Box s={[0.12, 2.6, 0.4]} at={[4.3, y, 6.2]} m="whiteMatte" />
      <Box s={[0.12, 2.6, 0.4]} at={[6.18, y, 6.2]} m="whiteMatte" />
      <Box s={[2.0, 0.06, 0.4]} at={[4.3, y + 1.9, 6.2]} m="whiteMatte" />
      <Box s={[2.0, 1.0, 0.06]} at={[4.3, y + 0.45, 6.56]} m="whiteMatte" />
      <Place p={[5.3, y + 0.45, 6.45]}><TV w={1.1} /></Place>
      <Place p={[5.25, y, 9.18]} q={2}><Sofa w={2.0} arms="both" /></Place>
      <Place p={[4.5, y, 7.8]} q={1}><Sofa w={1.6} arms="both" /></Place>
      <Place p={[5.6, y, 7.85]}><CoffeeTable w={1.0} d={0.6} /></Place>
      <Place p={[0.22, y, 4.8]} q={1}><Radiator w={0.9} /></Place>
      <On p={[0.24, y + 2.3, 3.4]} q={1}><ACUnit /></On>
      <SlotPartition x0={4.1} z={9.7} y={y} rows={PARTITION_ROWS} />

      {/* ── small hallway along the front windows → bedroom ── */}
      <Place p={[4.9, y, 10.78]} q={2}><Radiator w={0.9} /></Place>
      <Place p={[6.3, y, 10.78]} q={2}><Radiator w={0.9} /></Place>
      <Place p={[7.25, y, 10.7]} q={2}><ShoeCabinet w={0.7} h={1.0} d={0.32} /></Place>

      {/* ── bedroom: wave wall + AC + dresser, 3-door wardrobe, double bed, display cabinet ── */}
      <Wall a={[0, 6.6]} b={[4, 6.6]} y={y} h={HGI} t={INT} outer="stucco" inner="paint" />
      <Wall a={[4, 6.6]} b={[4, 11]} y={y} h={HGI} t={INT} openings={[op(3.35, 0.85, 0, 2.1)]} />
      <DoorIn along="z" line={4} from={9.95} w={0.85} y={y} kind="pine" swing={1} />
      <Place p={[2.1, y, 7.7]}><Bed w={1.6} l={2.05} /></Place>
      <Place p={[0.95, y, 6.88]}><Nightstand /></Place>
      <Place p={[3.25, y, 6.88]}><Nightstand /></Place>
      <Place p={[0.37, y, 8.4]} q={1}><SlidingWardrobe w={2.4} h={2.55} doors={3} /></Place>
      <Place p={[0.3, y, 10.1]} q={1}><Desk w={0.9} d={0.45} /></Place>
      <On p={[0.24, y + 2.3, 10.1]} q={1}><ACUnit /></On>
      <Place p={[3.75, y, 8.3]} q={3}><DisplayCabinet w={1.0} /></Place>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// First floor
// ─────────────────────────────────────────────────────────────────────────
function FirstFloor({ cut }: { cut: boolean }) {
  const y = F
  return (
    <group>
      {/* ── exterior walls ── */}
      <CutAway normal={[0, 0, 1]} point={[6, F + 1.5, 11]} enabled={cut}>
        <Wall a={[0, 11]} b={[7, 11]} y={y} h={HF} t={EXT} outer="stone" inner="stucco" openings={[op(1.6, 2.0, 0.9, 2.3)]} />
        <Wall a={[7, 11]} b={[9, 11]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(0.6, 0.9, 1.1, 2.1)]} />
        <Wall a={[9, 11]} b={[12, 11]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(1.5, 1.1, 1.2, 2.2)]} />
        <WindowIn along="x" line={11} from={1.6} w={2.0} y={y} bottom={0.9} top={2.3} out={1} shutter={0.2} />
        <WindowIn along="x" line={11} from={7.6} w={0.9} y={y} bottom={1.1} top={2.1} out={1} />
        <WindowIn along="x" line={11} from={10.5} w={1.1} y={y} bottom={1.2} top={2.2} out={1} shutter={0} />
      </CutAway>
      <CutAway normal={[0, 0, -1]} point={[6, F + 1.5, 0]} enabled={cut}>
        <Wall a={[0, 0]} b={[4.5, 0]} y={y} h={HF} t={EXT} outer="stucco" inner="stone" openings={[op(1.0, 2.0, 0, 2.3)]} />
        <Wall a={[4.5, 0]} b={[8.2, 0]} y={y} h={HF} t={EXT} outer="paint" inner="stone" openings={[op(1.1, 1.2, 1.0, 2.2)]} />
        <Wall a={[8.2, 0]} b={[12, 0]} y={y} h={HF} t={EXT} outer="bathTiles" inner="stone" openings={[op(1.0, 0.6, 1.6, 2.2)]} />
        <WindowIn along="x" line={0} from={1.0} w={2.0} y={y} bottom={0} top={2.3} out={-1} shutter={0.1} />
        <WindowIn along="x" line={0} from={5.6} w={1.2} y={y} bottom={1.0} top={2.2} out={-1} shutter={0.4} />
        <WindowIn along="x" line={0} from={9.2} w={0.6} y={y} bottom={1.6} top={2.2} out={-1} shutter={0} />
        {/* balcony: cantilevered slab + yellow parapets */}
        <Box s={[4.5, 0.2, 1.5]} at={[0, F - 0.2, -1.5]} m="creamTiles" />
        <Wall a={[0, -1.5]} b={[0, 0]} y={y} h={1.1} t={0.15} outer="balconyYellow" inner="stone" />
        <Wall a={[4.5, -1.5]} b={[4.5, 0]} y={y} h={1.1} t={0.15} outer="stone" inner="balconyYellow" />
        <Wall a={[0, -1.5]} b={[4.5, -1.5]} y={y} h={1.1} t={0.15} outer="balconyYellow" inner="stone" />
      </CutAway>
      <CutAway normal={[-1, 0, 0]} point={[0, F + 1.5, 5.5]} enabled={cut}>
        <Wall a={[0, 0]} b={[0, 4.7]} y={y} h={HF} t={EXT} outer="stucco" inner="stone" />
        <Wall a={[0, 4.7]} b={[0, 11]} y={y} h={HF} t={EXT} outer="stucco" inner="stone" />
      </CutAway>
      <CutAway normal={[1, 0, 0]} point={[12, F + 1.5, 5.5]} enabled={cut}>
        <Wall a={[12, 0]} b={[12, 3.5]} y={y} h={HF} t={EXT} outer="stone" inner="bathTiles" />
        <Wall a={[12, 3.5]} b={[12, 7]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(0.4, 1.0, 1.0, 2.2), op(2.0, 1.0, 1.0, 2.2)]} />
        <Wall a={[12, 7]} b={[12, 11]} y={y} h={HF} t={EXT} outer="stone" inner="paint" />
        <WindowIn along="z" line={12} from={3.9} w={1.0} y={y} bottom={1.0} top={2.2} out={-1} />
        <WindowIn along="z" line={12} from={5.5} w={1.0} y={y} bottom={1.0} top={2.2} out={-1} />
      </CutAway>

      {/* ── partitions ── */}
      {/* stair-hall wall with the walnut flat door */}
      <Wall a={[9, 7]} b={[9, 8.4]} y={y} h={HF} t={INT} outer="paint" inner="slate" />
      <Wall a={[9, 8.4]} b={[9, 11]} y={y} h={HF} t={INT} openings={[op(1.65, 0.9, 0, 2.15)]} />
      <DoorIn along="z" line={9} from={10.05} w={0.9} y={y} h={2.15} kind="walnut" swing={1} open={1.2} />
      <Wall a={[7, 7]} b={[9, 7]} y={y} h={HF} t={INT} outer="slate" inner="kitchenTiles" />
      <Wall a={[9, 7]} b={[12, 7]} y={y} h={HF} t={INT} />
      {/* WC */}
      <Wall a={[7, 7]} b={[7, 8.4]} y={y} h={HF} t={INT} outer="slate" inner="stucco" />
      <Wall a={[7, 8.4]} b={[9, 8.4]} y={y} h={HF} t={INT} outer="paint" inner="slate" openings={[op(0.2, 0.7, 0, 2.05)]} />
      <DoorIn along="x" line={8.4} from={7.2} w={0.7} y={y} h={2.05} kind="pine" swing={1} />
      {/* entry ↔ salon archway */}
      <Wall a={[7, 8.4]} b={[7, 11]} y={y} h={HF} t={INT} outer="paint" inner="stucco" openings={[op(0.2, 2.0, 0, 2.4)]} />
      {/* salon ↔ kitchen opening */}
      <Wall a={[7, 4.7]} b={[7, 7]} y={y} h={HF} t={INT} outer="kitchenTiles" inner="stucco" openings={[op(0.3, 1.0, 0, 2.2)]} />
      {/* salon / bedroom-1 / hall */}
      <Wall a={[0, 4.7]} b={[4.5, 4.7]} y={y} h={HF} t={INT} outer="stucco" inner="stucco" />
      <Wall a={[4.5, 4.7]} b={[7, 4.7]} y={y} h={HF} t={INT} outer="stucco" inner="paint" openings={[op(0.8, 0.9, 0, 2.1)]} />
      <DoorIn along="x" line={4.7} from={5.3} w={0.9} y={y} kind="pine" swing={1} />
      <Wall a={[7, 4.7]} b={[10.5, 4.7]} y={y} h={HF} t={INT} outer="kitchenTiles" inner="paint" />
      {/* kitchen ↔ corridor half-wall opening */}
      <Wall a={[10.5, 4.7]} b={[10.5, 7]} y={y} h={HF} t={INT} outer="paint" inner="kitchenTiles" openings={[op(0.5, 1.2, 1.0, 2.1)]} />
      {/* bedrooms + bathroom */}
      <Wall a={[4.5, 0]} b={[4.5, 3.5]} y={y} h={HF} t={INT} outer="charcoal" inner="stucco" />
      <Wall a={[4.5, 3.5]} b={[4.5, 4.7]} y={y} h={HF} t={INT} outer="paint" inner="stucco" openings={[op(0.2, 0.85, 0, 2.1)]} />
      <DoorIn along="z" line={4.5} from={3.7} w={0.85} y={y} kind="pine" swing={-1} />
      <Wall a={[4.5, 3.5]} b={[8.2, 3.5]} y={y} h={HF} t={INT} openings={[op(0.5, 0.85, 0, 2.1)]} />
      <DoorIn along="x" line={3.5} from={5.0} w={0.85} y={y} kind="pine" swing={-1} />
      <Wall a={[8.2, 3.5]} b={[12, 3.5]} y={y} h={HF} t={INT} outer="paint" inner="bathTiles" openings={[op(0.3, 0.8, 0, 2.1)]} />
      <DoorIn along="x" line={3.5} from={8.5} w={0.8} y={y} kind="pine" swing={-1} />
      <Wall a={[8.2, 0]} b={[8.2, 3.5]} y={y} h={HF} t={INT} outer="bathTiles" inner="paint" />

      {/* gypsum ceiling coves */}
      <Cove x0={0.12} z0={4.76} x1={6.94} z1={10.88} y={y + HF} />
      <Cove x0={0.12} z0={0.12} x1={4.44} z1={4.64} y={y + HF} />
      <Cove x0={4.56} z0={0.12} x1={8.14} z1={3.44} y={y + HF} />

      {/* ── salon: shelving wall with TV niche, beige seating, black table, dining ── */}
      <Place p={[0.3, y, 5.4]} q={1}><Bookshelf w={0.8} h={2.5} /></Place>
      <Place p={[0.3, y, 7.6]} q={1}><Bookshelf w={0.8} h={2.5} /></Place>
      <Box s={[0.42, 0.5, 1.3]} at={[0.13, y, 5.85]} m="whiteMatte" />
      <Box s={[0.42, 0.05, 1.3]} at={[0.13, y + 2.2, 5.85]} m="paint" />
      <Place p={[0.36, y + 0.5, 6.5]} q={1}><TV w={1.0} /></Place>
      <Place p={[3.65, y, 6.5]} q={3}><Sofa w={2.2} m="fabricBeige" /></Place>
      <Place p={[2.0, y, 5.2]}><Armchair /></Place>
      <Place p={[2.2, y, 6.5]} q={1}><CoffeeTable w={1.1} d={0.6} top="blackCounter" legs="blackCounter" /></Place>
      <Place p={[3.0, y, 9.5]}><DiningTable w={1.8} d={0.95} chairs={6} /></Place>
      <Place p={[0.35, y, 10.6]}><CornerShelf /></Place>
      <Place p={[2.6, y, 10.82]} q={2}><Radiator w={1.2} /></Place>
      <On p={[6.9, y + 2.3, 7.7]} q={3}><ACUnit /></On>
      <Place p={[2.4, y, 6.5]}><Rug w={2.6} d={2.2} m="fabricGrey" /></Place>

      {/* ── kitchen: dark wood, black worktop, wall boiler ── */}
      <Place p={[8.75, y, 5.02]}><KitchenRun w={3.2} sink /></Place>
      <Box s={[3.2, 0.7, 0.02]} at={[7.15, y + 0.94, 4.77]} m="kitchenTiles" shadow={false} />
      <On p={[10.05, y + 1.6, 4.92]} q={0}><Boiler /></On>
      <Place p={[7.45, y, 6.6]} q={2}><Fridge /></Place>
      <Place p={[9.2, y, 6.3]}><DiningTable w={0.9} d={0.6} chairs={0} /></Place>

      {/* ── WC ── */}
      <Place p={[8.62, y, 7.7]} q={3}><Toilet /></Place>

      {/* ── landing ── */}
      <Place p={[11.6, y, 10.45]} q={3}><MirrorCabinet /></Place>

      {/* ── corridor ── */}
      <Place p={[11.8, y, 4.4]} q={3}><Radiator w={0.8} /></Place>

      {/* ── bathroom ── */}
      <Place p={[11.5, y, 0.6]}><Shower /></Place>
      <Place p={[10.4, y, 0.4]}><Toilet /></Place>
      <Place p={[8.5, y, 1.7]} q={1}><Vanity w={0.9} /></Place>

      {/* ── bedroom 1: single bed, desk, wall lamps, sliding door to balcony ── */}
      <Place p={[1.15, y, 2.5]} q={1}><Bed w={1.0} l={2.0} frame="oak" head={1.0} cover="fabricBlue" /></Place>
      <Place p={[3.35, y, 4.35]} q={2}><Desk /></Place>
      <Box s={[0.08, 0.1, 0.16]} at={[0.13, y + 1.5, 1.7]} m="glow" shadow={false} />
      <Box s={[0.08, 0.1, 0.16]} at={[0.13, y + 1.5, 3.2]} m="glow" shadow={false} />
      <Box s={[0.45, 0.45, 0.45]} at={[2.3, y, 1.0]} m="fabricGrey" />

      {/* ── bedroom 2: charcoal accent wall ── */}
      <Place p={[7.15, y, 1.6]} q={3}><Bed w={1.0} l={2.0} frame="mahogany" head={1.0} cover="fabricRed" /></Place>
      <Place p={[6.0, y, 1.8]}><Rug w={1.2} d={1.8} /></Place>
      <Place p={[6.2, y, 0.22]}><Radiator w={1.0} /></Place>
      <Box s={[0.05, 1.7, 0.05]} at={[4.85, y, 0.4]} m="blackMetal" />
      <Box s={[0.4, 0.9, 0.25]} at={[4.68, y + 0.7, 0.3]} m={colorMat('#2b2a2e')} />
    </group>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Courtyard & roof
// ─────────────────────────────────────────────────────────────────────────
/**
 * L-shaped yard: the wide courtyard in front of the house (x 0..12, z 11..16.5) plus a
 * narrower arm (x 0..3.2, z 16.5..23.5) running out to the street gate. The video opens
 * at the elbow looking down the arm at the gate under its terracotta porch roof, then
 * pans right across the stone wall to the pillar and the garage shutter.
 */
function Courtyard({ cut }: { cut: boolean }) {
  const H = 3.2
  const ARM_W = 3.2
  const ARM_END = 23.5
  // porch roof over the gate: ridge parallel to x, hipped toward the yard
  const slope = 0.42
  return (
    <group>
      {/* west wall runs the full length of courtyard + arm */}
      <CutAway normal={[-1, 0, 0]} point={[0, 1, 17]} enabled={cut}>
        <Wall a={[0, 11]} b={[0, ARM_END]} y={G} h={H} t={EXT} outer="stone" inner="stone" />
        <Box s={[0.35, 0.08, ARM_END - 11]} at={[-0.175, G + H, 11]} m="paint" />
      </CutAway>
      <CutAway normal={[1, 0, 0]} point={[12, 1, 13.7]} enabled={cut}>
        <Wall a={[12, 11]} b={[12, 16.5]} y={G} h={H} t={EXT} outer="stone" inner="stone" />
      </CutAway>
      {/* courtyard south wall, open where the arm joins */}
      <CutAway normal={[0, 0, 1]} point={[7.6, 1, 16.5]} enabled={cut}>
        <Wall a={[ARM_W, 16.5]} b={[12, 16.5]} y={G} h={H} t={EXT} outer="stone" inner="stone" />
      </CutAway>
      {/* arm: east wall */}
      <CutAway normal={[1, 0, 0]} point={[ARM_W, 1, 20]} enabled={cut}>
        <Wall a={[ARM_W, 16.5]} b={[ARM_W, ARM_END]} y={G} h={H} t={EXT} outer="stone" inner="stone" />
        <Box s={[0.35, 0.08, ARM_END - 16.5]} at={[ARM_W - 0.175, G + H, 16.5]} m="paint" />
      </CutAway>
      {/* street gate at the end of the arm, under a tiled porch */}
      <CutAway normal={[0, 0, 1]} point={[1.6, 1, ARM_END]} enabled={cut}>
        <Wall a={[0, ARM_END]} b={[ARM_W, ARM_END]} y={G} h={H} t={EXT} outer="stone" inner="stone" openings={[op(0.25, 2.7, 0, 2.4)]} />
        <Box s={[2.7, 2.4, 0.05]} at={[0.25, G, ARM_END - 0.03]} m="frosted" shadow={false} />
        {[0.25, 1.6, 2.95].map((x) => <Box key={x} s={[0.07, 2.4, 0.08]} at={[x - 0.035, G, ARM_END - 0.05]} m="blackMetal" />)}
        {[0.0, 0.55, 2.33].map((h) => <Box key={h} s={[2.7, 0.07, 0.08]} at={[0.25, G + h, ARM_END - 0.05]} m="blackMetal" />)}
        <Box s={[ARM_W, 0.35, 0.3]} at={[0, G + 2.45, ARM_END - 1.2]} m="roof" />
        <Box s={[ARM_W, 0.02, 1.2]} at={[0, G + 2.78, ARM_END - 1.2]} m="roof" />
        <group position={[1.6, G + 3.15, ARM_END - 0.75]} rotation={[-slope, 0, 0]}>
          <Box s={[ARM_W + 0.5, 0.09, 0.98]} c={[0, 0, 0]} m="tileRoofRed" />
        </group>
        <group position={[1.6, G + 3.15, ARM_END + 0.1]} rotation={[slope, 0, 0]}>
          <Box s={[ARM_W + 0.5, 0.09, 0.98]} c={[0, 0, 0]} m="tileRoofRed" />
        </group>
      </CutAway>
      {/* garage annex in the corner of the courtyard: roll-up shutter facing the yard,
          covered by the slab with the stone pillar at its front corner, outdoor AC beside */}
      <Box s={[4.6, 0.22, 2.9]} at={[0, F - 0.22, 11]} m="paint" />
      <Box s={[0.32, F - 0.22, 0.32]} at={[4.28, G, 13.55]} m="stone" />
      <CutAway normal={[1, 0, 0]} point={[3.6, 1, 12.3]} enabled={cut}>
        <Wall a={[3.6, 11.125]} b={[3.6, 13.6]} y={G} h={F - 0.22} t={0.2} outer="stone" inner="paint" />
      </CutAway>
      <CutAway normal={[0, 0, 1]} point={[1.8, 1, 13.6]} enabled={cut}>
        <Wall a={[0, 13.6]} b={[3.7, 13.6]} y={G} h={F - 0.22} t={0.2} outer="stone" inner="paint" openings={[op(0.3, 3.0, 0, 2.5)]} />
        <group position={[0.3, G, 13.6]}><RollUpShutter w={3.0} h={2.5} /></group>
        <On p={[4.25, 2.3, 13.0]} q={1}><ACOutdoor /></On>
      </CutAway>
      <Place p={[5.6, G, 12.6]}><LaundryRack /></Place>
      <Place p={[7.0, G, 13.4]} q={1}><LaundryRack /></Place>
      {/* wall lamp near the entrance */}
      <Box s={[0.2, 0.2, 0.06]} at={[9.9, 2.6, 11.13]} m="glow" shadow={false} />
    </group>
  )
}

function Roof({ cut }: { cut: boolean }) {
  return (
    <group>
      <Box s={[12.25, 0.22, 11.25]} at={[-0.125, ROOF, -0.125]} m="roof" />
      <CutAway normal={[0, 0, 1]} point={[6, ROOF, 11]} enabled={cut}>
        <Wall a={[-0.125, 11]} b={[12.125, 11]} y={ROOF + 0.22} h={0.8} t={0.2} outer="stone" inner="paint" />
      </CutAway>
      <Wall a={[-0.125, 0]} b={[12.125, 0]} y={ROOF + 0.22} h={0.8} t={0.2} outer="paint" inner="stone" />
      <Wall a={[0, 0]} b={[0, 11]} y={ROOF + 0.22} h={0.8} t={0.2} outer="paint" inner="stone" />
      <Wall a={[12, 0]} b={[12, 11]} y={ROOF + 0.22} h={0.8} t={0.2} outer="stone" inner="paint" />
      {/* stair-house on the roof */}
      <Box s={[3.2, 2.3, 4.2]} at={[8.9, ROOF + 0.22, 6.9]} m={['stone', 'stone', 'roof', 'roof', 'stone', 'stone'] as MatRef[]} />
      <Place p={[2.5, ROOF + 0.22, 2.0]}><ACOutdoor /></Place>
      <Box s={[0.8, 1.2, 0.8]} at={[5.5, ROOF + 0.22, 1.2]} m="whiteMatte" />
    </group>
  )
}

export interface HouseModelProps {
  /** which storeys to draw */
  showFirst: boolean
  showRoof: boolean
  /** hide exterior walls facing the camera (dollhouse view) */
  cut: boolean
}

export function HouseModel({ showFirst, showRoof, cut }: HouseModelProps) {
  return (
    <group>
      <GroundFloor cut={cut} />
      <Courtyard cut={cut} />
      {showFirst && <FirstFloor cut={cut} />}
      {showRoof && <Roof cut={cut} />}
    </group>
  )
}
