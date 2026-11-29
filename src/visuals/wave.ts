import type { Verdict } from '../core/types'

/**
 * The Uniwave signature. Two strands, the controller's and the pilot's, run side by side. Where a
 * detail agrees they merge into one line; a contradiction tears them apart in crimson; a missing
 * detail leaves an amber gap; an unreadable one is hatched over. Pure math, framework free.
 */

export interface WaveInput {
  width: number
  height: number
  /** One entry per detail, left to right. Empty while nothing has been compared yet. */
  verdicts: Verdict[]
  /** Seconds since the comparison landed; drives the left to right merge. */
  since: number
  /** Running time, for the idle drift and the tear's vibration. */
  time: number
  /** Speech energy 0 to 1 for each strand while its side is talking. */
  energy: [number, number]
}

export interface WavePaths {
  controller: string
  pilot: string
  tear: string
}

const STEP = 4
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3)

export function wavePaths({ width, height, verdicts, since, time, energy }: WaveInput): WavePaths {
  const cy = height / 2
  const n = verdicts.length
  const seg = n ? width / n : width
  const apart = height * 0.16
  let controller = ''
  let pilot = ''
  let tear = ''
  let penP = false
  let penT = false
  for (let x = 0; x <= width; x += STEP) {
    const i = n ? Math.min(n - 1, Math.floor(x / seg)) : -1
    const local = n ? (x - i * seg) / seg : 0
    const v = i >= 0 ? verdicts[i] : null
    const p = v ? ease((since - i * 0.18) / 0.9) : 0
    const drift = Math.sin(x * 0.018 + time * 1.6)
    const a = -apart + (2 + energy[0] * height * 0.22) * drift
    const b = apart + (2 + energy[1] * height * 0.22) * Math.sin(x * 0.021 + time * 1.9 + 1.4)
    // The tear swells mid detail and closes at its edges, so neighbours stay joined.
    const env = Math.sin(Math.PI * local)
    const torn = env * height * 0.3 * Math.sin(x * 0.09 + time * 3)
    let ya = a
    let yb = b
    if (v === 'contradicts') {
      ya = a + (torn - a) * p
      yb = b + (-torn - b) * p
    } else if (v) {
      ya = a * (1 - p)
      yb = b * (1 - p)
    }
    const hidden = (v === 'missing' || v === 'unreadable') && p > 0.5 && local > 0.06 && local < 0.94
    const red = v === 'contradicts' && p > 0
    controller += `${hidden ? 'M' : controller ? 'L' : 'M'}${x} ${(cy + ya).toFixed(1)}`
    if (hidden) {
      penP = false
      penT = false
      continue
    }
    if (red) {
      tear += `${penT ? 'L' : 'M'}${x} ${(cy + yb).toFixed(1)}`
      penT = true
      if (penP) pilot += `L${x} ${(cy + yb).toFixed(1)}`
      penP = false
    } else {
      pilot += `${penP ? 'L' : 'M'}${x} ${(cy + yb).toFixed(1)}`
      penP = true
      if (penT) tear += `L${x} ${(cy + yb).toFixed(1)}`
      penT = false
    }
  }
  return { controller, pilot, tear }
}

/** How each strand is drawn: the pilot's quieter, the controller's in ink, the tear in glowing crimson. */
export const WAVE_STROKES = {
  pilot: { stroke: 'var(--muted)', strokeWidth: 3.4, opacity: 0.8 },
  controller: { stroke: 'var(--ink)', strokeWidth: 3.6, opacity: 1 },
  tear: { stroke: 'var(--crimson)', strokeWidth: 4, opacity: 1 },
} as const

/** The hatch pattern and glow the marks and the tear use. Fixed ids: one wave per page. */
export const WAVE_DEFS =
  '<pattern id="wave-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="7" fill="var(--amber)"/></pattern>' +
  '<filter id="wave-glow" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'

/** Amber marks under the strands: a dashed gap where a detail is missing, hatching where it was unreadable. */
export function waveMarks(width: number, height: number, verdicts: Verdict[]): string {
  const seg = verdicts.length ? width / verdicts.length : width
  return verdicts
    .map((v, i) =>
      v === 'missing'
        ? `<path d="M${i * seg + 18} ${height / 2}H${(i + 1) * seg - 18}" stroke="var(--amber)" stroke-width="3" stroke-dasharray="5 7" stroke-linecap="round"/>`
        : v === 'unreadable'
          ? `<rect x="${i * seg + 10}" y="${height / 2 - 20}" width="${seg - 20}" height="40" rx="10" fill="url(#wave-hatch)" opacity=".85"/>`
          : '',
    )
    .join('')
}

/** One settled frame of the wave as standalone SVG, for the deck and the film. */
export function waveSvg(width: number, height: number, verdicts: Verdict[]): string {
  const p = wavePaths({ width, height, verdicts, since: 10, time: 0, energy: [0, 0] })
  const path = (d: string, k: keyof typeof WAVE_STROKES, extra = '') => {
    const s = WAVE_STROKES[k]
    return `<path d="${d}" fill="none" stroke="${s.stroke}" stroke-width="${s.strokeWidth}" opacity="${s.opacity}" stroke-linecap="round"${extra}/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><defs>${WAVE_DEFS}</defs>${waveMarks(width, height, verdicts)}${path(p.pilot, 'pilot')}${path(p.controller, 'controller')}${path(p.tear, 'tear', ' filter="url(#wave-glow)"')}</svg>`
}
