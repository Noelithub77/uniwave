/**
 * The comic panels, drawn as fine-line SVG strings. Colours come from the light tokens in
 * `lights.css`, so one drawing serves day, golden hour and night. Moving parts carry `data-part`
 * for GSAP. Framework free: the app, the film and the deck all render these.
 */

const PLANE = 'M0 -12L3 -4L14 1V4L3 2L2 9L6 12V14L0 12L-6 14V12L-2 9L-3 2L-14 4V1L-3 -4Z'

/** Shared gradients and glow filter, namespaced so several drawings can live on one page. */
function defs(id: string): string {
  return `<defs>
<linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
<linearGradient id="${id}-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ground-1)"/><stop offset="1" style="stop-color:var(--ground-2)"/></linearGradient>
<radialGradient id="${id}-sun"><stop offset="0" style="stop-color:var(--sun);stop-opacity:var(--glow)"/><stop offset="1" style="stop-color:var(--sun);stop-opacity:0"/></radialGradient>
<filter id="${id}-soft"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="${id}-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`
}

const lamp = (id: string, x: number, y: number, r = 1.3, color = '#FFF6D8') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" filter="url(#${id}-glow)"/>`

const svg = (w: number, h: number, body: string) =>
  `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`

/** Looking out of the tower cab: sky, the field, the distant runway, the window frames. */
export function tower(id = 'tw'): string {
  const lamps = Array.from({ length: 8 }, (_, i) => lamp(id, 40 + i * 19, 111 - i * 1.5)).join('')
  return svg(
    200,
    150,
    `${defs(id)}
<rect width="200" height="150" fill="url(#${id}-sky)"/>
<circle cx="150" cy="70" r="52" fill="url(#${id}-sun)"/>
<g class="drift" style="opacity:calc(0.55 - var(--lamps) * 0.45)"><ellipse cx="60" cy="44" rx="22" ry="5" fill="#fff"/><ellipse cx="72" cy="40" rx="12" ry="5" fill="#fff"/></g>
<path d="M0 96H200V150H0Z" fill="url(#${id}-ground)"/>
<path d="M30 112L176 100L200 106L52 120Z" fill="var(--tarmac)"/>
<path d="M44 114L182 103" stroke="var(--marking)" stroke-width=".8" stroke-dasharray="5 4" opacity=".8"/>
<g style="opacity:var(--lamps)">${lamps}</g>
<g transform="translate(124 124) rotate(-8) scale(.42)"><path d="${PLANE}" fill="var(--plane)"/></g>
<path d="M0 18H200M0 18L18 150M200 18L182 150M68 18L60 150M132 18L140 150" stroke="var(--frame)" stroke-width="5" fill="none" opacity=".92"/>
<rect width="200" height="16" fill="var(--frame)" opacity=".94"/>`,
  )
}

/** The flight deck view: the taxiway ahead, and the stop bar the aircraft must not pass. */
export function cockpit(id = 'ck'): string {
  const bar = Array.from({ length: 9 }, (_, i) => lamp(id, 72 + i * 7, 104, 1.6, '#FF5A4E')).join('')
  const lead = Array.from({ length: 5 }, (_, i) => lamp(id, 100, 86 + i * 9, 1.2, '#5BE39A')).join('')
  return svg(
    200,
    150,
    `${defs(id)}
<rect width="200" height="150" fill="url(#${id}-sky)"/>
<circle cx="60" cy="58" r="62" fill="url(#${id}-sun)"/>
<path d="M0 78H200V150H0Z" fill="url(#${id}-ground)"/>
<path d="M84 78L116 78L170 150L30 150Z" fill="var(--tarmac)"/>
<path d="M100 82V88M100 94V104M100 112V130" stroke="var(--marking)" stroke-width="2" style="opacity:calc(1 - var(--lamps))"/>
<g data-part="lead" style="opacity:0">${lead}</g>
<g data-part="bar">${bar}</g>
<path d="M0 0H200V14Q100 2 0 14Z M0 0V150H10L24 14Z M200 0V150H190L176 14Z" fill="var(--frame)"/>
<path d="M100 4V100" stroke="var(--frame)" stroke-width="6"/>
<path d="M0 122Q100 108 200 122V150H0Z" fill="var(--frame)"/>
<rect x="30" y="128" width="26" height="12" rx="2" fill="#0F2A1E" style="opacity:calc(.25 + var(--lamps) * .75)"/>
<rect x="144" y="128" width="26" height="12" rx="2" fill="#0F2A1E" style="opacity:calc(.25 + var(--lamps) * .75)"/>
<path d="M34 134H52M148 134H166" stroke="#5BE39A" filter="url(#${id}-glow)" style="opacity:var(--lamps)"/>`,
  )
}

/** Runway 23 from above: the holding point, the stop bar, our aircraft and the traffic on final. */
export function runway(id = 'rw'): string {
  const edge = Array.from({ length: 17 }, (_, i) => lamp(id, 6 + i * 19, 58) + lamp(id, 6 + i * 19, 108)).join('')
  const bar = Array.from({ length: 6 }, (_, i) => lamp(id, 142 + i * 4, 124, 1.5, '#FF5A4E')).join('')
  const lead = Array.from({ length: 6 }, (_, i) => lamp(id, 152, 112 - i * 5, 1.2, '#5BE39A')).join('')
  const piano = Array.from({ length: 6 }, (_, i) => `<rect x="10" y="${63 + i * 7}" width="14" height="3.5" fill="var(--marking)" opacity=".85"/>`).join('')
  const plane = (part: string, x: number, y: number, r: number, s: number) =>
    `<g data-part="${part}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g data-part="${part}-shadow" transform="translate(4 6)" opacity=".22"><path d="${PLANE}" fill="#000" filter="url(#${id}-soft)"/></g><path d="${PLANE}" fill="var(--plane)"/></g>`
  return svg(
    320,
    200,
    `${defs(id)}
<rect width="320" height="200" fill="url(#${id}-ground)"/>
<rect y="58" width="320" height="50" fill="var(--tarmac)"/>
<path d="M0 59.5H320M0 106.5H320" stroke="var(--marking)" stroke-width="1" opacity=".7"/>
<path d="M34 83H320" stroke="var(--marking)" stroke-width="1.6" stroke-dasharray="12 9" opacity=".9"/>
${piano}
<text x="40" y="83" transform="rotate(90 40 83)" text-anchor="middle" dy="4" font-family="JetBrains Mono Variable, monospace" font-size="11" font-weight="700" fill="var(--marking)" opacity=".9">23</text>
<rect x="140" y="106" width="24" height="94" fill="var(--tarmac)"/>
<path d="M152 200V109" stroke="#E9C46A" stroke-width="1.2" style="opacity:calc(1 - var(--lamps) * .7)"/>
<path d="M141 120H163M141 117H163" stroke="#E9C46A" stroke-width="1" stroke-dasharray="3 2" style="opacity:calc(1 - var(--lamps) * .5)"/>
<g style="opacity:var(--lamps)">${edge}</g>
<g data-part="lead" style="opacity:0">${lead}</g>
<g data-part="bar">${bar}</g>
${plane('plane', 152, 164, 0, 1.1)}
${plane('traffic', 360, 83, -90, 1.35)}`,
  )
}

/** Hudson River, top down: two aircraft converging over the river. */
export function hudson(id = 'hd'): string {
  return svg(
    320,
    200,
    `${defs(id)}
<rect width="320" height="200" fill="url(#${id}-ground)"/>
<path d="M120 0C140 60 150 120 196 200H262C224 120 206 60 196 0Z" fill="var(--sky-1)" opacity=".9"/>
<path d="M158 196C150 140 156 90 176 40" stroke="var(--plane)" stroke-width="1.4" stroke-dasharray="4 4" fill="none"/>
<path d="M290 120C250 108 214 98 178 82" stroke="var(--muted)" stroke-width="1.4" stroke-dasharray="4 4" fill="none"/>
<circle cx="176" cy="80" r="14" fill="none" stroke="var(--crimson)" stroke-width="2" filter="url(#${id}-glow)" data-part="pulse"/>
<g transform="translate(160 150) rotate(-10) scale(.9)"><path d="${PLANE}" fill="var(--plane)"/></g>
<g transform="translate(262 112) rotate(-110) scale(.7)"><path d="${PLANE}" fill="var(--muted)"/></g>`,
  )
}

/** A go-around at Sydney: the right turn that was cleared, and the turn the readback left open. */
export function sydney(id = 'sy'): string {
  return svg(
    320,
    200,
    `${defs(id)}
<rect width="320" height="200" fill="url(#${id}-ground)"/>
<rect x="40" y="164" width="240" height="22" rx="2" fill="var(--tarmac)"/>
<path d="M60 175H260" stroke="var(--marking)" stroke-dasharray="10 8" stroke-width="1.2"/>
<path d="M160 150V96C160 60 190 44 236 44" stroke="var(--plane)" stroke-width="1.8" fill="none"/>
<path d="M160 96C160 60 130 44 84 44" stroke="var(--amber)" stroke-width="2" stroke-dasharray="4 5" fill="none"/>
<g transform="translate(160 132) scale(1.05)"><path d="${PLANE}" fill="var(--plane)"/></g>`,
  )
}

/** Santa Maria, side on: 3,000 feet clears the ridge, 2,000 feet does not. */
export function azores(id = 'az'): string {
  return svg(
    320,
    200,
    `${defs(id)}
<rect width="320" height="200" fill="url(#${id}-sky)"/>
<circle cx="250" cy="60" r="60" fill="url(#${id}-sun)"/>
<path d="M0 200V172C60 168 110 150 150 118C180 94 196 84 214 88C236 94 262 140 320 160V200Z" fill="url(#${id}-ground)"/>
<path d="M0 62H320" stroke="var(--plane)" stroke-width="1.2" stroke-dasharray="6 5" opacity=".8"/>
<path d="M0 106H320" stroke="var(--amber)" stroke-width="1.8" stroke-dasharray="6 5"/>
<text x="8" y="56" font-family="JetBrains Mono Variable, monospace" font-size="10" fill="var(--muted)">3,000</text>
<text x="8" y="100" font-family="JetBrains Mono Variable, monospace" font-size="10" fill="var(--amber-ink)">2,000</text>
<g transform="translate(86 106) rotate(90) scale(.9)"><path d="${PLANE}" fill="var(--plane)"/></g>`,
  )
}
