/** A fully customizable, animated avatar. Every field is a small enum or a colour. */
export interface AvatarConfig {
  skin: string
  hairStyle: HairStyle
  hairColor: string
  eyes: Eyes
  brows: Brows
  mouth: Mouth
  facialHair: FacialHair
  accessory: Accessory
  outfit: Outfit
  outfitColor: string
  background: string
  blush: boolean
  motion: Motion
}

export type HairStyle = 'short' | 'buzz' | 'curly' | 'long' | 'bun' | 'mohawk' | 'wavy' | 'bob' | 'bald'
export type Eyes = 'round' | 'happy' | 'sleepy' | 'wink' | 'sparkle'
export type Brows = 'soft' | 'raised' | 'focused' | 'none'
export type Mouth = 'smile' | 'grin' | 'neutral' | 'open' | 'tongue'
export type FacialHair = 'none' | 'stubble' | 'mustache' | 'beard'
export type Accessory = 'none' | 'glasses' | 'sunglasses' | 'headphones' | 'cap' | 'earrings' | 'headband'
export type Outfit = 'hoodie' | 'tee' | 'collar' | 'jacket' | 'overalls'
export type Motion = 'breathe' | 'bounce' | 'wave' | 'float' | 'still'

export const OPTIONS = {
  skin: ['#f8d9c0', '#f1c27d', '#e0ac69', '#c68642', '#a0663a', '#8d5524', '#5c3a1e'],
  hairColor: ['#1f1a17', '#4a2f1b', '#7b4a24', '#b5793e', '#e2b25d', '#d9d4cc', '#a13d2d', '#4f7cff', '#e05b9a', '#3ccf91'],
  outfitColor: ['#4f7cff', '#3ccf91', '#ffb547', '#f45b8c', '#8f7bff', '#2fd3c7', '#ff7a59', '#2b2f3a', '#e8ecf3'],
  background: ['#dfe7ff', '#d7f5e9', '#ffefd2', '#ffdbe8', '#e7e1ff', '#d4f4f2', '#ffe1d6', '#2b3040', 'transparent'],
  hairStyle: ['short', 'buzz', 'curly', 'long', 'bun', 'mohawk', 'wavy', 'bob', 'bald'] as HairStyle[],
  eyes: ['round', 'happy', 'sleepy', 'wink', 'sparkle'] as Eyes[],
  brows: ['soft', 'raised', 'focused', 'none'] as Brows[],
  mouth: ['smile', 'grin', 'neutral', 'open', 'tongue'] as Mouth[],
  facialHair: ['none', 'stubble', 'mustache', 'beard'] as FacialHair[],
  accessory: ['none', 'glasses', 'sunglasses', 'headphones', 'cap', 'earrings', 'headband'] as Accessory[],
  outfit: ['hoodie', 'tee', 'collar', 'jacket', 'overalls'] as Outfit[],
  motion: ['breathe', 'bounce', 'wave', 'float', 'still'] as Motion[],
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Deterministic starter avatar for a member, so everyone looks different before customizing. */
export function defaultAvatar(seed: string): AvatarConfig {
  const h = hash(seed)
  const pick = <T,>(arr: readonly T[], shift: number) => arr[(h >>> shift) % arr.length]
  return {
    skin: pick(OPTIONS.skin, 0),
    hairStyle: pick(OPTIONS.hairStyle.filter((x) => x !== 'bald'), 3),
    hairColor: pick(OPTIONS.hairColor.slice(0, 7), 6),
    eyes: pick(['round', 'happy'] as Eyes[], 9),
    brows: 'soft',
    mouth: pick(['smile', 'grin'] as Mouth[], 11),
    facialHair: 'none',
    accessory: 'none',
    outfit: pick(OPTIONS.outfit, 13),
    outfitColor: pick(OPTIONS.outfitColor.slice(0, 7), 16),
    background: pick(OPTIONS.background.slice(0, 7), 19),
    blush: true,
    motion: 'breathe',
  }
}

export function randomAvatar(): AvatarConfig {
  const r = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]
  return {
    skin: r(OPTIONS.skin), hairStyle: r(OPTIONS.hairStyle), hairColor: r(OPTIONS.hairColor), eyes: r(OPTIONS.eyes),
    brows: r(OPTIONS.brows), mouth: r(OPTIONS.mouth), facialHair: Math.random() < 0.7 ? 'none' : r(OPTIONS.facialHair),
    accessory: Math.random() < 0.5 ? 'none' : r(OPTIONS.accessory), outfit: r(OPTIONS.outfit), outfitColor: r(OPTIONS.outfitColor),
    background: r(OPTIONS.background), blush: Math.random() < 0.6, motion: r(OPTIONS.motion),
  }
}
