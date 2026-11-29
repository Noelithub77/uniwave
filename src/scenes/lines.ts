/**
 * Every radio line the story plays. `scripts/voices.ts` turns each into a clip with Workers AI TTS,
 * transcribes the result with Whisper and stores the words, timings and audio masks it found.
 * Lines with `stepOn` are mixed with a second aircraft keying over the named words.
 */
export type Speaker = 'tower' | 'pilot' | 'other'

export interface Line {
  id: string
  speaker: Speaker
  /** Who is talking, shown above the balloon. */
  station: string
  voice: string
  text: string
  stepOn?: { line: string; words: [number, number] }
}

export const LINES: Line[] = [
  // The quiet test
  { id: 'quiet-tower', speaker: 'tower', station: 'Ahmedabad Tower', voice: 'thalia', text: 'IndiGo three two zero one, hold short runway two three.' },
  { id: 'quiet-pilot', speaker: 'pilot', station: 'IndiGo 3201', voice: 'orion', text: 'Hold short runway two three, IndiGo three two zero one.' },
  // The verb reversal
  { id: 'verb-tower', speaker: 'tower', station: 'Ahmedabad Tower', voice: 'thalia', text: 'IndiGo three two zero one, hold short runway two three, traffic on short final.' },
  { id: 'verb-pilot', speaker: 'pilot', station: 'IndiGo 3201', voice: 'orion', text: 'Crossing runway two three, IndiGo three two zero one.' },
  { id: 'verb-fix', speaker: 'tower', station: 'Ahmedabad Tower', voice: 'thalia', text: 'IndiGo three two zero one, negative, hold short runway two three.' },
  { id: 'verb-confirm', speaker: 'pilot', station: 'IndiGo 3201', voice: 'orion', text: 'Holding short runway two three, IndiGo three two zero one.' },
  // Masked audio
  { id: 'mask-tower', speaker: 'tower', station: 'Ahmedabad Tower', voice: 'thalia', text: 'IndiGo three two zero one, line up and wait runway two three.' },
  { id: 'mask-other', speaker: 'other', station: 'Akasa 117', voice: 'arcas', text: 'Ahmedabad Tower, Akasa one one seven, ready for departure.' },
  {
    id: 'mask-pilot',
    speaker: 'pilot',
    station: 'IndiGo 3201',
    voice: 'orion',
    text: 'Line up and wait runway two three, IndiGo three two zero one.',
    stepOn: { line: 'mask-other', words: [0, 4] },
  },
  { id: 'mask-sayagain', speaker: 'tower', station: 'Ahmedabad Tower', voice: 'thalia', text: 'IndiGo three two zero one, say again.' },
  { id: 'mask-clear', speaker: 'pilot', station: 'IndiGo 3201', voice: 'orion', text: 'Line up and wait runway two three, IndiGo three two zero one.' },
  // Case files
  { id: 'hudson-tower', speaker: 'tower', station: 'Teterboro Tower', voice: 'hermes', text: 'Piper seven one mike charlie, contact Newark one two seven point eight five.' },
  { id: 'hudson-pilot', speaker: 'pilot', station: 'Piper 71MC', voice: 'atlas', text: 'One two seven point eight, Piper seven one mike charlie.' },
  { id: 'sydney-tower', speaker: 'tower', station: 'Sydney Tower', voice: 'helena', text: 'Qantas one, go around, turn right heading two seven zero.' },
  { id: 'sydney-pilot', speaker: 'pilot', station: 'Qantas 1', voice: 'hyperion', text: 'Going around, heading two seven zero, Qantas one.' },
  { id: 'azores-tower', speaker: 'tower', station: 'Santa Maria Approach', voice: 'draco', text: 'Independent Air eighteen fifty-one, descend to three thousand feet.' },
  { id: 'azores-other', speaker: 'other', station: 'Second aircraft', voice: 'apollo', text: 'Santa Maria, Speedbird four two, with you.' },
  {
    id: 'azores-pilot',
    speaker: 'pilot',
    station: 'Independent Air 1851',
    voice: 'zeus',
    text: 'Descend to two thousand feet, Independent Air eighteen fifty-one.',
    stepOn: { line: 'azores-other', words: [2, 4] },
  },
]

export const lineById = (id: string): Line => {
  const line = LINES.find((l) => l.id === id)
  if (!line) throw new Error(`Unknown line ${id}`)
  return line
}
