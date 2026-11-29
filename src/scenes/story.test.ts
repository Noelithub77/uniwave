import { describe, expect, it } from 'vitest'
import { checkReadback } from '../core/compare'
import type { Overall, Verdict } from '../core/types'
import { clip, type ClipId } from './clips'
import { ON_FREQUENCY } from './lines'

/**
 * The story's beats, checked against the real transcripts and masks the voice pipeline produced.
 * Whisper hears "Qantas one" as "Q1" and "Independent Air" as "Independence Air", so those two
 * scenes carry no callsign; the beat each one teaches is unaffected.
 */
const beats: Array<[ClipId, ClipId, Overall, Record<string, Verdict>]> = [
  ['quiet-tower', 'quiet-pilot', 'aligned', { callsign: 'agrees', action: 'agrees', runway: 'agrees' }],
  ['verb-tower', 'verb-pilot', 'contradiction', { callsign: 'agrees', action: 'contradicts', runway: 'agrees' }],
  ['verb-fix', 'verb-confirm', 'aligned', { callsign: 'agrees', action: 'agrees', runway: 'agrees' }],
  ['mask-tower', 'mask-pilot', 'check', { callsign: 'agrees', action: 'unreadable', runway: 'unreadable' }],
  ['mask-tower', 'mask-clear', 'aligned', { callsign: 'agrees', action: 'agrees', runway: 'agrees' }],
  ['hudson-tower', 'hudson-pilot', 'contradiction', { callsign: 'agrees', frequency: 'contradicts' }],
  ['sydney-tower', 'sydney-pilot', 'check', { action: 'agrees', turn: 'missing', heading: 'agrees' }],
  ['azores-tower', 'azores-pilot', 'check', { vertical: 'agrees', altitude: 'unreadable' }],
]

describe('story clips', () => {
  it.each(beats)('%s then %s', (tower, pilot, overall, verdicts) => {
    const result = checkReadback(clip(tower).words, clip(pilot).words, clip(pilot).masks, { callsigns: ON_FREQUENCY[clip(tower).station] })
    expect({ overall: result.overall, ...Object.fromEntries(result.results.map((r) => [r.kind, r.verdict])) }).toEqual({ overall, ...verdicts })
  })
})
