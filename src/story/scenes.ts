import type { Scene } from './director'

const HOLD_SHORT = [
  { kind: 'action', value: 'hold-short', label: 'hold short' },
  { kind: 'runway', value: '23', label: 'runway 23' },
] as const

/**
 * The story, one idea per scene, told in captions. Lighting follows the stakes: daylight while all is
 * well, golden hour when a word goes wrong, night when the radio cuts out.
 */
export const SCENES: Scene[] = [
  {
    id: 'hello',
    title: 'Hello',
    light: 'day',
    clips: [],
    async run(d, s) {
      await d.wait(0.3, s)
      await d.tell('hello', s)
      await d.tell('rule', s)
      await d.tell('what', s)
    },
  },
  {
    id: 'match',
    title: 'Said back',
    light: 'day',
    clips: ['quiet-tower', 'quiet-pilot'],
    async run(d, s) {
      await d.tell('order', s)
      const said = await d.say('quiet-tower', s)
      await d.wait(0.4, s)
      await d.say('quiet-pilot', s)
      d.check(said, 'quiet-pilot', 'Ahmedabad Tower')
      await d.wait(0.8, s)
      await d.tell('match', s)
    },
  },
  {
    id: 'wrong',
    title: 'One wrong word',
    light: 'golden',
    clips: ['verb-tower', 'verb-pilot', 'verb-fix', 'verb-confirm'],
    async run(d, s) {
      d.set({ traffic: 'final' })
      await d.tell('wrongIntro', s)
      const said = await d.say('verb-tower', s)
      await d.wait(0.3, s)
      await d.say('verb-pilot', s)
      d.check(said, 'verb-pilot', 'Ahmedabad Tower')
      d.set({ plane: 'creep' })
      await d.tell('wrong', s)
      const fix = await d.say('verb-fix', s)
      d.set({ plane: 'brake' })
      d.resolve()
      await d.wait(0.4, s)
      await d.say('verb-confirm', s)
      d.check(fix, 'verb-confirm', 'Ahmedabad Tower')
      d.set({ traffic: 'landed' })
      await d.tell('caught', s)
    },
  },
  {
    id: 'cut',
    title: 'Cut out',
    light: 'night',
    clips: ['mask-tower', 'mask-pilot', 'mask-sayagain', 'mask-clear'],
    async run(d, s) {
      await d.tell('cutIntro', s)
      const said = await d.say('mask-tower', s)
      await d.wait(0.3, s)
      await d.say('mask-pilot', s)
      d.check(said, 'mask-pilot', 'Ahmedabad Tower')
      await d.tell('cut', s)
      await d.say('mask-sayagain', s)
      await d.wait(0.4, s)
      await d.say('mask-clear', s)
      d.check(said, 'mask-clear', 'Ahmedabad Tower')
      d.set({ plane: 'lineup' })
      await d.wait(1.6, s)
    },
  },
  {
    id: 'hudson',
    title: 'New York',
    light: 'golden',
    field: 'hudson',
    clips: ['hudson-tower', 'hudson-pilot'],
    async run(d, s) {
      await d.tell('real', s)
      d.show('hudson')
      const said = await d.say('hudson-tower', s)
      await d.wait(0.3, s)
      await d.say('hudson-pilot', s)
      d.check(said, 'hudson-pilot', 'Teterboro Tower')
      await d.wait(1.8, s)
    },
  },
  {
    id: 'sydney',
    title: 'Sydney',
    light: 'golden',
    field: 'sydney',
    clips: ['sydney-tower', 'sydney-pilot'],
    async run(d, s) {
      d.show('sydney')
      const said = await d.say('sydney-tower', s)
      await d.wait(0.3, s)
      await d.say('sydney-pilot', s)
      d.check(said, 'sydney-pilot', 'Sydney Tower')
      await d.wait(1.8, s)
    },
  },
  {
    id: 'azores',
    title: 'Azores',
    light: 'night',
    field: 'azores',
    clips: ['azores-tower', 'azores-pilot'],
    async run(d, s) {
      d.show('azores')
      const said = await d.say('azores-tower', s)
      await d.wait(0.3, s)
      await d.say('azores-pilot', s)
      d.check(said, 'azores-pilot', 'Santa Maria Approach')
      await d.wait(2, s)
    },
  },
  {
    id: 'you',
    title: 'Your turn',
    light: 'day',
    clips: ['quiet-tower', 'verb-pilot', 'verb-fix', 'verb-confirm'],
    async run(d, s) {
      await d.tell('you', s)
      const said = await d.speak('quiet-tower', [...HOLD_SHORT], s)
      await d.wait(0.4, s)
      await d.say('verb-pilot', s)
      d.check(said, 'verb-pilot', 'Ahmedabad Tower')
      d.set({ plane: 'creep' })
      d.show('youWrong')
      const fix = await d.speak('verb-fix', [{ kind: 'action', value: 'hold-short', label: 'hold short' }], s)
      d.set({ plane: 'brake' })
      d.resolve()
      await d.wait(0.4, s)
      await d.say('verb-confirm', s)
      d.check(fix, 'verb-confirm', 'Ahmedabad Tower')
      await d.wait(1.6, s)
    },
  },
  {
    id: 'sandbox',
    title: 'Free play',
    light: 'day',
    clips: [],
    async run(d, s) {
      d.show('free')
      d.set({ sandbox: true })
      if (await d.idle(s)) return d.wait(Infinity, s)
      d.typed('tower', 'Akasa one one seven, climb flight level one two zero.', false)
      await d.wait(1.6, s)
      d.typed('pilot', 'Climb flight level one four zero, Akasa one one seven.', false)
      await d.wait(4.5, s)
    },
  },
  {
    id: 'end',
    title: 'The end',
    light: 'day',
    clips: [],
    async run(d, s) {
      d.set({ ended: true })
      await d.tell('end', s)
      await d.wait(Infinity, s)
    },
  },
]
