import { useId } from 'react'
import type { AvatarConfig } from './types'

/** Shade a hex colour (negative = darker). */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const c = (v: number) => Math.max(0, Math.min(255, v + amt))
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`
}

/**
 * Animated SVG avatar. Motion and blinking are pure CSS (see .av-* in index.css);
 * `animated={false}` freezes it (used for tiny avatars in dense lists).
 */
export function AvatarSvg({ config: a, size = 96, animated = true, title }: { config: AvatarConfig; size?: number; animated?: boolean; title?: string }) {
  const u = useId().replace(/:/g, '')
  const clip = u
  const hairDark = shade(a.hairColor, -30)
  const skinDark = shade(a.skin, -28)
  const outfitDark = shade(a.outfitColor, -35)
  // gradient fills give the flat shapes a soft, lit, slightly 3D look
  const faceFill = `url(#f${u})`
  const hairFill = `url(#h${u})`
  const outfitFill = `url(#o${u})`
  const bgFill = `url(#b${u})`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={`av${animated ? ` av-motion-${a.motion}` : ''}`}
      role="img"
      aria-label={title ?? 'avatar'}
    >
      <defs>
        <clipPath id={`c${clip}`}><circle cx="60" cy="60" r="60" /></clipPath>
        <radialGradient id={`f${u}`} cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor={shade(a.skin, 26)} />
          <stop offset="55%" stopColor={a.skin} />
          <stop offset="100%" stopColor={shade(a.skin, -34)} />
        </radialGradient>
        <linearGradient id={`h${u}`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={shade(a.hairColor, 38)} />
          <stop offset="45%" stopColor={a.hairColor} />
          <stop offset="100%" stopColor={shade(a.hairColor, -32)} />
        </linearGradient>
        <linearGradient id={`o${u}`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor={shade(a.outfitColor, 30)} />
          <stop offset="60%" stopColor={a.outfitColor} />
          <stop offset="100%" stopColor={shade(a.outfitColor, -40)} />
        </linearGradient>
        <radialGradient id={`b${u}`} cx="32%" cy="24%" r="90%">
          <stop offset="0%" stopColor={a.background === 'transparent' ? 'transparent' : shade(a.background.startsWith('#') ? a.background : '#888888', 30)} />
          <stop offset="60%" stopColor={a.background} />
          <stop offset="100%" stopColor={a.background === 'transparent' ? 'transparent' : shade(a.background.startsWith('#') ? a.background : '#888888', -38)} />
        </radialGradient>
        <radialGradient id={`s${u}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`r${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#fff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#c${clip})`}>
        {a.background !== 'transparent' && (
          <>
            <circle cx="60" cy="60" r="60" fill={bgFill} />
            {/* glossy highlight on the background sphere */}
            <ellipse cx="38" cy="26" rx="30" ry="18" fill={`url(#s${u})`} opacity="0.55" />
          </>
        )}
        {/* soft contact shadow behind the figure */}
        <ellipse cx="60" cy="116" rx="46" ry="10" fill="#000" opacity="0.18" />
        <g className="av-body">
          {/* back hair (long styles fall behind the shoulders) */}
          {(a.hairStyle === 'long' || a.hairStyle === 'wavy') && (
            <path d={a.hairStyle === 'long' ? 'M30 50 Q28 98 40 108 L80 108 Q92 98 90 50 Z' : 'M31 52 Q24 80 34 96 Q40 100 44 94 L76 94 Q80 100 86 96 Q96 80 89 52 Z'} fill={hairDark} />
          )}
          {/* outfit */}
          <Outfit kind={a.outfit} color={outfitFill} dark={outfitDark} skin={a.skin} />
          {/* neck + shadow under the chin */}
          <path d="M51 76 L51 88 Q60 94 69 88 L69 76 Z" fill={skinDark} />
          <ellipse cx="60" cy="80" rx="13" ry="5" fill="#000" opacity="0.18" />
          {/* waving hand */}
          {a.motion === 'wave' && animated && (
            <g className="av-hand">
              <rect x="94" y="72" width="7" height="26" rx="3.5" fill={a.outfitColor} />
              <circle cx="97.5" cy="69" r="7" fill={a.skin} />
            </g>
          )}
          <g className="av-head">
            {/* ears */}
            <ellipse cx="33.5" cy="56" rx="5" ry="7" fill={faceFill} />
            <ellipse cx="86.5" cy="56" rx="5" ry="7" fill={faceFill} />
            {a.accessory === 'earrings' && (
              <>
                <circle cx="33" cy="65" r="2.4" fill="#ffd34d" />
                <circle cx="87" cy="65" r="2.4" fill="#ffd34d" />
              </>
            )}
            {/* face */}
            <ellipse cx="60" cy="53" rx="26" ry="29" fill={faceFill} />
            {/* soft specular highlight on the forehead / cheek */}
            <ellipse cx="50" cy="40" rx="11" ry="7" fill={`url(#s${u})`} opacity="0.7" />
            {a.facialHair === 'stubble' && <path d="M38 62 Q60 92 82 62 Q80 80 60 82 Q40 80 38 62 Z" fill={shade(a.hairColor, 0)} opacity="0.22" />}
            {a.facialHair === 'beard' && <path d="M36 56 Q36 86 60 88 Q84 86 84 56 Q80 70 72 71 Q60 66 48 71 Q40 70 36 56 Z" fill={hairFill} />}
            {a.blush && (
              <>
                <ellipse cx="44" cy="63" rx="5.5" ry="3.2" fill="#ff7a8a" opacity="0.35" />
                <ellipse cx="76" cy="63" rx="5.5" ry="3.2" fill="#ff7a8a" opacity="0.35" />
              </>
            )}
            <Eyes kind={a.eyes} />
            <Brows kind={a.brows} color={hairDark} />
            <Mouth kind={a.mouth} />
            {a.facialHair === 'mustache' && <path d="M48 66 Q54 61 60 65 Q66 61 72 66 Q66 69 60 67 Q54 69 48 66 Z" fill={a.hairColor} />}
            <Hair kind={a.hairStyle} color={hairFill} dark={hairDark} />
            {/* sheen across the top of the hair */}
            {a.hairStyle !== 'bald' && <path d="M44 27 Q58 20 74 26" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.28" />}
            <Accessory kind={a.accessory} color={a.outfitColor} />
          </g>
        </g>
      </g>
      {/* glass rim: light from the top, shade at the bottom */}
      <circle cx="60" cy="60" r="58.5" fill="none" stroke={`url(#r${u})`} strokeWidth="3" />
    </svg>
  )
}

function Outfit({ kind, color, dark, skin }: { kind: AvatarConfig['outfit']; color: string; dark: string; skin: string }) {
  const torso = 'M18 120 Q20 92 44 86 Q60 92 76 86 Q100 92 102 120 Z'
  switch (kind) {
    case 'hoodie':
      return (
        <g>
          <path d="M34 92 Q60 70 86 92 Q60 84 34 92 Z" fill={dark} />
          <path d={torso} fill={color} />
          <path d="M44 86 Q60 100 76 86" fill="none" stroke={dark} strokeWidth="3" />
          <line x1="54" y1="94" x2="53" y2="106" stroke={dark} strokeWidth="2" strokeLinecap="round" />
          <line x1="66" y1="94" x2="67" y2="106" stroke={dark} strokeWidth="2" strokeLinecap="round" />
        </g>
      )
    case 'tee':
      return (
        <g>
          <path d={torso} fill={color} />
          <path d="M48 87 Q60 97 72 87" fill={skin} />
        </g>
      )
    case 'collar':
      return (
        <g>
          <path d={torso} fill={color} />
          <path d="M46 86 L56 100 L60 92 L64 100 L74 86 Q60 92 46 86 Z" fill="#f4f6fa" />
          <line x1="60" y1="96" x2="60" y2="120" stroke={dark} strokeWidth="1.5" />
          <circle cx="60" cy="106" r="1.4" fill={dark} />
          <circle cx="60" cy="114" r="1.4" fill={dark} />
        </g>
      )
    case 'jacket':
      return (
        <g>
          <path d={torso} fill={color} />
          <path d="M48 87 L60 120 L72 87 Q60 94 48 87 Z" fill="#f4f6fa" />
          <path d="M48 87 L56 110 L44 120" fill="none" stroke={dark} strokeWidth="2.5" />
          <path d="M72 87 L64 110 L76 120" fill="none" stroke={dark} strokeWidth="2.5" />
        </g>
      )
    case 'overalls':
      return (
        <g>
          <path d={torso} fill="#f4f6fa" />
          <path d="M40 120 L42 100 L78 100 L80 120 Z" fill={color} />
          <rect x="44" y="88" width="5" height="14" fill={color} />
          <rect x="71" y="88" width="5" height="14" fill={color} />
          <circle cx="46.5" cy="100" r="2" fill={dark} />
          <circle cx="73.5" cy="100" r="2" fill={dark} />
        </g>
      )
  }
}

function Eyes({ kind }: { kind: AvatarConfig['eyes'] }) {
  const ink = '#1e1b24'
  switch (kind) {
    case 'happy':
      return (
        <g className="av-eyes">
          <path d="M43 52 Q48 46 53 52" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <path d="M67 52 Q72 46 77 52" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    case 'sleepy':
      return (
        <g className="av-eyes">
          <path d="M43 52 Q48 56 53 52" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <path d="M67 52 Q72 56 77 52" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    case 'wink':
      return (
        <g className="av-eyes">
          <ellipse cx="48" cy="51" rx="3.6" ry="4.4" fill={ink} />
          <circle cx="49.2" cy="49.6" r="1.2" fill="#fff" />
          <path d="M67 52 Q72 47 77 52" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    case 'sparkle':
      return (
        <g className="av-eyes">
          {[48, 72].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="51" rx="5" ry="5.8" fill={ink} />
              <circle cx={x + 1.8} cy="49" r="1.9" fill="#fff" />
              <circle cx={x - 1.6} cy="53.4" r="1" fill="#fff" />
            </g>
          ))}
        </g>
      )
    default:
      return (
        <g className="av-eyes">
          {[48, 72].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="51" rx="3.6" ry="4.4" fill={ink} />
              <circle cx={x + 1.2} cy="49.6" r="1.2" fill="#fff" />
            </g>
          ))}
        </g>
      )
  }
}

function Brows({ kind, color }: { kind: AvatarConfig['brows']; color: string }) {
  if (kind === 'none') return null
  const d =
    kind === 'raised' ? ['M41 41 Q48 36 54 40', 'M66 40 Q72 36 79 41']
      : kind === 'focused' ? ['M42 42 L54 44', 'M66 44 L78 42']
        : ['M42 43 Q48 40 54 42', 'M66 42 Q72 40 78 43']
  return (
    <g>
      {d.map((p) => <path key={p} d={p} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" />)}
    </g>
  )
}

function Mouth({ kind }: { kind: AvatarConfig['mouth'] }) {
  const ink = '#5a2430'
  switch (kind) {
    case 'grin':
      return (
        <g>
          <path d="M48 65 Q60 80 72 65 Z" fill={ink} />
          <path d="M50 66 L70 66 L68 69 L52 69 Z" fill="#fff" />
        </g>
      )
    case 'neutral':
      return <path d="M52 69 L68 69" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
    case 'open':
      return <ellipse cx="60" cy="70" rx="5" ry="6" fill={ink} />
    case 'tongue':
      return (
        <g>
          <path d="M49 66 Q60 77 71 66 Z" fill={ink} />
          <path d="M55 70 Q60 80 65 70 Z" fill="#ff6f8a" />
        </g>
      )
    default:
      return <path d="M49 66 Q60 76 71 66" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
  }
}

function Hair({ kind, color, dark }: { kind: AvatarConfig['hairStyle']; color: string; dark: string }) {
  switch (kind) {
    case 'bald':
      return <ellipse cx="52" cy="32" rx="8" ry="4" fill="#fff" opacity="0.25" />
    case 'buzz':
      return <path d="M35 46 Q36 22 60 22 Q84 22 85 46 Q78 34 60 33 Q42 34 35 46 Z" fill={color} opacity="0.85" />
    case 'curly':
      return (
        <g fill={color}>
          {[[38, 38], [46, 28], [57, 24], [68, 25], [78, 31], [84, 42], [34, 48], [50, 33], [64, 32]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="9" />
          ))}
        </g>
      )
    case 'long':
      return <path d="M32 54 Q30 22 60 20 Q90 22 88 54 Q84 36 70 32 Q58 42 40 38 Q34 44 32 54 Z" fill={color} />
    case 'bun':
      return (
        <g fill={color}>
          <circle cx="60" cy="16" r="10" />
          <path d="M33 48 Q32 22 60 22 Q88 22 87 48 Q80 32 60 31 Q40 32 33 48 Z" />
        </g>
      )
    case 'mohawk':
      return (
        <g>
          <path d="M52 34 Q50 8 60 6 Q70 8 68 34 Z" fill={color} />
          <path d="M36 46 Q38 30 52 28 L52 34 Q42 36 36 46 Z M84 46 Q82 30 68 28 L68 34 Q78 36 84 46 Z" fill={dark} opacity="0.5" />
        </g>
      )
    case 'wavy':
      return <path d="M31 54 Q28 24 60 20 Q92 24 89 54 Q84 40 76 42 Q72 30 62 36 Q52 28 46 40 Q36 38 31 54 Z" fill={color} />
    case 'bob':
      return <path d="M30 64 Q26 22 60 20 Q94 22 90 64 L84 64 Q86 40 72 34 Q60 42 46 36 Q34 42 36 64 Z" fill={color} />
    default:
      return <path d="M34 48 Q32 22 60 21 Q86 22 86 46 Q80 32 66 31 Q60 38 48 34 Q38 38 34 48 Z" fill={color} />
  }
}

function Accessory({ kind, color }: { kind: AvatarConfig['accessory']; color: string }) {
  switch (kind) {
    case 'glasses':
      return (
        <g fill="none" stroke="#1e1b24" strokeWidth="2.2">
          <circle cx="48" cy="51" r="8" />
          <circle cx="72" cy="51" r="8" />
          <path d="M56 51 Q60 48 64 51 M40 50 L34 48 M80 50 L86 48" />
        </g>
      )
    case 'sunglasses':
      return (
        <g>
          <rect x="38" y="45" width="19" height="12" rx="5" fill="#141419" />
          <rect x="63" y="45" width="19" height="12" rx="5" fill="#141419" />
          <path d="M57 50 L63 50" stroke="#141419" strokeWidth="2.5" />
          <path d="M41 48 L47 48" stroke="#fff" strokeWidth="1.5" opacity="0.5" />
        </g>
      )
    case 'headphones':
      return (
        <g>
          <path d="M30 54 Q30 12 60 12 Q90 12 90 54" fill="none" stroke="#2b2f3a" strokeWidth="5" />
          <rect x="24" y="48" width="11" height="18" rx="5" fill={color} />
          <rect x="85" y="48" width="11" height="18" rx="5" fill={color} />
        </g>
      )
    case 'cap':
      return (
        <g>
          <path d="M33 40 Q34 16 60 16 Q86 16 87 40 Z" fill={color} />
          <path d="M60 36 Q86 34 100 42 Q86 44 60 42 Z" fill={shade(color, -40)} />
          <circle cx="60" cy="17" r="2.5" fill={shade(color, -40)} />
        </g>
      )
    case 'headband':
      return <path d="M33 40 Q60 26 87 40 L86 45 Q60 32 34 45 Z" fill={color} />
    default:
      return null
  }
}
