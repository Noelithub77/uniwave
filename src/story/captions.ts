/** What the story tells the viewer, in plain words. Shown as a caption that writes itself in. */
export const CAPTIONS = {
  hello: 'Every day, pilots and air traffic controllers talk over the radio.',
  rule: 'The rule is simple. The controller gives an instruction. The pilot repeats it back, so both know they agree.',
  what: 'Uniwave listens to both, and shows at once whether they match.',
  order: 'Here, the controller tells the plane to wait before the runway.',
  match: 'The same words came back. The two lines join into one. All good.',
  wrongIntro: 'But sometimes, one word comes back different.',
  wrong: 'The captain heard cross, not wait. The lines split, and the plane starts to roll.',
  caught: 'Caught in time. The controller says it again, and the lines join back up.',
  cutIntro: 'Sometimes two planes talk at once, and part of the message is lost.',
  cut: 'Uniwave never guesses what it could not hear. It marks the gap, and asks again.',
  real: 'Mix-ups like these have really happened.',
  hudson: 'Over New York, a pilot read back a radio channel with one digit missing.',
  sydney: 'In Sydney, a pilot repeated the go-around, but left out the turn.',
  azores: 'Near the Azores, another plane talked over the height, and nobody noticed.',
  you: "Now it's your turn. You're the controller. Read the line out loud.",
  youWrong: 'The captain got it wrong. Tell them again.',
  free: 'Try anything you like. Speak as the controller, then as the pilot.',
  end: "Two transmissions. One understanding. That's Uniwave.",
} as const

export type CaptionId = keyof typeof CAPTIONS

/**
 * Caption pace, the same as the allpyq demo film: a word every 0.16 s with a 0.14 s breath after each
 * phrase (about 300 words a minute), and the story moves on once the last word has landed.
 */
export const PACE = { start: 0.18, word: 0.16, pause: 0.14, after: 0.14 }

/** When each word of a caption arrives, and when the caption has been read. */
export function captionTimes(text: string): { words: Array<{ text: string; at: number }>; done: number } {
  let t = PACE.start
  const words = text.split(' ').map((w) => {
    const at = t
    t += PACE.word + (/[.,?:;!]$/.test(w) ? PACE.pause : 0)
    return { text: w, at }
  })
  return { words, done: t + PACE.after }
}
