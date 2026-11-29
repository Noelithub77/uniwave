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
  gaps: Array<[number, number]>
  hatches: Array<[number, number]>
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
  const gaps: Array<[number, number]> = []
  const hatches: Array<[number, number]> = []
  for (let i = 0; i < n; i++) {
    const v = verdicts[i]
    if (v === 'missing') gaps.push([i * seg + 14, (i + 1) * seg - 14])
    if (v === 'unreadable') hatches.push([i * seg + 10, (i + 1) * seg - 10])
  }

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
  return { controller, pilot, tear, gaps, hatches }
}

/** A small static glyph for one verdict, for legends and cards. */
export function glyphSvg(v: Verdict, id = 'g'): string {
  const w = 64
  const h = 24
  const cy = h / 2
  let a = ''
  let b = ''
  for (let x = 0; x <= w; x += 2) {
    const env = Math.sin((Math.PI * x) / w)
    const y = env * 7 * Math.sin(x * 0.35)
    a += `${a ? 'L' : 'M'}${x} ${(cy + y).toFixed(1)}`
    b += `${b ? 'L' : 'M'}${x} ${(cy - y).toFixed(1)}`
  }
  const body =
    v === 'agrees'
      ? `<path d="M2 ${cy}H${w - 2}" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>`
      : v === 'contradicts'
        ? `<path d="${a}" stroke="var(--ink)" stroke-width="2" fill="none"/><path d="${b}" stroke="var(--crimson)" stroke-width="2.2" fill="none"/>`
        : v === 'missing'
          ? `<path d="M2 ${cy}H14M50 ${cy}H62" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/><path d="M18 ${cy}H46" stroke="var(--amber)" stroke-width="2" stroke-dasharray="3 4"/>`
          : `<defs><pattern id="${id}-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="6" fill="var(--amber)"/></pattern></defs><path d="M2 ${cy}H10M54 ${cy}H62" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/><rect x="12" y="3" width="40" height="18" rx="4" fill="url(#${id}-h)"/>`
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`
}
