import { parseClearance, type ParseContext } from './parse'
import { splitWords } from './tokens'
import type { ClearanceElement, Comparison, ElementResult, Mask, Overall, Word } from './types'

/** Marks every word whose timing overlaps a mask, so it can never count as heard. */
export function applyMasks(words: Word[], masks: Mask[]): Word[] {
  if (!masks.length) return words
  return words.map((w) => {
    const { start, end } = w
    if (start === undefined || end === undefined) return w
    const hit = masks.some((m) => start < m.end && end > m.start)
    return hit ? { ...w, masked: true } : w
  })
}

function overallOf(results: ElementResult[]): Overall {
  if (results.some((r) => r.verdict === 'contradicts')) return 'contradiction'
  if (results.some((r) => r.verdict !== 'agrees')) return 'check'
  return 'aligned'
}

/**
 * Compares what the controller said with what the pilot read back, detail by detail.
 * A detail under masked audio is unreadable, never guessed: that is the Santa Maria lesson.
 */
export function compareElements(
  expected: ClearanceElement[],
  heard: ClearanceElement[],
  readbackWords: Word[],
): Comparison {
  const anyMask = readbackWords.some((w) => w.masked)
  const results: ElementResult[] = expected.map((e) => {
    const h = heard.find((x) => x.kind === e.kind)
    if (!h) return { kind: e.kind, expected: e, verdict: anyMask ? 'unreadable' : 'missing' }
    if (h.words.some((i) => readbackWords[i]?.masked)) return { kind: e.kind, expected: e, heard: h, verdict: 'unreadable' }
    return { kind: e.kind, expected: e, heard: h, verdict: h.value === e.value ? 'agrees' : 'contradicts' }
  })
  return { results, overall: overallOf(results) }
}

export interface Hearback extends Comparison {
  controller: { elements: ClearanceElement[]; words: Word[] }
  readback: { elements: ClearanceElement[]; words: Word[] }
}

/** The whole check: parse both transmissions, apply audio masks to the readback, compare. */
export function checkReadback(controller: string | Word[], readback: string | Word[], masks: Mask[] = [], ctx: ParseContext = {}): Hearback {
  const c = parseClearance(controller, ctx)
  const rbWords = typeof readback === 'string' ? splitWords(readback) : readback
  const r = parseClearance(applyMasks(rbWords, masks), ctx)
  return { ...compareElements(c.elements, r.elements, r.words), controller: c, readback: r }
}
