import { describe, expect, it } from 'vitest'
import { checkReadback } from './compare'
import type { ElementKind, Verdict } from './types'

const verdicts = (c: ReturnType<typeof checkReadback>) =>
  Object.fromEntries(c.results.map((r) => [r.kind, r.verdict])) as Partial<Record<ElementKind, Verdict>>

describe('the four investigations', () => {
  it('Adelaide 2016: a reversed verb on the same runway is a contradiction', () => {
    const c = checkReadback(
      'IndiGo three two zero one, hold short runway two three.',
      'Cross runway two three, IndiGo three two zero one.',
    )
    expect(verdicts(c)).toEqual({ callsign: 'agrees', action: 'contradicts', runway: 'agrees' })
    expect(c.overall).toBe('contradiction')
  })

  it('Hudson 2009: a dropped trailing digit changes the frequency', () => {
    const c = checkReadback(
      'Piper seven one mike charlie, contact Newark one two seven point eight five.',
      'One two seven point eight, Piper seven one mike charlie.',
    )
    expect(verdicts(c).frequency).toBe('contradicts')
    expect(c.results.find((r) => r.kind === 'frequency')?.heard?.display).toBe('127.8')
  })

  it('Sydney 2020: a correct heading without its turn direction is missing, not fine', () => {
    const c = checkReadback('Singapore two three one, go around, turn right heading two seven zero.', 'Going around, heading two seven zero, Singapore two three one.')
    expect(verdicts(c)).toMatchObject({ heading: 'agrees', turn: 'missing' })
    expect(c.overall).toBe('check')
  })

  it('Santa Maria 1989: three thousand read back as two thousand is a contradiction', () => {
    const c = checkReadback('Independent Air eighteen fifty-one, cleared to three thousand feet.', 'Cleared to two thousand feet, Independent Air eighteen fifty-one.')
    expect(verdicts(c)).toMatchObject({ altitude: 'contradicts', callsign: 'agrees' })
    expect(c.results.find((r) => r.kind === 'altitude')?.heard?.display).toBe('2,000 ft')
  })
})

describe('quiet when right', () => {
  it('stays aligned for a correct readback in a different word order and digit style', () => {
    const c = checkReadback('IndiGo 3201, hold short runway 23.', 'Holding short runway two tree, IndiGo 32 01.')
    expect(c.overall).toBe('aligned')
  })

  it('a detail lost under a stepped-on word is unreadable, not missing', () => {
    const c = checkReadback('IndiGo three two zero one, line up and wait runway two three.', [
      { text: '[squeal]' },
      { text: 'runway' },
      { text: 'two' },
      { text: 'three,' },
      { text: 'IndiGo' },
      { text: '3201.' },
    ])
    expect(verdicts(c)).toEqual({ callsign: 'agrees', action: 'unreadable', runway: 'agrees' })
  })

  it('line up and wait read back as cleared for takeoff is a contradiction', () => {
    const c = checkReadback('Akasa one one seven, line up and wait runway two three.', 'Cleared for take-off runway 23, Akasa 117.')
    expect(verdicts(c).action).toBe('contradicts')
  })
})
