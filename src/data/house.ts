/**
 * House data — ground floor from the owner's hand sketch, details from the walkthrough
 * video (IMG_6399.MOV).
 *
 * Plan coordinates in metres: x → east (right on the sketch), z → south (down).
 *  - Main block x 0..10.1, z 0..6.8 against the neighbour walls (north + west), with an
 *    open-air "sun patio" light well in its north-west corner (x 0..4.2, z 0..1.35).
 *  - Bedroom wing x 0..5.3, z 6.8..11.5.
 *  - Stair hall x 8.1..10.1, z 0..6.8, entered from the yard's north-east corner; one
 *    straight flight runs north to the first-floor landing beside the upstairs entrance hall.
 *  - South block x 0..9.3, z 11.5..14.6: the garage (x 0..4.5, shutter facing east) and an
 *    open covered area in front of it (x 4.5..9.3) under the first floor, with a pillar.
 *  - Yard (IMG_6400.MOV): x 5.3..9.3, z 6.8..11.5 between the wing and the east boundary
 *    wall; its long side is the bedroom wing's front (4.7 m). Its north front holds one ground-floor window and the entrance door (one big
 *    window above), its south front one first-floor window. It meets the covered area,
 *    from which the narrower passage runs east (x 9.3..16.3) to the street gate (the L).
 *
 * Ground-floor flat (sketch): door on the stair-hall wall; fridge in the corner and the shoe
 * shelf by the door; freezer + modem shelf against the bathroom wall, which only sticks out
 * a little; bathroom (bath + WC, one room) top-right with its door on its west side;
 * kitchen counters along the sun-patio wall with a peninsula; kitchen table beside a
 * rectangular post — right of the post the way into the kitchen, left of it the way into
 * the living room; living = TV wall + the slotted partition facing it + the bedroom wall,
 * open toward the kitchen table; behind the partition a small hallway along the yard-side
 * windows leads to the bedroom. Sizes are estimates — refine with measurements.
 */

export type DeviceKind = 'light' | 'ac' | 'radiator' | 'tv' | 'lock' | 'shutter' | 'sensor' | 'camera'

export interface Device {
  id: string
  name: string
  kind: DeviceKind
  /** on/off (lights, ac, tv, radiator), locked (lock), armed (sensor/camera) */
  on: boolean
  /** 0-100: brightness or shutter position; target °C for ac/radiator */
  level?: number
  watts: number
}

/** [x, z, width, depth] in metres */
export type Area = [number, number, number, number]

export type FloorMat = 'greyTiles' | 'creamTiles' | 'granite' | 'courtyard' | 'slate' | 'bathTiles' | 'roof'

export interface Room {
  id: string
  name: string
  floor: number
  areas: Area[]
  floorMat: FloorMat
  outdoor?: boolean
  /** swatch colour used in the dashboard list */
  color: string
  temperature: number
  humidity: number
  devices: Device[]
}

export interface Floor {
  level: number
  name: string
  /** finished floor level (m) */
  elevation: number
  /** clear storey height (m) */
  height: number
}

export const FLOORS: Floor[] = [
  { level: 0, name: 'Ground floor', elevation: 0, height: 3.0 },
  { level: 1, name: 'First floor', elevation: 3.2, height: 2.9 },
]

const light = (id: string, name = 'Ceiling spots', level = 80): Device => ({
  id, name, kind: 'light', on: false, level, watts: 40,
})

export const ROOMS: Room[] = [
  // ── Outside ─────────────────────────────────────────────────
  {
    id: 'courtyard', name: 'Yard, covered area & passage', floor: 0, outdoor: true, floorMat: 'courtyard',
    // yard between the bedroom wing and the east boundary wall · covered area in front of the
    // garage under the first floor · narrow passage running east to the street gate
    areas: [[5.3, 6.8, 4.0, 4.7], [4.9, 6.8, 0.4, 1.8], [4.5, 11.5, 4.8, 3.1], [9.3, 11.5, 7, 3.1]],
    color: '#b9bcc2', temperature: 14, humidity: 62,
    devices: [
      light('courtyard-light', 'Covered-area lamp'),
      { id: 'courtyard-cam', name: 'Gate camera', kind: 'camera', on: true, watts: 6 },
      { id: 'gate-lock', name: 'Street gate', kind: 'lock', on: true, watts: 2 },
    ],
  },
  {
    id: 'garage', name: 'Garage', floor: 0, areas: [[0, 11.5, 4.5, 3.1]], floorMat: 'roof',
    color: '#8d9096', temperature: 15, humidity: 58,
    devices: [
      light('garage-light', 'Strip light', 100),
      { id: 'garage-door', name: 'Roll-up shutter', kind: 'shutter', on: true, level: 0, watts: 0 },
    ],
  },
  {
    id: 'stairs', name: 'Entrance & stairs', floor: 0, areas: [[8.1, 0, 2, 6.8]], floorMat: 'granite',
    color: '#9aa0a8', temperature: 17, humidity: 55,
    devices: [
      light('stairs-light', 'Stair light'),
      { id: 'entrance-lock', name: 'Entrance door', kind: 'lock', on: true, watts: 2 },
      { id: 'stairs-motion', name: 'Motion sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },

  // ── Ground floor (from the owner's sketch) ──────────────────
  {
    id: 'sun-patio', name: 'Sun patio', floor: 0, outdoor: true, areas: [[0, 0, 4.2, 1.35]], floorMat: 'courtyard',
    color: '#e9d9a6', temperature: 15, humidity: 60,
    devices: [light('sun-patio-light', 'Wall lamp')],
  },
  {
    id: 'kitchen-g', name: 'Kitchen', floor: 0, areas: [[0, 1.35, 4.2, 2.75]], floorMat: 'greyTiles',
    color: '#d6cfc4', temperature: 20, humidity: 52,
    devices: [
      light('kitchen-g-light'),
      { id: 'kitchen-g-gas', name: 'Gas / smoke sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },
  {
    id: 'entry-g', name: 'Entry & open space', floor: 0, areas: [[4.2, 0, 1.9, 2.3], [4.2, 2.3, 3.9, 4.5]], floorMat: 'greyTiles',
    color: '#c8c8c8', temperature: 19, humidity: 50,
    devices: [
      light('entry-g-light'),
      { id: 'flat-g-lock', name: 'Flat door', kind: 'lock', on: true, watts: 2 },
      { id: 'entry-g-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
      { id: 'entry-g-rad', name: 'Radiator', kind: 'radiator', on: true, level: 21, watts: 800 },
      { id: 'freezer-temp', name: 'Chest freezer monitor', kind: 'sensor', on: true, watts: 90 },
      { id: 'wifi-router', name: 'Wi-Fi modem', kind: 'sensor', on: true, watts: 10 },
    ],
  },
  {
    id: 'dining', name: 'Kitchen table', floor: 0, areas: [[0, 4.1, 4.2, 1.6]], floorMat: 'greyTiles',
    color: '#cfd6d8', temperature: 20, humidity: 47,
    devices: [light('dining-light', 'Pendant', 80)],
  },
  {
    id: 'living', name: 'Living room', floor: 0, areas: [[0, 5.7, 3.67, 2.9], [3.67, 5.7, 0.53, 1.1]], floorMat: 'greyTiles',
    color: '#d9d4cc', temperature: 21, humidity: 45,
    devices: [
      light('living-light'),
      light('partition-leds', 'Partition niche LEDs', 50),
      { id: 'living-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
      { id: 'living-tv', name: 'TV', kind: 'tv', on: false, watts: 110 },
    ],
  },
  {
    id: 'hall-g', name: 'Hallway to bedroom', floor: 0, areas: [[3.67, 6.8, 1.23, 1.8]], floorMat: 'greyTiles',
    color: '#c8c8c8', temperature: 19, humidity: 49,
    devices: [
      light('hall-g-light'),
      { id: 'hall-g-rad', name: 'Radiator', kind: 'radiator', on: true, level: 21, watts: 700 },
      { id: 'hall-g-shutter', name: 'Window shutter', kind: 'shutter', on: true, level: 70, watts: 0 },
    ],
  },
  {
    id: 'bath-g', name: 'Bathroom & WC', floor: 0, areas: [[6.1, 0, 2.0, 2.3]], floorMat: 'bathTiles',
    color: '#8c9096', temperature: 21, humidity: 66,
    devices: [light('bath-g-light', 'Light', 100)],
  },
  {
    id: 'bedroom-g', name: 'Bedroom (wave wall)', floor: 0, areas: [[0, 8.6, 5.3, 2.9]], floorMat: 'greyTiles',
    color: '#e2dcd2', temperature: 20, humidity: 46,
    devices: [
      light('bedroom-g-light'),
      { id: 'bedroom-g-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 23, watts: 1100 },
      { id: 'bedroom-g-shutter', name: 'Window shutter', kind: 'shutter', on: true, level: 60, watts: 0 },
    ],
  },

  // ── First floor (owner's first-floor sketch) ────────────────
  {
    id: 'landing', name: 'Landing', floor: 1, areas: [[8.1, 0, 2, 1.5]], floorMat: 'granite',
    color: '#9aa0a8', temperature: 17, humidity: 53,
    devices: [
      light('landing-light'),
      { id: 'flat-f-lock', name: 'Flat door', kind: 'lock', on: true, watts: 2 },
    ],
  },
  {
    id: 'entry-f', name: 'Entrance hall', floor: 1, areas: [[4.2, 0, 3.9, 1.45], [4.2, 1.45, 2.7, 1.15]], floorMat: 'creamTiles',
    color: '#c8c8c8', temperature: 19, humidity: 50,
    devices: [light('entry-f-light')],
  },
  {
    id: 'wc', name: 'Toilet', floor: 1, areas: [[6.9, 1.45, 1.2, 1.15]], floorMat: 'slate',
    color: '#5f6165', temperature: 19, humidity: 60,
    devices: [light('wc-light', 'Light', 100)],
  },
  {
    id: 'salon', name: 'Living room', floor: 1, areas: [[0, 1.35, 3.9, 6.55]], floorMat: 'creamTiles',
    color: '#ddd6ca', temperature: 21, humidity: 44,
    devices: [
      light('salon-light'),
      light('salon-shelf', 'Shelf LEDs', 50),
      { id: 'salon-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
      { id: 'salon-tv', name: 'TV', kind: 'tv', on: false, watts: 90 },
      { id: 'salon-rad', name: 'Radiator', kind: 'radiator', on: true, level: 21, watts: 800 },
    ],
  },
  {
    id: 'kitchen-f', name: 'Kitchen', floor: 1, areas: [[4.9, 2.6, 3.2, 4.2]], floorMat: 'creamTiles',
    color: '#d6cfc4', temperature: 22, humidity: 55,
    devices: [
      light('kitchen-f-light'),
      { id: 'kitchen-gas', name: 'Gas / smoke sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },
  {
    id: 'corridor', name: 'Corridor', floor: 1, areas: [[3.9, 2.6, 1.0, 6.8], [4.9, 8.6, 0.4, 0.8], [4.0, 9.4, 1.3, 2.1]], floorMat: 'creamTiles',
    color: '#c8c8c8', temperature: 20, humidity: 50,
    devices: [
      light('corridor-light'),
      { id: 'corridor-rad', name: 'Radiators', kind: 'radiator', on: false, level: 20, watts: 1200 },
    ],
  },
  {
    id: 'bathroom', name: 'Bathroom + second toilet', floor: 1, areas: [[0, 7.9, 3.9, 1.5]], floorMat: 'bathTiles',
    color: '#8c9096', temperature: 22, humidity: 68,
    devices: [light('bathroom-light', 'Light', 100)],
  },
  {
    id: 'bedroom-1', name: "Ramzi's room", floor: 1, areas: [[0, 9.4, 4.0, 3.0]], floorMat: 'creamTiles',
    color: '#e2dcd2', temperature: 20, humidity: 46,
    devices: [
      light('bedroom-1-light'),
      light('bedroom-1-wall', 'Wall lamp', 40),
      { id: 'bedroom-1-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1000 },
      { id: 'bedroom-1-shutter', name: 'Balcony shutter', kind: 'shutter', on: true, level: 100, watts: 0 },
    ],
  },
  {
    id: 'balcony', name: "Ramzi's balcony", floor: 1, areas: [[0, 12.4, 4.0, 2.2]], floorMat: 'creamTiles', outdoor: true,
    color: '#e9d9a6', temperature: 13, humidity: 63,
    devices: [light('balcony-light', 'Wall lamp')],
  },
  {
    id: 'bedroom-2', name: 'Second bedroom', floor: 1, areas: [[4.0, 11.5, 5.3, 3.1]], floorMat: 'creamTiles',
    color: '#4a4d52', temperature: 20, humidity: 47,
    devices: [
      light('bedroom-2-light'),
      { id: 'bedroom-2-rad', name: 'Radiator', kind: 'radiator', on: true, level: 20, watts: 800 },
      { id: 'bedroom-2-shutter', name: 'Window shutters', kind: 'shutter', on: true, level: 60, watts: 0 },
    ],
  },
]

/** Centre of a room's largest area — used for labels, markers and ceiling lights. */
export function roomCentre(r: Room): [number, number] {
  const a = [...r.areas].sort((p, q) => q[2] * q[3] - p[2] * p[3])[0]
  return [a[0] + a[2] / 2, a[1] + a[3] / 2]
}
