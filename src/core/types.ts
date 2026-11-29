/** The four answers Uniwave ever gives about one critical detail. */
export type Verdict = 'agrees' | 'contradicts' | 'missing' | 'unreadable'

export type ElementKind =
  | 'callsign'
  | 'action'
  | 'runway'
  | 'turn'
  | 'heading'
  | 'vertical'
  | 'altitude'
  | 'frequency'
  | 'squawk'
  | 'qnh'

/** One transcribed word. Times are seconds from the start of the transmission. */
export interface Word {
  text: string
  start?: number
  end?: number
  /** True when the audio under this word was overlapped, clipped or reported unreadable. */
  masked?: boolean
}

export interface ClearanceElement {
  kind: ElementKind
  /** Canonical value used for comparison, such as `hold-short`, `23L` or `127.850`. */
  value: string
  /** Short human form, such as `hold short`, `23L` or `127.85`. */
  display: string
  /** Indexes into the source words, so masks and replays can find the spoken span. */
  words: number[]
  /** Set when the words were a near miss snapped to ICAO phraseology, such as "light up and wait". */
  heardAs?: string
}

export interface ElementResult {
  kind: ElementKind
  expected: ClearanceElement
  heard?: ClearanceElement
  verdict: Verdict
}

export type Overall = 'aligned' | 'contradiction' | 'check'

export interface Comparison {
  results: ElementResult[]
  overall: Overall
}

export type MaskReason = 'overlap' | 'clipping'

export interface Mask {
  start: number
  end: number
  reason: MaskReason
}
