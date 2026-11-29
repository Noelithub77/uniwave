import type { Word } from './types'

/**
 * Spoken ICAO numbers and phrases become a flat token stream. Digit runs merge into one number
 * token ("two three" -> 23, "one two seven decimal eight five" -> 127.85, "three thousand" -> 3000),
 * and every token remembers which source words it came from.
 */
export interface Token {
  text: string
  /** Digits for number tokens, with at most one decimal point. */
  number?: string
  words: number[]
}

const DIGIT: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', tree: '3', four: '4', fower: '4', five: '5', fife: '5',
  six: '6', seven: '7', eight: '8', ait: '8', nine: '9', niner: '9',
}
const TEEN: Record<string, string> = {
  ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15', sixteen: '16',
  seventeen: '17', eighteen: '18', nineteen: '19',
}
const TENS: Record<string, string> = {
  twenty: '2', thirty: '3', forty: '4', fifty: '5', sixty: '6', seventy: '7', eighty: '8', ninety: '9',
}
const DECIMAL = new Set(['decimal', 'point', 'dayseemal'])
const MASK_MARKERS = /^(\[.*\]|\(.*\)|\.\.\.|…|\*+|inaudible|unintelligible)$/

type Piece =
  | { type: 'digits'; value: string }
  | { type: 'tens'; value: string }
  | { type: 'hundred' | 'thousand' | 'decimal' }

function piece(raw: string): Piece | null {
  if (DIGIT[raw]) return { type: 'digits', value: DIGIT[raw] }
  if (TEEN[raw]) return { type: 'digits', value: TEEN[raw] }
  if (TENS[raw]) return { type: 'tens', value: TENS[raw] }
  if (raw === 'hundred') return { type: 'hundred' }
  if (raw === 'thousand') return { type: 'thousand' }
  if (DECIMAL.has(raw)) return { type: 'decimal' }
  if (/^\d+$/.test(raw)) return { type: 'digits', value: raw }
  return null
}

/** Splits raw transcript text into words, keeping numbers like 127.85 whole. */
export function splitWords(text: string): Word[] {
  return text
    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/°/g, ' degrees ')
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => ({ text: t }))
}

function clean(raw: string): { parts: string[]; boundary: boolean; masked: boolean } {
  const lower = raw.toLowerCase().trim()
  if (MASK_MARKERS.test(lower)) return { parts: [], boundary: true, masked: true }
  const boundary = /[,;:!?.]$/.test(lower)
  let t = lower.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')
  const parts: string[] = []
  // FL120 -> flight level 120, 23L -> 23 left, 127.85 stays one piece.
  const fl = /^fl(\d+)$/.exec(t)
  if (fl) return { parts: ['flight', 'level', fl[1]], boundary, masked: false }
  const rwy = /^(\d{1,2})([lrc])$/.exec(t)
  if (rwy) {
    const side = { l: 'left', r: 'right', c: 'center' }[rwy[2] as 'l' | 'r' | 'c']
    return { parts: [rwy[1], side], boundary, masked: false }
  }
  const dec = /^(\d+)\.(\d+)$/.exec(t)
  if (dec) return { parts: [dec[1], 'decimal', dec[2]], boundary, masked: false }
  t = t.replace(/-/g, ' ')
  for (const p of t.split(' ')) if (p) parts.push(p === 'centre' ? 'center' : p)
  return { parts, boundary, masked: false }
}

function compose(pieces: Piece[]): string {
  let total = 0
  let buf = ''
  let frac = ''
  let inFrac = false
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i]
    if (p.type === 'decimal') {
      inFrac = true
      continue
    }
    if (inFrac) {
      if (p.type === 'digits') frac += p.value
      else if (p.type === 'tens') frac += p.value + '0'
      continue
    }
    if (p.type === 'digits') buf += p.value
    else if (p.type === 'tens') {
      const next = pieces[i + 1]
      if (next?.type === 'digits' && next.value.length === 1 && next.value !== '0') {
        buf += p.value + next.value
        i++
      } else buf += p.value + '0'
    } else if (p.type === 'hundred') {
      total += Number(buf || '1') * 100
      buf = ''
    } else if (p.type === 'thousand') {
      total += Number(buf || '1') * 1000
      buf = ''
    }
  }
  const whole = total > 0 ? String(total + Number(buf || '0')) : buf
  return inFrac ? `${whole}.${frac}` : whole
}

export function tokenize(words: Word[]): { tokens: Token[]; words: Word[] } {
  const out: Token[] = []
  const marked = words.map((w) => ({ ...w }))
  let run: { pieces: Piece[]; words: number[]; text: string[] } | null = null
  const flush = () => {
    if (!run) return
    const number = compose(run.pieces)
    if (number && number !== '.') out.push({ text: run.text.join(' '), number, words: [...new Set(run.words)] })
    run = null
  }
  marked.forEach((w, wi) => {
    const { parts, boundary, masked } = clean(w.text)
    if (masked) {
      marked[wi].masked = true
      flush()
      return
    }
    for (const part of parts) {
      const pc = piece(part)
      // A lone decimal word only counts inside a number.
      if (pc && !(pc.type === 'decimal' && !run)) {
        run ??= { pieces: [], words: [], text: [] }
        run.pieces.push(pc)
        run.words.push(wi)
        run.text.push(part)
      } else {
        flush()
        out.push({ text: part, words: [wi] })
      }
    }
    if (boundary) flush()
  })
  flush()
  return { tokens: out, words: marked }
}
