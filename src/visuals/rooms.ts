/**
 * The two rooms the conversation happens between: the control tower cab and the cockpit. Each is a
 * 460 × 400 SVG fragment, coloured from the lighting tokens so day, golden hour and night carry over.
 * A person sits in `SEAT` behind the desk, which is drawn last by `towerDesk` and
 * `cockpitPanel` so it overlaps them.
 */
export const SEAT = { x: 120, y: 92, width: 220, height: 242 }

const sky = (id: string) => `
  <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="var(--sky-1)"/><stop offset="1" stop-color="var(--sky-2)"/>
  </linearGradient>`

export function towerRoom(id = 'tw'): string {
  return `
  <defs>${sky(`${id}-sky`)}<clipPath id="${id}-clip"><rect width="460" height="400" rx="34"/></clipPath></defs>
  <g clip-path="url(#${id}-clip)">
    <rect width="460" height="400" fill="var(--tower-1)"/>
    <path d="M0 40 L460 40 L430 230 L30 230 Z" fill="url(#${id}-sky)"/>
    <circle cx="370" cy="96" r="22" fill="var(--sun)"/>
    <g class="drift" style="opacity:calc(0.7 - var(--lamps) * 0.55)"><ellipse cx="150" cy="92" rx="34" ry="9" fill="#fff"/><ellipse cx="168" cy="84" rx="20" ry="9" fill="#fff"/></g>
    <path d="M30 206 L430 206 L434 230 L26 230 Z" fill="var(--ground-1)"/>
    <path d="M60 216 L400 212" stroke="var(--tarmac)" stroke-width="7" stroke-linecap="round"/>
    <g stroke="var(--tower-2)" stroke-width="10"><path d="M128 40 L120 230"/><path d="M230 40 V230"/><path d="M332 40 L340 230"/></g>
    <path d="M0 40 L460 40 L430 230 L30 230 Z" fill="none" stroke="var(--tower-2)" stroke-width="12" stroke-linejoin="round"/>
    <rect y="0" width="460" height="40" fill="var(--tower-2)"/>
    <g opacity=".85"><path d="M300 150 l14 -3 l1.6 2.4 l-14 4.6 z" fill="var(--plane)"/></g>
  </g>`
}

export function towerDesk(id = 'tw'): string {
  return `
  <g clip-path="url(#${id}-clip)">
    <path d="M-10 330 Q230 300 470 330 V410 H-10 Z" fill="var(--tower-2)"/>
    <g transform="translate(46 318)">
      <rect width="96" height="62" rx="14" fill="var(--frame)" opacity=".9"/>
      <circle cx="48" cy="31" r="24" fill="none" stroke="#7fd6a4" stroke-width="1.6" opacity=".7"/>
      <circle cx="48" cy="31" r="13" fill="none" stroke="#7fd6a4" stroke-width="1.4" opacity=".5"/>
      <path d="M48 31 L68 18" stroke="#7fd6a4" stroke-width="2" stroke-linecap="round"/>
      <circle cx="62" cy="40" r="2.6" fill="#7fd6a4"/><circle cx="34" cy="22" r="2.6" fill="#ffd27a"/>
    </g>
    <g transform="translate(330 330)">
      <rect width="86" height="14" rx="4" fill="#fff6e3"/><rect x="6" y="5" width="34" height="4" rx="2" fill="var(--muted)"/>
      <rect y="18" width="86" height="14" rx="4" fill="#e6f2ff"/><rect x="6" y="23" width="44" height="4" rx="2" fill="var(--muted)"/>
      <rect y="36" width="86" height="14" rx="4" fill="#fff6e3"/><rect x="6" y="41" width="28" height="4" rx="2" fill="var(--muted)"/>
    </g>
  </g>`
}

export function cockpitRoom(id = 'ck'): string {
  return `
  <defs>${sky(`${id}-sky`)}<clipPath id="${id}-clip"><rect width="460" height="400" rx="34"/></clipPath></defs>
  <g clip-path="url(#${id}-clip)">
    <rect width="460" height="400" fill="var(--cockpit-1)"/>
    <path d="M40 70 Q60 40 110 36 L214 30 L214 220 L60 224 Q36 222 36 196 Z" fill="url(#${id}-sky)"/>
    <path d="M246 30 L350 36 Q400 40 420 70 L424 196 Q424 222 400 224 L246 220 Z" fill="url(#${id}-sky)"/>
    <circle cx="120" cy="90" r="20" fill="var(--sun)"/>
    <g class="drift" style="opacity:calc(0.7 - var(--lamps) * 0.55)"><ellipse cx="330" cy="100" rx="30" ry="8" fill="#fff"/><ellipse cx="346" cy="93" rx="17" ry="8" fill="#fff"/></g>
    <path d="M36 186 L214 182 L214 222 L60 224 Q36 222 36 196 Z" fill="var(--ground-1)"/>
    <path d="M246 182 L424 186 L424 196 Q424 222 400 224 L246 222 Z" fill="var(--ground-1)"/>
    <path d="M150 222 L200 184 L214 184 L214 222 Z M246 222 L246 184 L262 184 L312 222 Z" fill="var(--tarmac)"/>
    <rect x="214" y="20" width="32" height="220" fill="var(--cockpit-2)"/>
  </g>`
}

export function cockpitPanel(id = 'ck'): string {
  return `
  <g clip-path="url(#${id}-clip)">
    <path d="M-10 320 Q230 292 470 320 V410 H-10 Z" fill="var(--cockpit-2)"/>
    <g transform="translate(40 322)">
      <rect width="74" height="54" rx="12" fill="var(--frame)" opacity=".9"/>
      <path d="M10 30 H64" stroke="#8ec5ff" stroke-width="2" opacity=".7"/><path d="M14 14 Q37 46 60 14" stroke="#ffd27a" stroke-width="2" fill="none" opacity=".8"/>
    </g>
    <g transform="translate(346 322)">
      <rect width="74" height="54" rx="12" fill="var(--frame)" opacity=".9"/>
      <circle cx="37" cy="27" r="16" fill="none" stroke="#8ec5ff" stroke-width="1.6" opacity=".7"/><path d="M37 27 L48 18" stroke="#ffd27a" stroke-width="2" stroke-linecap="round"/>
    </g>
  </g>`
}
