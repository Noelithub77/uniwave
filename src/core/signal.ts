import type { Mask, MaskReason } from './types'

/**
 * Finds stretches of a transmission that cannot be trusted, straight from the samples:
 * - clipping: the waveform is pinned at full scale, so syllables are squashed;
 * - overlap: two carriers keyed together beat into a steady heterodyne tone (the "squeal").
 * Words under these stretches are marked unreadable instead of being transcribed with confidence.
 */
const FRAME = 1024
const HOP = 512

function fftMag(frame: Float32Array): Float32Array {
  const n = frame.length
  const re = Float64Array.from(frame)
  const im = new Float64Array(n)
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k)
        const wi = Math.sin(ang * k)
        const ar = re[i + k + len / 2] * wr - im[i + k + len / 2] * wi
        const ai = re[i + k + len / 2] * wi + im[i + k + len / 2] * wr
        re[i + k + len / 2] = re[i + k] - ar
        im[i + k + len / 2] = im[i + k] - ai
        re[i + k] += ar
        im[i + k] += ai
      }
    }
  }
  const mag = new Float32Array(n / 2)
  for (let k = 0; k < n / 2; k++) mag[k] = Math.hypot(re[k], im[k])
  return mag
}

export interface FrameStats {
  time: number
  rms: number
  clipped: number
  /** Energy in the strongest narrow peak divided by the band's total energy. */
  tonality: number
}

export function analyse(samples: Float32Array, sampleRate: number): FrameStats[] {
  const out: FrameStats[] = []
  const win = new Float32Array(FRAME)
  for (let i = 0; i < FRAME; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME - 1))
  const lo = Math.floor((300 * FRAME) / sampleRate)
  const hi = Math.ceil((3400 * FRAME) / sampleRate)
  for (let start = 0; start + FRAME <= samples.length; start += HOP) {
    const frame = new Float32Array(FRAME)
    let sum = 0
    let clipped = 0
    for (let i = 0; i < FRAME; i++) {
      const s = samples[start + i]
      sum += s * s
      if (Math.abs(s) >= 0.98) clipped++
      frame[i] = s * win[i]
    }
    const mag = fftMag(frame)
    let total = 0
    let peak = 0
    for (let k = lo; k <= hi; k++) {
      const e = mag[k] * mag[k]
      total += e
      const local = e + (mag[k - 1] ?? 0) ** 2 + (mag[k + 1] ?? 0) ** 2
      if (local > peak) peak = local
    }
    out.push({
      time: start / sampleRate,
      rms: Math.sqrt(sum / FRAME),
      clipped: clipped / FRAME,
      tonality: total > 0 ? peak / total : 0,
    })
  }
  return out
}

export interface MaskOptions {
  /** Share of band energy in one narrow peak that counts as a carrier tone. Voiced speech sits well below. */
  tonality?: number
  minRms?: number
  minDuration?: number
  pad?: number
}

export function detectMasks(samples: Float32Array, sampleRate: number, opts: MaskOptions = {}): Mask[] {
  const { tonality = 0.6, minRms = 0.02, minDuration = 0.08, pad = 0.06 } = opts
  const frames = analyse(samples, sampleRate)
  const frameDur = FRAME / sampleRate
  const flagged: Array<{ start: number; end: number; reason: MaskReason }> = []
  for (const f of frames) {
    const reason: MaskReason | null =
      f.clipped >= 0.01 ? 'clipping' : f.rms >= minRms && f.tonality >= tonality ? 'overlap' : null
    if (!reason) continue
    const last = flagged[flagged.length - 1]
    if (last && last.reason === reason && f.time <= last.end) last.end = f.time + frameDur
    else flagged.push({ start: f.time, end: f.time + frameDur, reason })
  }
  return flagged
    .filter((m) => m.end - m.start >= minDuration)
    .map((m) => ({ start: Math.max(0, m.start - pad), end: m.end + pad, reason: m.reason }))
}
