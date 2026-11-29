import type { Mask, MaskReason, Word } from '../core/types'
import raw from './clips.generated.json'
import type { Speaker } from './lines'

/** One prerecorded radio clip with the transcript and masks measured from its audio by `pnpm voices`. */
export interface Clip {
  id: string
  station: string
  speaker: Speaker
  text: string
  duration: number
  transcript: string
  words: Word[]
  masks: Mask[]
}

export type ClipId = keyof typeof raw

const reasonOf = (r: string): MaskReason => (r === 'clipping' ? 'clipping' : 'overlap')
const speakerOf = (s: string): Speaker => (s === 'tower' || s === 'pilot' ? s : 'other')

export function clip(id: ClipId): Clip {
  const c = raw[id]
  return { ...c, id, speaker: speakerOf(c.speaker), masks: c.masks.map((m) => ({ ...m, reason: reasonOf(m.reason) })) }
}

export const clipUrl = (id: ClipId) => `/voices/${id}.mp3`
