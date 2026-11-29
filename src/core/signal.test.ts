import { describe, expect, it } from 'vitest'
import { detectMasks } from './signal'

const SR = 16000

/** A voice-like buzz: a gliding 140 Hz fundamental (speech pitch never holds still), falling harmonics, syllable envelope. */
function voice(seconds: number, gain = 0.3): Float32Array {
  const out = new Float32Array(Math.round(seconds * SR))
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / SR
    phase += (2 * Math.PI * (140 + 25 * Math.sin(2 * Math.PI * 1.5 * t))) / SR
    let s = 0
    for (let h = 1; h <= 20; h++) s += Math.sin(h * phase + h) / h
    out[i] = gain * 0.4 * s * (0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * t))
  }
  return out
}

describe('masks from the signal', () => {
  it('finds nothing in clean speech', () => {
    expect(detectMasks(voice(2), SR)).toEqual([])
  })

  it('flags a heterodyne squeal as overlap, near where it happens', () => {
    const s = voice(2)
    for (let i = SR; i < 1.5 * SR; i++) s[i] += 0.5 * Math.sin((2 * Math.PI * 1200 * i) / SR)
    const masks = detectMasks(s, SR)
    expect(masks).toHaveLength(1)
    expect(masks[0].reason).toBe('overlap')
    expect(masks[0].start).toBeGreaterThan(0.85)
    expect(masks[0].end).toBeLessThan(1.65)
  })

  it('flags a clipped stretch', () => {
    const s = voice(2)
    for (let i = Math.round(0.4 * SR); i < 0.7 * SR; i++) s[i] = Math.max(-1, Math.min(1, s[i] * 12))
    expect(detectMasks(s, SR).map((m) => m.reason)).toContain('clipping')
  })
})
