import { DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, type Material, type Texture } from 'three'
import * as T from './textures'

/**
 * Shared materials. `userData.tex` is the world size (metres) covered by one repeat
 * of the material's texture; <Box> uses it to scale UVs so tiles stay true to size.
 */
function std(color: string, opts: Partial<{ map: Texture; tex: number; rough: number; metal: number }> = {}) {
  const m = new MeshStandardMaterial({
    color: opts.map ? '#ffffff' : color,
    map: opts.map ?? null,
    roughness: opts.rough ?? 0.85,
    metalness: opts.metal ?? 0,
  })
  if (opts.map) m.color.set(color)
  m.userData.tex = opts.tex ?? 1
  return m
}

let lib: ReturnType<typeof build> | null = null

function build() {
  const W = T.worldSize
  return {
    paint: std('#f4f3ef', { rough: 0.95 }),
    ceilingCove: std('#ffffff', { rough: 0.9 }),
    stone: std('#ffffff', { map: T.stoneCladding(), tex: W.stone }),
    stucco: std('#ffffff', { map: T.stucco(), tex: W.stucco }),
    wave: std('#ffffff', { map: T.waveWall(), tex: W.wave }),
    charcoal: std('#33363a', { rough: 0.9 }),
    balconyYellow: std('#e9d9a6', { rough: 0.9 }),
    slate: std('#ffffff', { map: T.slate(), tex: W.slate, rough: 0.4 }),
    bathTiles: std('#ffffff', { map: T.bathTiles(), tex: W.bathTiles, rough: 0.35 }),
    kitchenTiles: std('#ffffff', { map: T.kitchenTiles(), tex: W.kitchenTiles, rough: 0.3 }),
    granite: std('#ffffff', { map: T.granite(), tex: W.granite, rough: 0.18 }),
    courtyard: std('#ffffff', { map: T.courtyardTiles(), tex: W.courtyard, rough: 0.6 }),
    greyTiles: std('#ffffff', { map: T.greyTiles(), tex: W.greyTiles, rough: 0.35 }),
    creamTiles: std('#ffffff', { map: T.creamDiagonalTiles(), tex: W.creamTiles, rough: 0.4 }),
    mosaic: std('#ffffff', { map: T.mosaic(), tex: W.mosaic, rough: 0.5 }),
    walnut: std('#ffffff', { map: T.walnut(), tex: W.wood, rough: 0.55 }),
    pine: std('#ffffff', { map: T.pine(), tex: W.wood, rough: 0.5 }),
    mahogany: std('#ffffff', { map: T.mahogany(), tex: W.wood, rough: 0.45 }),
    oak: std('#ffffff', { map: T.oak(), tex: W.wood, rough: 0.6 }),
    whiteGloss: std('#f6f6f4', { rough: 0.2 }),
    whiteMatte: std('#efefec', { rough: 0.7 }),
    blackCounter: std('#1c1d1f', { rough: 0.25 }),
    greyCounter: std('#5b5753', { rough: 0.3 }),
    steel: std('#c3c7cc', { rough: 0.3, metal: 0.8 }),
    darkSteel: std('#3a3d41', { rough: 0.4, metal: 0.6 }),
    blackMetal: std('#1e2022', { rough: 0.5, metal: 0.4 }),
    pvc: std('#f7f7f5', { rough: 0.4 }),
    shutter: std('#e9eaec', { rough: 0.5, metal: 0.2 }),
    porcelain: std('#fbfbfb', { rough: 0.15 }),
    fabricGrey: std('#ffffff', { map: T.fabric('#7a7671'), rough: 1 }),
    fabricBeige: std('#ffffff', { map: T.fabric('#d9d0c1'), rough: 1 }),
    fabricBlue: std('#ffffff', { map: T.fabric('#3e4f7a'), rough: 1 }),
    fabricRed: std('#ffffff', { map: T.fabric('#8a2f35'), rough: 1 }),
    mattress: std('#d7d3cf', { rough: 1 }),
    pillow: std('#c9b9b0', { rough: 1 }),
    screen: std('#0d0e10', { rough: 0.15, metal: 0.3 }),
    roof: std('#d8d4cb', { rough: 0.95 }),
    rug: std('#7d2a2a', { rough: 1 }),
    plantGreen: std('#3e6b3a', { rough: 0.9 }),
    tileRoofRed: std('#b4533a', { rough: 0.8 }),
    glass: new MeshPhysicalMaterial({ color: '#cfe3ee', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, side: DoubleSide }),
    frosted: new MeshPhysicalMaterial({ color: '#e6edf0', transparent: true, opacity: 0.55, roughness: 0.6, side: DoubleSide }),
    mirror: std('#dfe6ea', { rough: 0.05, metal: 1 }),
    glow: new MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffd27a', emissiveIntensity: 2 }),
  }
}

export type MatName = keyof ReturnType<typeof build>

export function M(): ReturnType<typeof build> {
  if (!lib) lib = build()
  return lib
}

export function mat(name: MatName): Material {
  return M()[name]
}
