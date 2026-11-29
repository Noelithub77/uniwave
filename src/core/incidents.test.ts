import { describe, expect, it } from 'vitest'
import { checkReadback } from './compare'
import type { ElementKind, Verdict, Word } from './types'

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
    const c = checkReadback('Qantas one, go around, turn right heading two seven zero.', 'Going around, heading two seven zero, Qantas one.')
    expect(verdicts(c)).toMatchObject({ heading: 'agrees', turn: 'missing' })
    expect(c.overall).toBe('check')
  })

  it('Santa Maria 1989: a masked altitude is unreadable even if the text looks clean', () => {
    const readback: Word[] = [
      { text: 'Descend', start: 0.0, end: 0.4 },
      { text: 'two', start: 0.5, end: 0.8 },
      { text: 'thousand', start: 0.8, end: 1.2 },
      { text: 'feet,', start: 1.2, end: 1.4 },
      { text: 'Independent', start: 1.6, end: 2.1 },
      { text: 'Air', start: 2.1, end: 2.3 },
      { text: 'eighteen', start: 2.3, end: 2.7 },
      { text: 'fifty-one.', start: 2.7, end: 3.1 },
    ]
    const c = checkReadback('Independent Air eighteen fifty-one, descend to three thousand feet.', readback, [
      { start: 0.45, end: 1.3, reason: 'overlap' },
    ])
    expect(verdicts(c)).toMatchObject({ altitude: 'unreadable', vertical: 'agrees', callsign: 'agrees' })
    // Without the mask the same words are a plain contradiction.
    expect(verdicts(checkReadback('descend to three thousand feet', readback)).altitude).toBe('contradicts')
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
