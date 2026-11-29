import type { Scene } from './director'

/**
 * The story, one scene per lesson. Lighting follows the stakes: night for the cold open and masked
 * audio, daylight when the readback is calm, golden hour when it goes wrong.
 */
export const SCENES: Scene[] = [
  {
    id: 'open',
    title: 'Four readbacks',
    light: 'night',
    clips: [],
    async run(d, s) {
      await d.wait(0.4, s)
      await d.card({ kind: 'incident', title: 'Adelaide', body: 'Hold short, read back as cross.', verdict: 'contradicts' }, 2.8, s)
      await d.card({ kind: 'incident', title: 'Hudson River', body: '127.85, read back as 127.8.', verdict: 'contradicts' }, 2.8, s)
      await d.card({ kind: 'incident', title: 'Sydney', body: 'Turn right, read back without the turn.', verdict: 'missing' }, 2.8, s)
      await d.card({ kind: 'incident', title: 'Santa Maria', body: '3,000 feet, read back as 2,000 under another carrier.', verdict: 'unreadable' }, 3.2, s)
      await d.card({ kind: 'title', title: 'Uniwave', body: 'Two transmissions. One understanding.' }, 3.4, s)
    },
  },
  {
    id: 'quiet',
    title: 'The quiet test',
    light: 'day',
    clips: ['quiet-tower', 'quiet-pilot'],
    async run(d, s) {
      await d.wait(0.6, s)
      const said = await d.speak('quiet-tower', [
        { kind: 'action', value: 'hold-short', label: 'hold short' },
        { kind: 'runway', value: '23', label: 'runway 23' },
      ], s)
      await d.wait(0.4, s)
      await d.say('quiet-pilot', s)
      d.check(said, 'quiet-pilot', 'Ahmedabad Tower')
      await d.wait(3.2, s)
    },
  },
  {
    id: 'verb',
    title: 'The verb reversal',
    light: 'golden',
    clips: ['verb-tower', 'verb-pilot', 'verb-fix', 'verb-confirm'],
    async run(d, s) {
      d.set({ traffic: 'final' })
      await d.wait(0.6, s)
      const said = await d.say('verb-tower', s)
      await d.wait(0.3, s)
      await d.say('verb-pilot', s)
      d.check(said, 'verb-pilot', 'Ahmedabad Tower')
      d.set({ plane: 'creep' })
      await d.wait(0.8, s)
      const fix = await d.speak('verb-fix', [{ kind: 'action', value: 'hold-short', label: 'hold short' }], s)
      d.set({ plane: 'brake' })
      d.resolve()
      await d.wait(0.5, s)
      await d.say('verb-confirm', s)
      d.check(fix, 'verb-confirm', 'Ahmedabad Tower')
      d.set({ traffic: 'landed' })
      await d.wait(3.4, s)
    },
  },
  {
    id: 'mask',
    title: 'Stepped on',
    light: 'night',
    clips: ['mask-tower', 'mask-pilot', 'mask-sayagain', 'mask-clear'],
    async run(d, s) {
      await d.wait(0.6, s)
      const said = await d.say('mask-tower', s)
      await d.wait(0.3, s)
      await d.say('mask-pilot', s)
      d.check(said, 'mask-pilot', 'Ahmedabad Tower')
      await d.wait(1, s)
      await d.speak('mask-sayagain', [{ kind: 'phrase', value: 'say again', label: 'say again' }], s)
      await d.wait(0.4, s)
      await d.say('mask-clear', s)
      d.check(said, 'mask-clear', 'Ahmedabad Tower')
      d.set({ plane: 'lineup' })
      await d.wait(3.6, s)
    },
  },
  {
    id: 'hudson',
    title: 'Hudson River',
    light: 'golden',
    field: 'hudson',
    clips: ['hudson-tower', 'hudson-pilot'],
    async run(d, s) {
      await d.card({ kind: 'case', title: 'Hudson River', body: 'One digit short of the new frequency.' }, 2.6, s)
      const said = await d.say('hudson-tower', s)
      await d.wait(0.3, s)
      await d.say('hudson-pilot', s)
      d.check(said, 'hudson-pilot', 'Teterboro Tower')
      await d.wait(4, s)
    },
  },
  {
    id: 'sydney',
    title: 'Sydney',
    light: 'golden',
    field: 'sydney',
    clips: ['sydney-tower', 'sydney-pilot'],
    async run(d, s) {
      await d.card({ kind: 'case', title: 'Sydney', body: 'A go-around without its turn.' }, 2.6, s)
      const said = await d.say('sydney-tower', s)
      await d.wait(0.3, s)
      await d.say('sydney-pilot', s)
      d.check(said, 'sydney-pilot', 'Sydney Tower')
      await d.wait(4, s)
    },
  },
  {
    id: 'azores',
    title: 'Santa Maria',
    light: 'night',
    field: 'azores',
    clips: ['azores-tower', 'azores-pilot'],
    async run(d, s) {
      await d.card({ kind: 'case', title: 'Santa Maria', body: 'An altitude under another carrier.' }, 2.6, s)
      const said = await d.say('azores-tower', s)
      await d.wait(0.3, s)
      await d.say('azores-pilot', s)
      d.check(said, 'azores-pilot', 'Santa Maria Approach')
      await d.wait(4.4, s)
    },
  },
  {
    id: 'sandbox',
    title: 'Your frequency',
    light: 'day',
    clips: [],
    async run(d, s) {
      d.set({ sandbox: true })
      if (await d.idle(s)) return d.wait(Infinity, s)
      d.typed('tower', 'Akasa one one seven, climb flight level one two zero.', false)
      await d.wait(1.6, s)
      d.typed('pilot', 'Climb flight level one four zero, Akasa one one seven.', false)
      await d.wait(4.5, s)
    },
  },
  {
    id: 'debrief',
    title: 'Debrief',
    light: 'day',
    clips: [],
    async run(d, s) {
      d.set({ card: { kind: 'debrief', title: 'Two transmissions. One understanding.' } })
      await d.wait(Infinity, s)
    },
  },
]
