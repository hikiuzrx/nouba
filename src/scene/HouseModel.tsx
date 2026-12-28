/**
 * Architectural model of the house: ground floor from the owner's sketch, details and
 * the first floor from the walkthrough video (IMG_6399.MOV).
 * Units: metres. x → east, z → south (yard side), y → up. See src/data/house.ts.
 */
import type { ReactNode } from 'react'
import { FLOORS } from '../data/house'
import {
  ACOutdoor, ACUnit, Armchair, ChestFreezer, ModemShelf, Bed, Bookshelf, Boiler, colorMat, CoffeeTable, CornerShelf, Desk, DiningTable,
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
// Stair hall x 9..12, z 2.3..6.8: entrance from the yard on the south face, vestibule
// z 5.4..6.8 (flat doors on its west wall), flight 1 (east) climbs north to a half
// landing at z 2.35..3.5, flight 2 (west) climbs back south to the first floor.
// ─────────────────────────────────────────────────────────────────────────
const VEST = 5.4
const LAND = 3.5
function Stairs() {
  const n = 9
  const rise = (F - G) / 2 / n
  const run = (VEST - LAND) / n
  const steps: ReactNode[] = []
  for (let i = 0; i < n; i++) {
    steps.push(<Box key={'a' + i} s={[1.3, (i + 1) * rise, run]} at={[10.55, G, VEST - (i + 1) * run]} m="granite" />)
    steps.push(<Box key={'b' + i} s={[1.3, F / 2 + (i + 1) * rise, run]} at={[9.15, G, LAND + i * run]} m="granite" />)
  }
  return (
    <group>
      {steps}
      <Box s={[2.75, F / 2, 1.15]} at={[9.12, G, 2.35]} m="granite" />
      <Box s={[0.1, HGI, VEST - LAND]} at={[10.45, G, LAND]} m="paint" />
      {/* first-floor balustrade around the well */}
      <Box s={[1.45, 0.95, 0.1]} at={[10.55, F, VEST - 0.05]} m="paint" />
    </group>
  )
}

type Seg = { len: number; hole?: number } // hole = opening height, vertically centred in its row
type Row = { h: number; segs: Seg[] }

/** The slotted decorative partition. Runs along +z from (x, z0); rows listed bottom → top. */
function SlotPartition({ x, z0, y, t = 0.28, rows }: { x: number; z0: number; y: number; t?: number; rows: Row[] }) {
  const parts: ReactNode[] = []
  let yy = y
  rows.forEach((row, ri) => {
    let zz = z0
    row.segs.forEach((sg, si) => {
      const key = `${ri}-${si}`
      if (sg.hole === undefined) {
        parts.push(<Box key={key} s={[t, row.h, sg.len]} at={[x - t / 2, yy, zz]} m="whiteMatte" />)
      } else {
        const pad = (row.h - sg.hole) / 2
        if (pad > 0.001) {
          parts.push(<Box key={key + 'b'} s={[t, pad, sg.len]} at={[x - t / 2, yy, zz]} m="whiteMatte" />)
          parts.push(<Box key={key + 't'} s={[t, pad, sg.len]} at={[x - t / 2, yy + pad + sg.hole, zz]} m="whiteMatte" />)
        }
        if (sg.hole > 0.2 && (ri + si) % 3 === 0) {
          parts.push(<Box key={key + 'o'} s={[0.12, Math.min(0.2, sg.hole - 0.05), 0.12]} at={[x - 0.06, yy + pad, zz + sg.len / 2 - 0.06]} m={colorMat(['#c7a46b', '#8d6e63', '#d9d0c1'][(ri + si) % 3])} shadow={false} />)
        }
      }
      zz += sg.len
    })
    yy += row.h
  })
  return <group>{parts}</group>
}

const P = 0.1
// 1.7 m long: big open bottom row, then two rows of mixed horizontal / vertical openings
const PARTITION_ROWS: Row[] = [
  { h: 0.12, segs: [{ len: 1.7 }] },
  { h: 0.78, segs: [{ len: P }, { len: 1.5, hole: 0.78 }, { len: P }] },
  { h: 0.1, segs: [{ len: 1.7 }] },
  { h: 0.7, segs: [{ len: P }, { len: 0.45, hole: 0.26 }, { len: P }, { len: 0.2, hole: 0.6 }, { len: P }, { len: 0.45, hole: 0.26 }, { len: P }, { len: 0.2, hole: 0.5 }] },
  { h: 0.1, segs: [{ len: 1.7 }] },
  { h: 0.7, segs: [{ len: P }, { len: 0.2, hole: 0.55 }, { len: P }, { len: 0.55, hole: 0.26 }, { len: P }, { len: 0.2, hole: 0.6 }, { len: P }, { len: 0.25, hole: 0.26 }, { len: P }] },
  { h: 0.1, segs: [{ len: 1.7 }] },
]

// ─────────────────────────────────────────────────────────────────────────
// Ground floor — the owner's sketch
// ─────────────────────────────────────────────────────────────────────────
function GroundFloor({ cut }: { cut: boolean }) {
  const y = G
  return (
    <group>
      {/* ── exterior walls ── */}
      <CutAway normal={[0, 0, -1]} point={[6, 1.5, 0]} enabled={cut}>
        <Wall a={[0, 0]} b={[4.2, 0]} y={y} h={HG} t={EXT} outer="stone" inner="paint" />
        <Wall a={[4.2, 0]} b={[6.1, 0]} y={y} h={HG} t={EXT} outer="paint" inner="paint" />
        <Wall a={[6.1, 0]} b={[12, 0]} y={y} h={HG} t={EXT} outer="bathTiles" inner="paint" />
      </CutAway>
      <CutAway normal={[-1, 0, 0]} point={[0, 1.5, 6]} enabled={cut}>
        <Wall a={[0, 0]} b={[0, 1.35]} y={y} h={HG} t={EXT} outer="stone" inner="paint" />
        <Wall a={[0, 1.35]} b={[0, 4.1]} y={y} h={HG} t={EXT} outer="kitchenTiles" inner="paint" />
        <Wall a={[0, 4.1]} b={[0, 8.6]} y={y} h={HG} t={EXT} outer="paint" inner="paint" />
        <Wall a={[0, 8.6]} b={[0, 11.5]} y={y} h={HG} t={EXT} outer="wave" inner="paint" />
      </CutAway>
      <CutAway normal={[1, 0, 0]} point={[12, 1.5, 3.4]} enabled={cut}>
        <Wall a={[12, 0]} b={[12, 2.3]} y={y} h={HG} t={EXT} outer="stone" inner="bathTiles" openings={[op(1.0, 0.6, 1.6, 2.2)]} />
        <Wall a={[12, 2.3]} b={[12, 6.8]} y={y} h={HG} t={EXT} outer="stone" inner="paint" />
        <WindowIn along="z" line={12} from={1.0} w={0.6} y={y} bottom={1.6} top={2.2} out={-1} shutter={0} />
      </CutAway>
      {/* south face of the main block, on the passage: window + building entrance */}
      <CutAway normal={[0, 0, 1]} point={[8, 1.5, 6.8]} enabled={cut}>
        <Wall a={[4.9, 6.8]} b={[9, 6.8]} y={y} h={HG} t={EXT} outer="stone" inner="paint" openings={[op(0.8, 1.0, 1.2, 2.2)]} />
        <WindowIn along="x" line={6.8} from={5.7} w={1.0} y={y} bottom={1.2} top={2.2} out={1} shutter={0.3} />
        <Wall a={[9, 6.8]} b={[12, 6.8]} y={y} h={HG} t={EXT} outer="stone" inner="paint" openings={[op(1.4, 1.1, 0, 2.45)]} />
        <DoorIn along="x" line={6.8} from={10.4} w={1.1} y={y} h={2.45} t={EXT} kind="grille" swing={-1} open={1.3} />
        <Box s={[1.1, 0.3, 0.05]} at={[10.4, 2.45, 6.78]} m="frosted" shadow={false} />
        <Box s={[1.6, 0.03, 0.75]} at={[10.15, 2.95, 6.92]} m="glass" />
        <Box s={[0.04, 0.3, 0.7]} at={[10.2, 2.68, 6.92]} m="blackMetal" />
        <Box s={[0.04, 0.3, 0.7]} at={[11.65, 2.68, 6.92]} m="blackMetal" />
        <Box s={[0.28, 0.42, 0.1]} at={[11.65, 1.4, 6.93]} m="whiteMatte" />
        <Box s={[0.2, 0.2, 0.06]} at={[9.7, 2.6, 6.93]} m="glow" shadow={false} />
      </CutAway>
      {/* bedroom wing: hallway window + bedroom window on the passage */}
      <CutAway normal={[1, 0, 0]} point={[5.1, 1.5, 9]} enabled={cut}>
        <Wall a={[4.9, 6.8]} b={[4.9, 8.6]} y={y} h={HG} t={EXT} outer="stone" inner="paint" openings={[op(0.4, 1.0, 1.0, 2.2)]} />
        <Wall a={[4.9, 8.6]} b={[5.3, 8.6]} y={y} h={HG} t={EXT} outer="paint" inner="stone" />
        <Wall a={[5.3, 8.6]} b={[5.3, 11.5]} y={y} h={HG} t={EXT} outer="stone" inner="paint" openings={[op(0.9, 1.2, 1.0, 2.2)]} />
        <WindowIn along="z" line={4.9} from={7.2} w={1.0} y={y} bottom={1.0} top={2.2} out={-1} shutter={0.25} />
        <WindowIn along="z" line={5.3} from={9.5} w={1.2} y={y} bottom={1.0} top={2.2} out={-1} shutter={0.4} />
      </CutAway>
      <CutAway normal={[0, 0, 1]} point={[2.6, 1.5, 11.5]} enabled={cut}>
        <Wall a={[0, 11.5]} b={[5.3, 11.5]} y={y} h={HG} t={EXT} outer="stone" inner="paint" />
      </CutAway>

      {/* ── sun patio (open-air light well) and its walls ── */}
      <Wall a={[0, 1.35]} b={[4.2, 1.35]} y={y} h={HG} t={0.2} outer="kitchenTiles" inner="stone" openings={[op(1.2, 1.6, 1.1, 2.2)]} />
      <WindowIn along="x" line={1.35} from={1.2} w={1.6} y={y} bottom={1.1} top={2.2} out={-1} shutter={0.1} />
      <Wall a={[4.2, 0]} b={[4.2, 1.35]} y={y} h={HG} t={0.2} outer="paint" inner="stone" />
      <Place p={[2.2, y, 0.65]} q={0}><LaundryRack /></Place>

      {/* ── bathroom (bath + WC, one room): its wall sticks out a little into the open space ── */}
      <Wall a={[6.1, 0]} b={[6.1, 2.3]} y={y} h={HGI} t={INT} outer="bathTiles" inner="paint" openings={[op(0.25, 0.8, 0, 2.1)]} />
      <DoorIn along="z" line={6.1} from={0.25} w={0.8} y={y} kind="pine" swing={-1} />
      <Wall a={[6.1, 2.3]} b={[9, 2.3]} y={y} h={HGI} t={INT} outer="paint" inner="bathTiles" />
      <Box s={[1.8, 0.55, 0.75]} at={[10.1, y, 0.12]} m="porcelain" />
      <Place p={[8.3, y, 0.4]}><Toilet /></Place>
      <Place p={[7.2, y, 2.08]} q={2}><Vanity w={0.8} /></Place>
      <Place p={[11.5, y, 1.75]} q={2}><Shower /></Place>

      {/* ── stair hall walls + flat door ── */}
      <Wall a={[9, 2.3]} b={[9, 6.8]} y={y} h={HGI} t={INT} openings={[op(3.2, 0.9, 0, 2.15)]} />
      <DoorIn along="z" line={9} from={5.5} w={0.9} y={y} h={2.15} kind="walnut" swing={1} open={1.2} />
      <Wall a={[9, 2.3]} b={[12, 2.3]} y={y} h={HGI} t={INT} outer="paint" inner="bathTiles" />
      <Stairs />

      {/* ── by the door: fridge in the corner, freezer + modem shelf on the bathroom wall, shoe shelves ── */}
      <Place p={[7.1, y, 2.67]}><ChestFreezer w={1.1} d={0.6} /></Place>
      <Place p={[7.1, y + 1.45, 2.47]}><ModemShelf /></Place>
      <Place p={[8.6, y, 3.0]} q={3}><Fridge /></Place>
      <Place p={[8.76, y, 4.6]} q={3}><ShoeCabinet w={0.75} h={1.15} d={0.4} /></Place>
      <Box s={[0.04, 0.2, 0.14]} at={[8.92, y + 1.4, 5.25]} m="whiteMatte" shadow={false} />
      <Place p={[7.9, y, 6.58]} q={2}><ShoeCabinet w={1.0} h={0.9} d={0.32} /></Place>
      <On p={[5.15, y + 2.3, 0.24]} q={0}><ACUnit /></On>
      <Place p={[5.15, y, 0.22]}><Radiator w={0.9} /></Place>

      {/* ── kitchen: counters along the sun-patio wall + the leg, peninsula on the open side ── */}
      <Place p={[1.88, y, 1.67]}><KitchenRun w={3.3} open sink oven={false} hob={false} /></Place>
      <Place p={[0.32, y, 2.66]} q={1}><KitchenRun w={1.38} open /></Place>
      <Place p={[3.88, y, 2.05]} q={1}><KitchenRun w={1.4} carcass="mosaic" top="greyCounter" oven={false} hob={false} /></Place>

      {/* ── kitchen table + the rectangular post ── */}
      <Place p={[2.28, y, 4.78]}><DiningTable w={1.65} d={0.75} chairs={4} /></Place>
      <Box s={[0.45, HGI, 0.6]} at={[3.5, y, 4.65]} m="paint" />

      {/* ── living room: TV wall, slotted partition facing it, bedroom wall ── */}
      <Box s={[0.42, 0.5, 1.8]} at={[0.13, y, 6.6]} m="whiteMatte" />
      <Box s={[0.42, 0.12, 2.0]} at={[0.13, y + 2.3, 6.5]} m="whiteMatte" />
      <Box s={[0.42, 2.42, 0.12]} at={[0.13, y, 6.5]} m="whiteMatte" />
      <Box s={[0.42, 2.42, 0.12]} at={[0.13, y, 8.38]} m="whiteMatte" />
      <Box s={[0.42, 0.05, 1.76]} at={[0.13, y + 1.9, 6.62]} m="whiteMatte" />
      <Place p={[0.4, y + 0.5, 7.5]} q={1}><TV w={1.1} /></Place>
      <SlotPartition x={3.52} z0={6.9} y={y} rows={PARTITION_ROWS} />
      <Place p={[2.88, y, 7.6]} q={3}><Sofa w={1.6} arms="both" /></Place>
      <Place p={[1.3, y, 8.12]} q={2}><Sofa w={1.8} arms="both" /></Place>
      <Place p={[1.5, y, 7.2]}><CoffeeTable w={1.0} d={0.55} /></Place>
      <On p={[0.24, y + 2.45, 5.4]} q={1}><ACUnit /></On>

      {/* ── hallway behind the partition, along the yard-side window, to the bedroom ── */}
      <Place p={[4.76, y, 7.0]} q={3}><ShoeCabinet w={0.6} h={1.0} d={0.32} /></Place>
      <Place p={[4.78, y, 7.75]} q={3}><Radiator w={0.9} /></Place>
      <Wall a={[0, 8.6]} b={[4.9, 8.6]} y={y} h={HGI} t={INT} outer="stucco" inner="paint" openings={[op(3.95, 0.85, 0, 2.1)]} />
      <DoorIn along="x" line={8.6} from={3.95} w={0.85} y={y} kind="pine" swing={1} />

      {/* ── bedroom ── */}
      <Place p={[1.05, y, 10.05]} q={1}><Bed w={1.6} l={2.05} /></Place>
      <Place p={[0.3, y, 8.95]} q={1}><Nightstand /></Place>
      <Place p={[0.3, y, 11.2]} q={1}><Nightstand /></Place>
      <Place p={[3.8, y, 11.19]} q={2}><SlidingWardrobe w={2.4} h={2.55} doors={3} /></Place>
      <Place p={[2.8, y, 8.85]}><DisplayCabinet w={1.0} /></Place>
      <Place p={[1.6, y, 8.85]}><Desk w={0.9} d={0.45} /></Place>
      <On p={[0.24, y + 2.3, 10.05]} q={1}><ACUnit /></On>
      <Place p={[5.18, y, 10.1]} q={3}><Radiator w={1.0} /></Place>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// First floor — same footprint; rooms and finishes as filmed upstairs.
// ─────────────────────────────────────────────────────────────────────────
function FirstFloor({ cut }: { cut: boolean }) {
  const y = F
  return (
    <group>
      {/* ── exterior walls ── */}
      <CutAway normal={[0, 0, -1]} point={[6, F + 1.5, 0]} enabled={cut}>
        <Wall a={[4.2, 0]} b={[7.3, 0]} y={y} h={HF} t={EXT} outer="kitchenTiles" inner="stone" />
        <Wall a={[7.3, 0]} b={[12, 0]} y={y} h={HF} t={EXT} outer="bathTiles" inner="stone" />
      </CutAway>
      <CutAway normal={[-1, 0, 0]} point={[0, F + 1.5, 6]} enabled={cut}>
        <Wall a={[0, 1.35]} b={[0, 6.8]} y={y} h={HF} t={EXT} outer="stucco" inner="stone" />
        <Wall a={[0, 6.8]} b={[0, 9.1]} y={y} h={HF} t={EXT} outer="charcoal" inner="stone" />
        <Wall a={[0, 9.1]} b={[0, 11.5]} y={y} h={HF} t={EXT} outer="stucco" inner="stone" />
      </CutAway>
      <CutAway normal={[1, 0, 0]} point={[12, F + 1.5, 3.4]} enabled={cut}>
        <Wall a={[12, 0]} b={[12, 2.3]} y={y} h={HF} t={EXT} outer="stone" inner="bathTiles" />
        <Wall a={[12, 2.3]} b={[12, 6.8]} y={y} h={HF} t={EXT} outer="stone" inner="paint" />
      </CutAway>
      <CutAway normal={[0, 0, 1]} point={[8, F + 1.5, 6.8]} enabled={cut}>
        <Wall a={[4.9, 6.8]} b={[7.3, 6.8]} y={y} h={HF} t={EXT} outer="stone" inner="stucco" openings={[op(0.5, 1.4, 0.9, 2.3)]} />
        <Wall a={[7.3, 6.8]} b={[9, 6.8]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(0.3, 0.8, 1.2, 2.1)]} />
        <Wall a={[9, 6.8]} b={[12, 6.8]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(1.4, 1.1, 1.2, 2.2)]} />
        <WindowIn along="x" line={6.8} from={5.4} w={1.4} y={y} bottom={0.9} top={2.3} out={1} shutter={0.2} />
        <WindowIn along="x" line={6.8} from={7.6} w={0.8} y={y} bottom={1.2} top={2.1} out={1} />
        <WindowIn along="x" line={6.8} from={10.4} w={1.1} y={y} bottom={1.2} top={2.2} out={1} shutter={0} />
      </CutAway>
      <CutAway normal={[1, 0, 0]} point={[5.1, F + 1.5, 9]} enabled={cut}>
        <Wall a={[4.9, 6.8]} b={[4.9, 8.6]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(0.4, 1.0, 1.0, 2.2)]} />
        <Wall a={[4.9, 8.6]} b={[5.3, 8.6]} y={y} h={HF} t={EXT} outer="paint" inner="stone" />
        <Wall a={[5.3, 8.6]} b={[5.3, 11.5]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(0.9, 1.0, 1.0, 2.2)]} />
        <WindowIn along="z" line={4.9} from={7.2} w={1.0} y={y} bottom={1.0} top={2.2} out={-1} />
        <WindowIn along="z" line={5.3} from={9.5} w={1.0} y={y} bottom={1.0} top={2.2} out={-1} />
      </CutAway>
      {/* first floor continues over the garage + covered area (x 0..12, z 11.5..14.6) */}
      <CutAway normal={[0, 0, 1]} point={[8, F + 1.5, 11.5]} enabled={cut}>
        <Wall a={[5.3, 11.5]} b={[12, 11.5]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(1.6, 1.4, 1.0, 2.2), op(4.4, 1.2, 1.0, 2.2)]} />
        <WindowIn along="x" line={11.5} from={6.9} w={1.4} y={y} bottom={1.0} top={2.2} out={1} shutter={0.3} />
        <WindowIn along="x" line={11.5} from={9.7} w={1.2} y={y} bottom={1.0} top={2.2} out={1} shutter={0.3} />
      </CutAway>
      <CutAway normal={[0, 0, 1]} point={[6, F + 1.5, 14.6]} enabled={cut}>
        <Wall a={[0, 14.6]} b={[12, 14.6]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(1.3, 1.2, 1.0, 2.2), op(7.0, 1.2, 1.0, 2.2)]} />
        <WindowIn along="x" line={14.6} from={1.3} w={1.2} y={y} bottom={1.0} top={2.2} out={1} shutter={0.4} />
        <WindowIn along="x" line={14.6} from={7.0} w={1.2} y={y} bottom={1.0} top={2.2} out={1} shutter={0.4} />
      </CutAway>
      <CutAway normal={[-1, 0, 0]} point={[0, F + 1.5, 13]} enabled={cut}>
        <Wall a={[0, 11.5]} b={[0, 14.6]} y={y} h={HF} t={EXT} outer="stucco" inner="stone" />
      </CutAway>
      <CutAway normal={[1, 0, 0]} point={[12, F + 1.5, 13]} enabled={cut}>
        <Wall a={[12, 11.5]} b={[12, 14.6]} y={y} h={HF} t={EXT} outer="stone" inner="paint" openings={[op(1.0, 1.0, 1.1, 2.2)]} />
        <WindowIn along="z" line={12} from={12.5} w={1.0} y={y} bottom={1.1} top={2.2} out={-1} />
      </CutAway>
      <Wall a={[3.9, 11.5]} b={[5.3, 11.5]} y={y} h={HF} t={INT} openings={[op(0.3, 0.8, 0, 2.1)]} />
      <DoorIn along="x" line={11.5} from={4.2} w={0.8} y={y} kind="pine" swing={1} />
      <Wall a={[3.9, 11.5]} b={[3.9, 14.6]} y={y} h={HF} t={INT} outer="paint" inner="stucco" />
      {/* sun-patio light well continues up */}
      <Wall a={[0, 1.35]} b={[4.2, 1.35]} y={y} h={HF} t={0.2} outer="stucco" inner="stone" openings={[op(1.4, 1.4, 1.0, 2.2)]} />
      <WindowIn along="x" line={1.35} from={1.4} w={1.4} y={y} bottom={1.0} top={2.2} out={-1} />
      <Wall a={[4.2, 0]} b={[4.2, 1.35]} y={y} h={HF} t={0.2} outer="kitchenTiles" inner="stone" openings={[op(0.2, 0.9, 1.1, 2.1)]} />
      <WindowIn along="z" line={4.2} from={0.2} w={0.9} y={y} bottom={1.1} top={2.1} out={1} />

      {/* ── partitions ── */}
      <Wall a={[9, 2.3]} b={[9, 6.8]} y={y} h={HF} t={INT} openings={[op(3.2, 0.9, 0, 2.15)]} />
      <DoorIn along="z" line={9} from={5.5} w={0.9} y={y} h={2.15} kind="walnut" swing={1} open={1.2} />
      <Wall a={[7.3, 2.3]} b={[8.3, 2.3]} y={y} h={HF} t={INT} outer="slate" inner="bathTiles" />
      <Wall a={[8.3, 2.3]} b={[9, 2.3]} y={y} h={HF} t={INT} outer="paint" inner="bathTiles" openings={[op(0.03, 0.65, 0, 2.05)]} />
      <DoorIn along="x" line={2.3} from={8.33} w={0.65} y={y} h={2.05} kind="pine" swing={-1} />
      <Wall a={[9, 2.3]} b={[12, 2.3]} y={y} h={HF} t={INT} outer="paint" inner="bathTiles" />
      <Wall a={[7.3, 0]} b={[7.3, 2.3]} y={y} h={HF} t={INT} outer="bathTiles" inner="kitchenTiles" />
      {/* WC */}
      <Wall a={[7.3, 2.3]} b={[7.3, 3.7]} y={y} h={HF} t={INT} outer="slate" inner="stucco" />
      <Wall a={[8.3, 2.3]} b={[8.3, 3.7]} y={y} h={HF} t={INT} outer="paint" inner="slate" openings={[op(0.4, 0.7, 0, 2.05)]} />
      <DoorIn along="z" line={8.3} from={2.7} w={0.7} y={y} h={2.05} kind="pine" swing={1} />
      <Wall a={[7.3, 3.7]} b={[8.3, 3.7]} y={y} h={HF} t={INT} outer="paint" inner="slate" />
      {/* entry ↔ salon archway, kitchen ↔ salon */}
      <Wall a={[7.3, 3.7]} b={[7.3, 6.8]} y={y} h={HF} t={INT} outer="paint" inner="stucco" openings={[op(0.3, 2.2, 0, 2.4)]} />
      <Wall a={[4.2, 2.8]} b={[7.3, 2.8]} y={y} h={HF} t={INT} outer="stucco" inner="kitchenTiles" openings={[op(0.4, 1.0, 0, 2.2)]} />
      <Wall a={[4.2, 1.35]} b={[4.2, 2.8]} y={y} h={HF} t={INT} outer="kitchenTiles" inner="stucco" />
      {/* bedrooms off the corridor */}
      <Wall a={[0, 6.8]} b={[3.9, 6.8]} y={y} h={HF} t={INT} outer="paint" inner="stucco" />
      <Wall a={[3.9, 6.8]} b={[3.9, 9.1]} y={y} h={HF} t={INT} openings={[op(0.6, 0.8, 0, 2.1)]} />
      <DoorIn along="z" line={3.9} from={7.4} w={0.8} y={y} kind="pine" swing={1} />
      <Wall a={[3.9, 9.1]} b={[3.9, 11.5]} y={y} h={HF} t={INT} outer="paint" inner="stucco" openings={[op(0.9, 0.8, 0, 2.1)]} />
      <DoorIn along="z" line={3.9} from={10.0} w={0.8} y={y} kind="pine" swing={1} />
      <Wall a={[0, 9.1]} b={[3.9, 9.1]} y={y} h={HF} t={INT} outer="stucco" inner="paint" />
      <Cove x0={0.12} z0={2.92} x1={7.18} z1={6.68} y={y + HF} />

      {/* ── salon: shelving wall with TV niche, beige seating, black table, dining ── */}
      <Place p={[0.3, y, 2.3]} q={1}><Bookshelf w={0.8} h={2.5} /></Place>
      <Place p={[0.3, y, 4.7]} q={1}><Bookshelf w={0.8} h={2.5} /></Place>
      <Box s={[0.42, 0.5, 1.5]} at={[0.13, y, 2.75]} m="whiteMatte" />
      <Box s={[0.42, 0.05, 1.5]} at={[0.13, y + 2.2, 2.75]} m="paint" />
      <Place p={[0.36, y + 0.5, 3.5]} q={1}><TV w={1.0} /></Place>
      <Place p={[3.3, y, 3.5]} q={3}><Sofa w={2.2} m="fabricBeige" /></Place>
      <Place p={[1.9, y, 5.4]} q={2}><Armchair /></Place>
      <Place p={[2.0, y, 3.5]} q={1}><CoffeeTable w={1.1} d={0.6} top="blackCounter" legs="blackCounter" /></Place>
      <Place p={[2.0, y, 3.6]}><Rug w={2.2} d={2.4} m="fabricGrey" /></Place>
      <Place p={[5.75, y, 4.9]}><DiningTable w={1.8} d={0.95} chairs={6} /></Place>
      <Place p={[0.35, y, 6.45]}><CornerShelf /></Place>
      <Place p={[6.1, y, 6.58]} q={2}><Radiator w={1.2} /></Place>
      <Place p={[2.1, y, 1.55]}><Radiator w={1.2} /></Place>
      <On p={[7.18, y + 2.3, 3.0]} q={3}><ACUnit /></On>

      {/* ── kitchen: dark wood, black worktop, wall boiler ── */}
      <Place p={[5.75, y, 0.32]}><KitchenRun w={2.9} sink /></Place>
      <Box s={[2.9, 0.7, 0.02]} at={[4.3, y + 0.94, 0.14]} m="kitchenTiles" shadow={false} />
      <On p={[6.85, y + 1.6, 0.2]} q={0}><Boiler /></On>
      <Place p={[6.9, y, 2.45]} q={2}><Fridge /></Place>
      <Place p={[5.0, y, 1.6]}><DiningTable w={0.8} d={0.55} chairs={0} /></Place>

      {/* ── WC, landing, bathroom ── */}
      <Place p={[7.8, y, 2.62]}><Toilet /></Place>
      <Place p={[11.55, y, 6.2]} q={3}><MirrorCabinet /></Place>
      <Place p={[11.5, y, 0.55]}><Shower /></Place>
      <Place p={[10.3, y, 0.4]}><Toilet /></Place>
      <Place p={[7.6, y, 1.0]} q={1}><Vanity w={0.9} /></Place>

      {/* ── corridor along the yard-side windows ── */}
      <Place p={[4.78, y, 7.7]} q={3}><Radiator w={0.9} /></Place>
      <Place p={[5.18, y, 10.0]} q={3}><Radiator w={0.9} /></Place>

      {/* ── bedroom 2: charcoal accent wall ── */}
      <Place p={[1.1, y, 7.95]} q={1}><Bed w={1.0} l={2.0} frame="mahogany" head={1.0} cover="fabricRed" /></Place>
      <Place p={[2.7, y, 8.0]}><Rug w={1.2} d={1.6} /></Place>
      <Box s={[0.05, 1.7, 0.05]} at={[3.4, y, 7.0]} m="blackMetal" />
      <Box s={[0.4, 0.9, 0.25]} at={[3.2, y + 0.7, 6.92]} m={colorMat('#2b2a2e')} />

      {/* ── bedroom 1 (runs over the garage): single bed, desk, wall lamps ── */}
      <Place p={[1.1, y, 10.3]} q={1}><Bed w={1.0} l={2.0} frame="oak" head={1.0} cover="fabricBlue" /></Place>
      <Place p={[3.0, y, 9.4]}><Desk /></Place>
      <Box s={[0.08, 0.1, 0.16]} at={[0.13, y + 1.5, 9.6]} m="glow" shadow={false} />
      <Box s={[0.08, 0.1, 0.16]} at={[0.13, y + 1.5, 10.9]} m="glow" shadow={false} />
      <Place p={[1.9, y, 14.38]} q={2}><Radiator w={1.0} /></Place>
      <Place p={[0.33, y, 12.8]} q={1}><SlidingWardrobe w={2.0} h={2.4} doors={2} /></Place>

      {/* ── room over the covered area (not filmed inside) ── */}
      <Place p={[9.0, y, 13.0]}><Bed w={1.4} l={2.0} frame="oak" cover="fabricBeige" /></Place>
      <Place p={[7.6, y, 11.72]}><Radiator w={1.2} /></Place>
      <Place p={[10.3, y, 11.72]}><Radiator w={1.0} /></Place>
    </group>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Outside (IMG_6400.MOV). The yard (x 5.3..12, z 6.8..11.5) lies between the bedroom wing
// and the east boundary wall; the stair-hall entrance sits in its north-east corner. To the
// south it meets the covered area under the first floor (pillar at the front), with the
// garage shutter on the covered area's west side facing east. From there the narrower
// passage runs east (x 12..19, z 11.5..14.6) to the street gate under its tiled porch.
// ─────────────────────────────────────────────────────────────────────────
function Courtyard({ cut }: { cut: boolean }) {
  const H = 3.2
  const Z0 = 11.5 // front edge of the covered area / north wall of the passage
  const Z1 = 14.6 // south wall of the house and the passage
  const GATE = 19
  const slope = 0.42
  return (
    <group>
      {/* east boundary wall of the yard, continuing as the passage's north wall */}
      <CutAway normal={[1, 0, 0]} point={[12, 1, 9]} enabled={cut}>
        <Wall a={[12, 6.8]} b={[12, Z0]} y={G} h={H} t={EXT} outer="stone" inner="stone" />
      </CutAway>
      <CutAway normal={[0, 0, -1]} point={[15.5, 1, Z0]} enabled={cut}>
        <Wall a={[12, Z0]} b={[GATE, Z0]} y={G} h={H} t={EXT} outer="stone" inner="stone" />
        <Box s={[GATE - 12, 0.08, 0.35]} at={[12, G + H, Z0 - 0.175]} m="paint" />
      </CutAway>
      <CutAway normal={[0, 0, 1]} point={[15.5, 1, Z1]} enabled={cut}>
        <Wall a={[12, Z1]} b={[GATE, Z1]} y={G} h={H} t={EXT} outer="stone" inner="stone" />
        <Box s={[GATE - 12, 0.08, 0.35]} at={[12, G + H, Z1 - 0.175]} m="paint" />
      </CutAway>
      {/* street gate at the east end of the passage, under a terracotta porch roof */}
      <CutAway normal={[1, 0, 0]} point={[GATE, 1, 13]} enabled={cut}>
        <Wall a={[GATE, Z0]} b={[GATE, Z1]} y={G} h={H} t={EXT} outer="stone" inner="stone" openings={[op(0.2, 2.7, 0, 2.4)]} />
        <Box s={[0.05, 2.4, 2.7]} at={[GATE - 0.03, G, Z0 + 0.2]} m="frosted" shadow={false} />
        {[0.2, 1.55, 2.9].map((d) => <Box key={d} s={[0.08, 2.4, 0.07]} at={[GATE - 0.05, G, Z0 + d - 0.035]} m="blackMetal" />)}
        {[0.0, 0.55, 2.33].map((h) => <Box key={h} s={[0.08, 0.07, 2.7]} at={[GATE - 0.05, G + h, Z0 + 0.2]} m="blackMetal" />)}
        <Box s={[0.3, 0.35, Z1 - Z0]} at={[GATE - 1.2, G + 2.45, Z0]} m="roof" />
        <Box s={[1.2, 0.02, Z1 - Z0]} at={[GATE - 1.2, G + 2.78, Z0]} m="roof" />
        <group position={[GATE - 0.75, G + 3.15, (Z0 + Z1) / 2]} rotation={[0, 0, slope]}>
          <Box s={[0.98, 0.09, Z1 - Z0 + 0.5]} c={[0, 0, 0]} m="tileRoofRed" />
        </group>
        <group position={[GATE + 0.1, G + 3.15, (Z0 + Z1) / 2]} rotation={[0, 0, -slope]}>
          <Box s={[0.98, 0.09, Z1 - Z0 + 0.5]} c={[0, 0, 0]} m="tileRoofRed" />
        </group>
      </CutAway>

      {/* ── south block, ground floor: garage + covered area ── */}
      <CutAway normal={[0, 0, 1]} point={[6, 1.5, Z1]} enabled={cut}>
        <Wall a={[0, Z1]} b={[12, Z1]} y={G} h={HG} t={EXT} outer="stone" inner="stone" />
      </CutAway>
      <CutAway normal={[-1, 0, 0]} point={[0, 1.5, 13]} enabled={cut}>
        <Wall a={[0, Z0]} b={[0, Z1]} y={G} h={HG} t={EXT} outer="paint" inner="stone" />
      </CutAway>
      {/* garage: shutter on its east wall, facing the passage */}
      <Wall a={[4.5, Z0]} b={[4.5, Z1]} y={G} h={HGI} t={0.25} outer="stone" inner="paint" openings={[op(0.3, 2.5, 0, 2.5)]} />
      <group position={[4.5, G, Z0 + 0.3]} rotation={[0, -Math.PI / 2, 0]}><RollUpShutter w={2.5} h={2.5} /></group>
      <Box s={[0.1, 0.12, 0.6]} at={[4.62, G + 2.75, 12.75]} m="glow" shadow={false} />
      {/* covered area: square pillar under the first floor's front edge, outdoor AC on the back wall */}
      <Box s={[0.4, HGI, 0.4]} at={[8.2, G, Z0 - 0.05]} m="stone" />
      <Box s={[7.5, 0.3, 0.3]} at={[4.5, G + HGI - 0.3, Z0 - 0.05]} m="paint" />
      <On p={[5.4, 2.3, Z1 - 0.28]} q={2}><ACOutdoor /></On>
      <Place p={[6.4, G, 13.4]}><LaundryRack /></Place>
      <Place p={[7.6, G, 13.9]} q={1}><LaundryRack /></Place>
      <Box s={[0.42, 0.42, 0.42]} at={[9.4, G, 13.9]} m="whiteMatte" />
      <Box s={[0.5, 0.85, 0.5]} at={[10.1, G, 13.85]} m="whiteMatte" />
    </group>
  )
}

function Roof({ cut }: { cut: boolean }) {
  const r = ROOF + 0.22
  return (
    <group>
      <Box s={[7.925, 0.22, 1.475]} at={[4.2, ROOF, -0.125]} m="roof" />
      <Box s={[12.25, 0.22, 5.45]} at={[-0.125, ROOF, 1.35]} m="roof" />
      <Box s={[5.425, 0.22, 4.7]} at={[-0.125, ROOF, 6.8]} m="roof" />
      <Box s={[12.25, 0.22, 3.225]} at={[-0.125, ROOF, 11.5]} m="roof" />
      <Wall a={[4.2, 0]} b={[12, 0]} y={r} h={0.8} t={0.2} outer="paint" inner="stone" />
      <Wall a={[0, 1.35]} b={[0, 14.6]} y={r} h={0.8} t={0.2} outer="paint" inner="stone" />
      <Wall a={[12, 0]} b={[12, 6.8]} y={r} h={0.8} t={0.2} outer="stone" inner="paint" />
      <Wall a={[12, 11.5]} b={[12, 14.6]} y={r} h={0.8} t={0.2} outer="stone" inner="paint" />
      <Wall a={[0, 1.35]} b={[4.2, 1.35]} y={r} h={0.8} t={0.2} outer="paint" inner="stone" />
      <Wall a={[4.2, 0]} b={[4.2, 1.35]} y={r} h={0.8} t={0.2} outer="paint" inner="stone" />
      <CutAway normal={[0, 0, 1]} point={[8, ROOF, 6.8]} enabled={cut}>
        <Wall a={[5.3, 6.8]} b={[12, 6.8]} y={r} h={0.8} t={0.2} outer="stone" inner="paint" />
        <Wall a={[0, 14.6]} b={[12, 14.6]} y={r} h={0.8} t={0.2} outer="stone" inner="paint" />
      </CutAway>
      <Wall a={[5.3, 6.8]} b={[5.3, 11.5]} y={r} h={0.8} t={0.2} outer="paint" inner="stone" />
      <Wall a={[5.3, 11.5]} b={[12, 11.5]} y={r} h={0.8} t={0.2} outer="stone" inner="paint" />
      <Box s={[3.2, 2.3, 4.7]} at={[8.9, r, 2.2]} m={['stone', 'stone', 'roof', 'roof', 'stone', 'stone'] as MatRef[]} />
      <Place p={[2.5, r, 4.0]}><ACOutdoor /></Place>
      <Box s={[0.8, 1.2, 0.8]} at={[6.0, r, 3.0]} m="whiteMatte" />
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
