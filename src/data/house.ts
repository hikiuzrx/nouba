/**
 * House model derived from the walkthrough video (IMG_6399.MOV).
 *
 * Observed in the footage:
 *  - Ground level: tiled courtyard (diamond terrazzo pattern), metal entrance door,
 *    terrazzo staircase, living room (sofa + TV + AC), dining / storage room,
 *    bedroom with sliding wardrobe.
 *  - Upper floor: wooden security door, salon with built-in bookshelves, kitchen,
 *    corridor, WC (grey stone tiles), bathroom with glass shower, two bedrooms,
 *    one with a sliding door onto a balcony.
 *
 * Dimensions are estimates in metres (x = width, z = depth). Adjust them here once
 * real measurements are available — the 3D scene and dashboards read from this file.
 */

export type DeviceKind = 'light' | 'ac' | 'radiator' | 'tv' | 'lock' | 'shutter' | 'sensor' | 'camera'

export interface Device {
  id: string
  name: string
  kind: DeviceKind
  /** on/off (lights, ac, tv, radiator), locked (lock), open (shutter) */
  on: boolean
  /** 0-100: brightness, shutter position, or target temperature for ac/radiator */
  level?: number
  /** nominal power draw in watts when on */
  watts: number
}

export interface Room {
  id: string
  name: string
  floor: number
  /** footprint: x/z of the room's min corner, w/d its size (metres) */
  x: number
  z: number
  w: number
  d: number
  outdoor?: boolean
  color: string
  temperature: number
  humidity: number
  devices: Device[]
}

export interface Floor {
  level: number
  name: string
  elevation: number
  height: number
}

export const FLOORS: Floor[] = [
  { level: 0, name: 'Ground floor', elevation: 0, height: 3 },
  { level: 1, name: 'First floor', elevation: 3.2, height: 2.9 },
]

const light = (id: string, name = 'Ceiling spots', level = 80): Device => ({
  id, name, kind: 'light', on: false, level, watts: 40,
})

export const ROOMS: Room[] = [
  // ── Ground floor ────────────────────────────────────────────
  {
    id: 'courtyard', name: 'Courtyard', floor: 0, x: 0, z: 10, w: 12, d: 5, outdoor: true,
    color: '#b9bcc2', temperature: 14, humidity: 62,
    devices: [
      light('courtyard-light', 'Wall lamp'),
      { id: 'courtyard-cam', name: 'Gate camera', kind: 'camera', on: true, watts: 6 },
      { id: 'gate-lock', name: 'Entrance gate', kind: 'lock', on: true, watts: 2 },
    ],
  },
  {
    id: 'stairs', name: 'Entrance & stairs', floor: 0, x: 9, z: 6, w: 3, d: 4,
    color: '#9aa0a8', temperature: 17, humidity: 55,
    devices: [
      light('stairs-light', 'Stair light'),
      { id: 'stairs-motion', name: 'Motion sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },
  {
    id: 'living', name: 'Living room', floor: 0, x: 0, z: 4, w: 6, d: 6,
    color: '#d9d4cc', temperature: 21, humidity: 45,
    devices: [
      light('living-light'),
      { id: 'living-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
      { id: 'living-tv', name: 'TV', kind: 'tv', on: false, watts: 110 },
      { id: 'living-rad', name: 'Radiator', kind: 'radiator', on: true, level: 21, watts: 800 },
      { id: 'living-shutter', name: 'Window shutter', kind: 'shutter', on: true, level: 70, watts: 0 },
    ],
  },
  {
    id: 'dining', name: 'Dining & storage', floor: 0, x: 6, z: 0, w: 6, d: 6,
    color: '#cfd6d8', temperature: 19, humidity: 48,
    devices: [
      light('dining-light'),
      { id: 'dining-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
    ],
  },
  {
    id: 'bedroom-g', name: 'Guest bedroom', floor: 0, x: 0, z: 0, w: 6, d: 4,
    color: '#e2dcd2', temperature: 20, humidity: 47,
    devices: [
      light('bedroom-g-light'),
      { id: 'bedroom-g-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 23, watts: 1100 },
    ],
  },
  {
    id: 'hall-g', name: 'Hallway', floor: 0, x: 6, z: 6, w: 3, d: 4,
    color: '#c8c8c8', temperature: 19, humidity: 50,
    devices: [light('hall-g-light')],
  },

  // ── First floor ─────────────────────────────────────────────
  {
    id: 'landing', name: 'Landing & entry', floor: 1, x: 9, z: 6, w: 3, d: 4,
    color: '#9aa0a8', temperature: 18, humidity: 52,
    devices: [
      light('landing-light'),
      { id: 'front-door', name: 'Security door', kind: 'lock', on: true, watts: 2 },
    ],
  },
  {
    id: 'salon', name: 'Salon & library', floor: 1, x: 0, z: 5, w: 6, d: 5,
    color: '#ddd6ca', temperature: 21, humidity: 44,
    devices: [
      light('salon-light'),
      light('salon-shelf', 'Shelf LEDs', 50),
      { id: 'salon-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1200 },
    ],
  },
  {
    id: 'kitchen', name: 'Kitchen', floor: 1, x: 6, z: 6, w: 3, d: 4,
    color: '#d6cfc4', temperature: 22, humidity: 55,
    devices: [
      light('kitchen-light'),
      { id: 'kitchen-smoke', name: 'Smoke / gas sensor', kind: 'sensor', on: true, watts: 1 },
    ],
  },
  {
    id: 'corridor', name: 'Corridor', floor: 1, x: 6, z: 3, w: 2, d: 3,
    color: '#c8c8c8', temperature: 20, humidity: 50,
    devices: [light('corridor-light')],
  },
  {
    id: 'wc', name: 'WC', floor: 1, x: 8, z: 3, w: 2, d: 3,
    color: '#7d8188', temperature: 19, humidity: 60,
    devices: [light('wc-light', 'Light', 100)],
  },
  {
    id: 'bathroom', name: 'Bathroom', floor: 1, x: 10, z: 3, w: 2, d: 3,
    color: '#8c9096', temperature: 22, humidity: 68,
    devices: [
      light('bathroom-light', 'Light', 100),
      { id: 'bathroom-rad', name: 'Towel radiator', kind: 'radiator', on: false, level: 24, watts: 500 },
    ],
  },
  {
    id: 'bedroom-1', name: 'Master bedroom', floor: 1, x: 0, z: 0, w: 6, d: 5,
    color: '#e2dcd2', temperature: 20, humidity: 46,
    devices: [
      light('bedroom-1-light'),
      { id: 'bedroom-1-ac', name: 'Air conditioner', kind: 'ac', on: false, level: 22, watts: 1100 },
      { id: 'bedroom-1-shutter', name: 'Balcony shutter', kind: 'shutter', on: true, level: 100, watts: 0 },
    ],
  },
  {
    id: 'bedroom-2', name: 'Bedroom 2', floor: 1, x: 6, z: 0, w: 6, d: 3,
    color: '#e6e0d6', temperature: 20, humidity: 47,
    devices: [
      light('bedroom-2-light'),
      { id: 'bedroom-2-rad', name: 'Radiator', kind: 'radiator', on: true, level: 20, watts: 800 },
    ],
  },
  {
    id: 'balcony', name: 'Balcony', floor: 1, x: 0, z: -2, w: 6, d: 2, outdoor: true,
    color: '#b9bcc2', temperature: 13, humidity: 63,
    devices: [light('balcony-light', 'Wall lamp')],
  },
]
