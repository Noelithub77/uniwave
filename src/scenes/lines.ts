/**
 * Every radio line the story plays. `scripts/voices.ts` turns each into a clip with Gemini TTS,
 * transcribes the result with Whisper and stores the words, timings and audio masks it found.
 * Lines with `stepOn` are mixed with a second aircraft keying over the named words.
 */
export type Speaker = 'tower' | 'pilot' | 'other'

export interface Line {
  id: string
  speaker: Speaker
  /** Who is talking, shown above the balloon. */
  station: string
  text: string
  stepOn?: { line: string; words: [number, number] }
}

/** One voice per station, so a station always sounds the same. Accents follow where the station is. */
export interface Voice {
  /** Gemini prebuilt voice. */
  name: string
  accent: string
}

export const VOICES: Record<string, Voice> = {
  'Ahmedabad Tower': { name: 'Kore', accent: 'Indian English' },
  'IndiGo 3201': { name: 'Orus', accent: 'Indian English' },
  'Akasa 117': { name: 'Puck', accent: 'Indian English' },
  'Teterboro Tower': { name: 'Charon', accent: 'New York American English' },
  'Piper 71MC': { name: 'Achird', accent: 'American English' },
  'Sydney Tower': { name: 'Aoede', accent: 'Australian English' },
  'Singapore 231': { name: 'Alnilam', accent: 'Singaporean English' },
  'Santa Maria Tower': { name: 'Algieba', accent: 'Portuguese-accented English' },
  'Independent Air 1851': { name: 'Sadaltager', accent: 'American English' },
}

/** Aircraft each controller is working, as on their flight strips. Lets a dropped callsign digit snap back. */
export const ON_FREQUENCY: Record<string, string[]> = {
  'Ahmedabad Tower': ['IGO3201', 'AKJ117'],
  'Teterboro Tower': ['PIPER71MC'],
  'Sydney Tower': ['SIA231'],
  'Santa Maria Tower': ['IDN1851'],
}

export const LINES: Line[] = [
  // The quiet test
  { id: 'quiet-tower', speaker: 'tower', station: 'Ahmedabad Tower', text: 'IndiGo three two zero one, hold short runway two three.' },
  { id: 'quiet-pilot', speaker: 'pilot', station: 'IndiGo 3201', text: 'Hold short runway two three, IndiGo three two zero one.' },
  // The verb reversal
  { id: 'verb-tower', speaker: 'tower', station: 'Ahmedabad Tower', text: 'IndiGo three two zero one, hold short runway two three, traffic on short final.' },
  { id: 'verb-pilot', speaker: 'pilot', station: 'IndiGo 3201', text: 'Crossing runway two three, IndiGo three two zero one.' },
  { id: 'verb-fix', speaker: 'tower', station: 'Ahmedabad Tower', text: 'IndiGo three two zero one, negative, hold short runway two three.' },
  { id: 'verb-confirm', speaker: 'pilot', station: 'IndiGo 3201', text: 'Holding short runway two three, IndiGo three two zero one.' },
  // Masked audio
  { id: 'mask-tower', speaker: 'tower', station: 'Ahmedabad Tower', text: 'IndiGo three two zero one, line up and wait runway two three.' },
  { id: 'mask-other', speaker: 'other', station: 'Akasa 117', text: 'Ahmedabad Tower, Akasa one one seven, ready for departure.' },
  {
    id: 'mask-pilot',
    speaker: 'pilot',
    station: 'IndiGo 3201',
   
    text: 'Line up and wait runway two three, IndiGo three two zero one.',
    stepOn: { line: 'mask-other', words: [0, 4] },
  },
  { id: 'mask-sayagain', speaker: 'tower', station: 'Ahmedabad Tower', text: 'IndiGo three two zero one, say again.' },
  { id: 'mask-clear', speaker: 'pilot', station: 'IndiGo 3201', text: 'Line up and wait runway two three, IndiGo three two zero one.' },
  // Case files, simplified from the investigation reports: NTSB AAR-10/05, ATSB AO-2020-011, DGAC Portugal 1989
  { id: 'hudson-tower', speaker: 'tower', station: 'Teterboro Tower', text: 'Piper seven one mike charlie, contact Newark one two seven point eight five.' },
  { id: 'hudson-pilot', speaker: 'pilot', station: 'Piper 71MC', text: 'One two seven point eight, Piper seven one mike charlie.' },
  { id: 'sydney-tower', speaker: 'tower', station: 'Sydney Tower', text: 'Singapore two three one, go around, turn right heading two seven zero.' },
  { id: 'sydney-pilot', speaker: 'pilot', station: 'Singapore 231', text: 'Going around, heading two seven zero, Singapore two three one.' },
  { id: 'azores-tower', speaker: 'tower', station: 'Santa Maria Tower', text: 'Independent Air eighteen fifty-one, cleared to three thousand feet.' },
  { id: 'azores-pilot', speaker: 'pilot', station: 'Independent Air 1851', text: 'Cleared to two thousand feet, Independent Air eighteen fifty-one.' },
]

export const lineById = (id: string): Line => {
  const line = LINES.find((l) => l.id === id)
  if (!line) throw new Error(`Unknown line ${id}`)
  return line
}
