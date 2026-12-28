/**
 * House data reconstructed from the walkthrough video (IMG_6399.MOV, ~100 s).
 *
 * Route filmed: elbow of the L-shaped yard looking down the narrow arm to the street gate →
 * courtyard (diamond terrazzo, stone-clad walls,
 * garage roll-up shutter under a covered corner with a pillar) → black metal entrance
 * door with glass canopy → granite U-staircase → walnut door to the GROUND-FLOOR flat:
 * one open space (fridge + white cabinet by the door; a short wall block holding the
 * WC + bathroom with the storage cart, chest freezer and Wi-Fi modem shelf against it;
 * a rectangular post with the L-shaped mosaic kitchen bar to its left and the living
 * area to its right; a decorative slotted partition behind the sofas forming a small
 * hallway to the bedroom with the wave wall, 3-door wardrobe and double bed) → back up the stairs → walnut door to the FIRST-FLOOR flat
 * (WC in dark slate, salon with built-in bookshelves + TV niche + dining table, dark
 * wood kitchen with wall boiler, corridor with windows, bathroom with glass shower,
 * bedroom with sliding door to a yellow balcony, bedroom with charcoal accent wall).
 *
 * Plan coordinates are metres: x → east (0..12), z → south toward the street (0..16.5),
 * building footprint x 0..12, z 0..11; L-shaped yard = courtyard (x 0..12, z 11..16.5)
 * plus a narrower arm (x 0..3.2, z 16.5..23.5) leading to the street gate.
 * Dimensions are estimates from the footage — refine them with a tape measure.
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
  // ── Ground floor ────────────────────────────────────────────
  {
    id: 'courtyard', name: 'Courtyard', floor: 0, areas: [[0, 11, 12, 5.5], [0, 16.5, 3.2, 7]], floorMat: 'courtyard', outdoor: true,
    color: '#b9bcc2', temperature: 14, humidity: 62,
    devices: [
      light('courtyard-light', 'Wall lamp'),
      { id: 'courtyard-cam', name: 'Gate camera', kind: 'camera', on: true, watts: 6 },
      { id: 'gate-lock', name: 'Street gate', kind: 'lock', on: true, watts: 2 },
    ],
  },
  {
    id: 'garage', name: 'Garage', floor: 0, areas: [[0, 7, 3.6, 4]], floorMat: 'roof',
    color: '#8d9096', temperature: 15, humidity: 58,
    devices: [
      light('garage-light', 'Strip light', 100),
      { id: 'garage-door', name: 'Roll-up shutter', kind: 'shutter', on: true, level: 0, watts: 0 },
    ],
  },
  {
    id: 'stairs', name: 'Entrance & stairs', floor: 0, areas: [[9, 7, 3, 4]], floorMat: 'granite',
    color: '#9aa0a8', temperature: 17, humidity: 55,
    devices: [
      light('stairs-light', 'Stair light'),
      { id: 'entrance-lock', name: 'Entrance door', kind: 'lock', on: true, watts: 2 },
      { id: 'stairs-motion', name: 'Motion sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },
  {
    id: 'entry-g', name: 'Entry', floor: 0, areas: [[6.6, 7, 2.4, 4]], floorMat: 'greyTiles',
    color: '#c8c8c8', temperature: 19, humidity: 50,
    devices: [
      light('entry-g-light'),
      { id: 'flat-g-lock', name: 'Flat door', kind: 'lock', on: true, watts: 2 },
      { id: 'freezer-temp', name: 'Chest freezer monitor', kind: 'sensor', on: true, watts: 90 },
      { id: 'wifi-router', name: 'Wi-Fi modem', kind: 'sensor', on: true, watts: 10 },
    ],
  },
  {
    id: 'kitchen-g', name: 'Kitchen', floor: 0, areas: [[3.6, 8.2, 3.0, 2.8]], floorMat: 'greyTiles',
    color: '#d6cfc4', temperature: 20, humidity: 52,
    devices: [
      light('kitchen-g-light'),
      { id: 'kitchen-g-gas', name: 'Gas / smoke sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },
  {
    id: 'living', name: 'Living room', floor: 0, areas: [[1.3, 3.8, 5.3, 3.2], [3.6, 7, 3.0, 1.2]], floorMat: 'greyTiles',
    color: '#d9d4cc', temperature: 21, humidity: 45,
    devices: [
      light('living-light'),
      light('partition-leds', 'Partition niche LEDs', 50),
      { id: 'living-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
      { id: 'living-tv', name: 'TV', kind: 'tv', on: false, watts: 110 },
    ],
  },
  {
    id: 'hall-g', name: 'Hallway to bedroom', floor: 0, areas: [[0, 3.8, 1.3, 3.2]], floorMat: 'greyTiles',
    color: '#c8c8c8', temperature: 19, humidity: 49,
    devices: [
      light('hall-g-light'),
      { id: 'hall-g-rad', name: 'Radiator', kind: 'radiator', on: true, level: 21, watts: 800 },
      { id: 'hall-g-shutter', name: 'Window shutters', kind: 'shutter', on: true, level: 70, watts: 0 },
    ],
  },
  {
    id: 'dining', name: 'Dining area', floor: 0, areas: [[4.2, 0, 5.4, 3.8], [6.6, 3.8, 3.0, 3.2], [9.6, 0, 2.4, 2.4]], floorMat: 'greyTiles',
    color: '#cfd6d8', temperature: 20, humidity: 47,
    devices: [
      light('dining-light'),
      { id: 'dining-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
      { id: 'dining-rad', name: 'Radiator', kind: 'radiator', on: true, level: 21, watts: 800 },
    ],
  },
  {
    id: 'bath-g', name: 'Bathroom', floor: 0, areas: [[9.6, 2.4, 2.4, 2.4]], floorMat: 'bathTiles',
    color: '#8c9096', temperature: 21, humidity: 66,
    devices: [light('bath-g-light', 'Light', 100)],
  },
  {
    id: 'wc-g', name: 'WC', floor: 0, areas: [[9.6, 4.8, 2.4, 2.2]], floorMat: 'bathTiles',
    color: '#7d8188', temperature: 20, humidity: 60,
    devices: [light('wc-g-light', 'Light', 100)],
  },
  {
    id: 'bedroom-g', name: 'Bedroom (wave wall)', floor: 0, areas: [[0, 0, 4.2, 3.8]], floorMat: 'greyTiles',
    color: '#e2dcd2', temperature: 20, humidity: 46,
    devices: [
      light('bedroom-g-light'),
      { id: 'bedroom-g-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 23, watts: 1100 },
    ],
  },

  // ── First floor ─────────────────────────────────────────────
  {
    id: 'landing', name: 'Landing', floor: 1, areas: [[9, 10, 3, 1]], floorMat: 'granite',
    color: '#9aa0a8', temperature: 17, humidity: 53,
    devices: [
      light('landing-light'),
      { id: 'flat-f-lock', name: 'Flat door', kind: 'lock', on: true, watts: 2 },
    ],
  },
  {
    id: 'entry-f', name: 'Entry hall', floor: 1, areas: [[7, 8.4, 2, 2.6]], floorMat: 'creamTiles',
    color: '#c8c8c8', temperature: 19, humidity: 50,
    devices: [light('entry-f-light')],
  },
  {
    id: 'wc', name: 'WC', floor: 1, areas: [[7, 7, 2, 1.4]], floorMat: 'slate',
    color: '#5f6165', temperature: 19, humidity: 60,
    devices: [light('wc-light', 'Light', 100)],
  },
  {
    id: 'salon', name: 'Salon & dining', floor: 1, areas: [[0, 4.7, 7, 6.3]], floorMat: 'creamTiles',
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
    id: 'kitchen-f', name: 'Kitchen', floor: 1, areas: [[7, 4.7, 3.5, 2.3]], floorMat: 'creamTiles',
    color: '#d6cfc4', temperature: 22, humidity: 55,
    devices: [
      light('kitchen-f-light'),
      { id: 'kitchen-gas', name: 'Gas / smoke sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },
  {
    id: 'corridor', name: 'Corridor', floor: 1, areas: [[10.5, 3.5, 1.5, 3.5], [4.5, 3.5, 6, 1.2]], floorMat: 'creamTiles',
    color: '#c8c8c8', temperature: 20, humidity: 50,
    devices: [
      light('corridor-light'),
      { id: 'corridor-rad', name: 'Radiator', kind: 'radiator', on: false, level: 20, watts: 700 },
    ],
  },
  {
    id: 'bathroom', name: 'Bathroom', floor: 1, areas: [[8.2, 0, 3.8, 3.5]], floorMat: 'bathTiles',
    color: '#8c9096', temperature: 22, humidity: 68,
    devices: [light('bathroom-light', 'Light', 100)],
  },
  {
    id: 'bedroom-1', name: 'Bedroom (balcony)', floor: 1, areas: [[0, 0, 4.5, 4.7]], floorMat: 'creamTiles',
    color: '#e2dcd2', temperature: 20, humidity: 46,
    devices: [
      light('bedroom-1-light'),
      light('bedroom-1-wall', 'Wall lamps', 40),
      { id: 'bedroom-1-shutter', name: 'Balcony shutter', kind: 'shutter', on: true, level: 100, watts: 0 },
    ],
  },
  {
    id: 'bedroom-2', name: 'Bedroom (charcoal wall)', floor: 1, areas: [[4.5, 0, 3.7, 3.5]], floorMat: 'creamTiles',
    color: '#4a4d52', temperature: 20, humidity: 47,
    devices: [
      light('bedroom-2-light'),
      { id: 'bedroom-2-rad', name: 'Radiator', kind: 'radiator', on: true, level: 20, watts: 800 },
    ],
  },
  {
    id: 'balcony', name: 'Balcony', floor: 1, areas: [[0, -1.5, 4.5, 1.5]], floorMat: 'creamTiles', outdoor: true,
    color: '#e9d9a6', temperature: 13, humidity: 63,
    devices: [light('balcony-light', 'Wall lamp')],
  },
]

/** Centre of a room's largest area — used for labels, markers and ceiling lights. */
export function roomCentre(r: Room): [number, number] {
  const a = [...r.areas].sort((p, q) => q[2] * q[3] - p[2] * p[3])[0]
  return [a[0] + a[2] / 2, a[1] + a[3] / 2]
}
