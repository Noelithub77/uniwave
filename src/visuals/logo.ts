/**
 * The Uniwave mark: two strands, the controller's and the pilot's, braid and then fuse into one flat
 * line. Framework free so the app, favicon, film and deck draw the same geometry.
 */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** A strand that oscillates from x0 and flattens to cy by `fuse`. `sign` mirrors it for the second strand. */
export function mergePath(x0: number, x1: number, cy: number, amp: number, k: number, fuse: number, sign: 1 | -1): string {
  let d = ''
  for (let x = x0; x <= x1; x += 0.5) {
    const a = amp * (1 - smooth(x0, fuse, x))
    d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${(cy + sign * a * Math.sin(k * (x - x0))).toFixed(1)}`
  }
  return d
}

export interface MarkColors {
  tile: string
  strand: string
  accent: string
}

export const MARK_LIGHT: MarkColors = { tile: '#373B48', strand: '#FFFFFF', accent: '#C9463D' }
export const MARK_NIGHT: MarkColors = { tile: '#E8ECF2', strand: '#151A24', accent: '#FF4D4F' }

/** The mark as a standalone 64 × 64 SVG. */
export function markSvg(c: MarkColors = MARK_LIGHT, title = 'Uniwave'): string {
  const a = mergePath(11, 53, 32, 12, 0.3, 44, 1)
  const b = mergePath(11, 53, 32, 12, 0.3, 44, -1)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${title}"><title>${title}</title><rect x="4" y="4" width="56" height="56" rx="14" fill="${c.tile}"/><path d="${a}" fill="none" stroke="${c.strand}" stroke-width="3.8" stroke-linecap="round"/><path d="${b}" fill="none" stroke="${c.accent}" stroke-width="3.8" stroke-linecap="round"/><path d="M44 32H53" stroke="${c.strand}" stroke-width="4" stroke-linecap="round"/></svg>`
}
