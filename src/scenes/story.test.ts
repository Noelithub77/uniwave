import { describe, expect, it } from 'vitest'
import { checkReadback } from '../core/compare'
import type { Verdict } from '../core/types'
import { clip, type ClipId } from './clips'

/** The story's beats, checked against the real transcripts and masks the voice pipeline produced. */
const beats: Array<[ClipId, ClipId, Partial<Record<string, Verdict>>]> = [
  ['quiet-tower', 'quiet-pilot', { callsign: 'agrees', action: 'agrees', runway: 'agrees' }],
  ['verb-tower', 'verb-pilot', { callsign: 'agrees', action: 'contradicts', runway: 'agrees' }],
  ['verb-fix', 'verb-confirm', { action: 'agrees' }],
  ['mask-tower', 'mask-pilot', { action: 'unreadable' }],
  ['mask-tower', 'mask-clear', { action: 'agrees', runway: 'agrees' }],
  ['hudson-tower', 'hudson-pilot', { frequency: 'contradicts' }],
  ['sydney-tower', 'sydney-pilot', { heading: 'agrees', turn: 'missing' }],
  ['azores-tower', 'azores-pilot', { altitude: 'unreadable' }],
]

describe('story clips', () => {
  it.each(beats)('%s then %s', (tower, pilot, expected) => {
    const result = checkReadback(clip(tower).words, clip(pilot).words, clip(pilot).masks)
    const verdicts = Object.fromEntries(result.results.map((r) => [r.kind, r.verdict]))
    expect(verdicts).toMatchObject(expected)
  })
})
