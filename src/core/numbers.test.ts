import { describe, expect, it } from 'vitest'
import { parseClearance } from './parse'

const values = (text: string) => Object.fromEntries(parseClearance(text).elements.map((e) => [e.kind, e.value]))

describe('spoken ICAO numbers', () => {
  it.each([
    ['climb to flight level one two zero', { vertical: 'climb', altitude: 'FL120' }],
    ['descend and maintain two thousand five hundred', { vertical: 'descend', altitude: '2500' }],
    ['maintain 3,000 feet', { altitude: '3000' }],
    ['contact tower one one eight decimal niner', { frequency: '118.900' }],
    ['contact approach one two four eight five', { frequency: '124.850' }],
    ['turn left heading zero niner zero', { turn: 'left', heading: '090' }],
    ['heading two seventy', { heading: '270' }],
    ['line up runway 27L', { action: 'line-up-wait', runway: '27L' }],
    ['squawk seven seven zero zero', { squawk: '7700' }],
  ])('%s', (text, expected) => {
    expect(values(text)).toEqual(expected)
  })

  it('keeps runway side words out of the turn detail', () => {
    expect(values('cross runway two three left')).toEqual({ action: 'cross', runway: '23L' })
  })

  it('does not merge a callsign and a runway split by a comma', () => {
    expect(values('IndiGo three two zero one, two three, hold short')).toMatchObject({ callsign: 'IGO3201', action: 'hold-short' })
  })
})

describe('phraseology snapping', () => {
  it.each([
    ['Light up and wait runway, 2-3 Indigo 3-2-01.', 'line-up-wait', 'light up and wait'],
    ['wind up and wait, runway 23', 'line-up-wait', 'wind up and wait'],
    ['Hulled short runway 23', 'hold-short', 'hulled short'],
  ])('%s', (text, value, heardAs) => {
    const action = parseClearance(text).elements.find((e) => e.kind === 'action')
    expect(action).toMatchObject({ value, heardAs })
  })

  it('never snaps a real, different verb into hold short', () => {
    const action = parseClearance('cross short runway 23').elements.find((e) => e.kind === 'action')
    expect(action?.value).not.toBe('hold-short')
  })
})
