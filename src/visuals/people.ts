/**
 * Reusable people as SVG strings: one body, swappable outfits. Framework free, so the app, the film
 * and the deck draw the same cast. Drawn in a 200 × 220 box, feet off-frame, facing left or right.
 * `data-part` hooks: `head` (bob), `mouth` (opens with speech energy).
 */
export type Outfit = 'controller' | 'captain' | 'officer' | 'crew'
export type HairStyle = 'short' | 'side' | 'bun' | 'curly'

export interface Person {
  outfit: Outfit
  skin?: string
  hair?: string
  hairStyle?: HairStyle
  facing?: 'left' | 'right'
}

export const PERSON_BOX = { width: 200, height: 220 }

const INK = '#2f2a26'
const NAVY = '#2e3f5c'
const GOLD = '#e4b04a'

const SHIRT: Record<Outfit, string> = { controller: '#9cc9b0', captain: '#f7f4ee', officer: '#f7f4ee', crew: '#c9d6ec' }

/** Darkens a #rrggbb colour, for shade on the same material. */
function shade(hex: string, by: number): string {
  const n = Number.parseInt(hex.slice(1), 16)
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * (1 - by))))
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`
}

export function person({ outfit, skin = '#e2b08a', hair = INK, hairStyle = 'short', facing = 'right' }: Person): string {
  const f = facing === 'right' ? 1 : -1
  const shirt = SHIRT[outfit]
  const skinShade = shade(skin, 0.14)
  const look = 5 * f

  const body = `
    <path d="M14 220 V196 Q14 160 58 152 L142 152 Q186 160 186 196 V220 Z" fill="${shirt}"/>
    <path d="M14 220 V196 Q14 168 42 158 Q34 186 36 220 Z" fill="${shade(shirt, 0.06)}"/>`

  const neck = `
    <rect x="83" y="112" width="34" height="52" rx="15" fill="${skin}"/>
    <path d="M83 132 Q100 146 117 132 V142 Q100 156 83 142 Z" fill="${skinShade}"/>`

  const outfitTop = {
    controller: `
      <path d="M78 152 L100 170 L122 152 L114 150 L100 160 L86 150 Z" fill="${shade(shirt, 0.12)}"/>
      <path d="M90 158 Q86 190 92 204" stroke="${NAVY}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="84" y="200" width="18" height="16" rx="4" fill="#fff"/><rect x="88" y="205" width="10" height="3" rx="1.5" fill="${NAVY}"/>`,
    captain: uniform(4),
    officer: uniform(3),
    crew: `
      <path d="M80 150 Q100 176 120 150 L128 160 Q100 192 72 160 Z" fill="#e8907e"/>
      <path d="M100 168 l-12 22 l12 -6 l12 6 z" fill="#d97b69"/>`,
  }[outfit]

  const ears = `<circle cx="58" cy="94" r="10" fill="${skin}"/><circle cx="142" cy="94" r="10" fill="${skin}"/>`
  const face = `
    <ellipse cx="100" cy="88" rx="42" ry="46" fill="${skin}"/>
    <g transform="translate(${look} 0)">
      <circle cx="${84}" cy="${102}" r="7" fill="#f29a8a" opacity=".35"/><circle cx="${116}" cy="${102}" r="7" fill="#f29a8a" opacity=".35"/>
      <path d="M79 80 q6 -4 12 0 M109 80 q6 -4 12 0" stroke="${hair === INK ? INK : shade(hair, 0.3)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <ellipse cx="85" cy="91" rx="3.6" ry="4.4" fill="${INK}"/><ellipse cx="115" cy="91" rx="3.6" ry="4.4" fill="${INK}"/>
      <path d="M${100 + 2 * f} 96 q${3 * f} 6 ${-2 * f} 8" stroke="${skinShade}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M90 113 Q100 119 110 113" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <ellipse data-part="mouth" cx="100" cy="115" rx="7" ry="0" fill="#7a3b34"/>
    </g>`

  const hairShape = {
    short: `<path d="M57 92 Q52 38 100 36 Q148 38 143 92 Q138 66 120 58 Q96 66 66 62 Q58 74 57 92 Z" fill="${hair}"/>`,
    side: `<path d="M57 94 Q50 34 104 36 Q150 40 143 94 Q140 70 128 60 Q90 74 62 58 Q58 76 57 94 Z" fill="${hair}"/>`,
    bun: `<circle cx="100" cy="36" r="16" fill="${hair}"/><path d="M57 96 Q52 40 100 40 Q148 40 143 96 Q140 66 100 60 Q60 66 57 96 Z" fill="${hair}"/>`,
    curly: `<g fill="${hair}"><circle cx="70" cy="58" r="16"/><circle cx="90" cy="46" r="17"/><circle cx="112" cy="46" r="17"/><circle cx="131" cy="58" r="16"/><circle cx="61" cy="78" r="11"/><circle cx="140" cy="78" r="11"/></g>`,
  }[hairStyle]

  const cap = `
    <path d="M54 70 Q50 30 100 28 Q150 30 146 70 Z" fill="${NAVY}"/>
    <rect x="56" y="60" width="88" height="10" rx="3" fill="${GOLD}"/>
    <path d="M56 70 Q100 86 144 70 Q144 78 100 84 Q56 78 56 70 Z" fill="${INK}"/>
    <circle cx="100" cy="48" r="7" fill="${GOLD}"/>`

  const headwear = outfit === 'captain' ? cap : hairShape

  const near = facing === 'right' ? 142 : 58
  const headset =
    outfit === 'crew'
      ? ''
      : `
    ${outfit === 'captain' ? '' : `<path d="M56 96 Q54 36 100 34 Q146 36 144 96" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>`}
    <rect x="${near - 9}" y="82" width="18" height="28" rx="8" fill="${INK}"/>
    <path d="M${near} 106 Q${near} 126 ${100 + 14 * f} 120" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="${100 + 14 * f}" cy="120" r="4.5" fill="${INK}"/>`

  return `<g>${body}${outfitTop}${neck}<g data-part="head">${ears}${face}${headwear}${headset}</g></g>`

  function uniform(stripes: number): string {
    const bars = (x: number) =>
      Array.from({ length: stripes }, (_, i) => `<rect x="${x + 4 + i * 7}" y="160" width="3.6" height="12" rx="1" fill="${GOLD}"/>`).join('')
    return `
      <path d="M80 150 L100 176 L120 150 L112 148 L100 162 L88 148 Z" fill="#e4dfd6"/>
      <path d="M96 164 h8 l5 40 l-9 12 l-9 -12 z" fill="${NAVY}"/>
      <rect x="28" y="158" width="${8 + stripes * 7}" height="16" rx="4" fill="${NAVY}" transform="rotate(-8 40 166)"/>
      <g transform="rotate(-8 40 166)">${bars(28)}</g>
      <rect x="${172 - 8 - stripes * 7}" y="158" width="${8 + stripes * 7}" height="16" rx="4" fill="${NAVY}" transform="rotate(8 160 166)"/>
      <g transform="rotate(8 160 166)">${bars(172 - 8 - stripes * 7)}</g>`
  }
}
