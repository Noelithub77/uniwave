import { splitWords, tokenize, type Token } from './tokens'
import type { ClearanceElement, ElementKind, Word } from './types'

const TELEPHONY: Array<[string[], string, string]> = [
  [['air', 'india'], 'AIC', 'Air India'],
  [['independent', 'air'], 'IDN', 'Independent Air'],
  [['indigo'], 'IGO', 'IndiGo'],
  [['akasa'], 'AKJ', 'Akasa'],
  [['spicejet'], 'SEJ', 'SpiceJet'],
  [['spice', 'jet'], 'SEJ', 'SpiceJet'],
  [['vistara'], 'VTI', 'Vistara'],
  [['qantas'], 'QFA', 'Qantas'],
  [['jetstar'], 'JST', 'Jetstar'],
  [['speedbird'], 'BAW', 'Speedbird'],
  [['emirates'], 'UAE', 'Emirates'],
  [['piper'], 'PIPER', 'Piper'],
  [['cessna'], 'CESSNA', 'Cessna'],
  [['november'], 'N', 'November'],
]

const NATO: Record<string, string> = {
  alpha: 'A', alfa: 'A', bravo: 'B', charlie: 'C', delta: 'D', echo: 'E', foxtrot: 'F', golf: 'G',
  hotel: 'H', india: 'I', juliet: 'J', juliett: 'J', kilo: 'K', lima: 'L', mike: 'M', november: 'N',
  oscar: 'O', papa: 'P', quebec: 'Q', romeo: 'R', sierra: 'S', tango: 'T', uniform: 'U', victor: 'V',
  whiskey: 'W', whisky: 'W', xray: 'X', yankee: 'Y', zulu: 'Z',
}

const ACTIONS: Array<[string[], string, string]> = [
  [['hold', 'short'], 'hold-short', 'hold short'],
  [['holding', 'short'], 'hold-short', 'hold short'],
  [['hold', 'position'], 'hold-position', 'hold position'],
  [['holding', 'position'], 'hold-position', 'hold position'],
  [['line', 'up', 'and', 'wait'], 'line-up-wait', 'line up and wait'],
  [['lining', 'up', 'and', 'wait'], 'line-up-wait', 'line up and wait'],
  [['line', 'up'], 'line-up-wait', 'line up and wait'],
  [['cleared', 'for', 'take', 'off'], 'takeoff', 'cleared for takeoff'],
  [['cleared', 'for', 'takeoff'], 'takeoff', 'cleared for takeoff'],
  [['cleared', 'takeoff'], 'takeoff', 'cleared for takeoff'],
  [['cleared', 'to', 'land'], 'land', 'cleared to land'],
  [['cleared', 'land'], 'land', 'cleared to land'],
  [['go', 'around'], 'go-around', 'go around'],
  [['going', 'around'], 'go-around', 'go around'],
  [['continue', 'approach'], 'continue', 'continue approach'],
  [['cross'], 'cross', 'cross'],
  [['crossing'], 'cross', 'cross'],
]

const VERTICAL: Record<string, string> = {
  climb: 'climb', climbing: 'climb', descend: 'descend', descending: 'descend', descent: 'descend',
}
const SIDES: Record<string, string> = { left: 'L', right: 'R', center: 'C' }

function wordsOf(tokens: Token[], from: number, to: number): number[] {
  return [...new Set(tokens.slice(from, to).flatMap((t) => t.words))]
}

function matchAt(tokens: Token[], i: number, phrase: string[]): boolean {
  return phrase.every((p, k) => tokens[i + k]?.text === p && tokens[i + k].number === undefined)
}

function isFrequency(n: string): string | null {
  const [whole, frac = ''] = n.split('.')
  const w = Number(whole)
  if (frac && w >= 118 && w <= 137) return n
  // "one two seven eight five" spoken without "decimal"
  if (!frac && /^1(1[89]|2\d|3[0-7])\d{1,3}$/.test(whole)) return `${whole.slice(0, 3)}.${whole.slice(3)}`
  return null
}

export function parseClearance(input: string | Word[]): { elements: ClearanceElement[]; words: Word[] } {
  const source: Word[] = typeof input === 'string' ? splitWords(input) : input
  const { tokens, words } = tokenize(source)
  const found = new Map<ElementKind, ClearanceElement>()
  const add = (kind: ElementKind, value: string, display: string, from: number, to: number) => {
    if (!found.has(kind)) found.set(kind, { kind, value, display, words: wordsOf(tokens, from, to) })
  }

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]

    const tel = TELEPHONY.find(([p]) => matchAt(tokens, i, p))
    if (tel && tokens[i + tel[0].length]?.number) {
      let j = i + tel[0].length
      const num = tokens[j].number!.replace('.', '')
      j++
      let letters = ''
      while (tokens[j] && !tokens[j].number && NATO[tokens[j].text] && letters.length < 3) letters += NATO[tokens[j++].text]
      add('callsign', `${tel[1]}${num}${letters}`, `${tel[2]} ${num}${letters}`, i, j)
      i = j - 1
      continue
    }

    const act = ACTIONS.find(([p]) => matchAt(tokens, i, p))
    if (act) {
      const end = i + act[0].length
      const crossOk = act[1] !== 'cross' || ['runway', 'the'].includes(tokens[end]?.text ?? '')
      if (crossOk) {
        add('action', act[1], act[2], i, end)
        i = end - 1
        continue
      }
    }

    if (t.text === 'runway' && tokens[i + 1]?.number) {
      const n = Number(tokens[i + 1].number)
      if (Number.isInteger(n) && n >= 1 && n <= 36) {
        const side = SIDES[tokens[i + 2]?.text ?? '']
        const value = `${String(n).padStart(2, '0')}${side ?? ''}`
        add('runway', value, value, i, side ? i + 3 : i + 2)
        i += side ? 2 : 1
        continue
      }
    }

    if ((t.text === 'turn' || t.text === 'turning') && SIDES[tokens[i + 1]?.text ?? ''] && tokens[i + 1].text !== 'center') {
      add('turn', tokens[i + 1].text, tokens[i + 1].text, i, i + 2)
      i += 1
      continue
    }
    if ((t.text === 'left' || t.text === 'right') && tokens[i + 1]?.text === 'heading') {
      add('turn', t.text, t.text, i, i + 1)
      continue
    }

    if (t.text === 'heading' && tokens[i + 1]?.number) {
      const h = String(Math.round(Number(tokens[i + 1].number))).padStart(3, '0')
      add('heading', h, h, i, i + 2)
      i += 1
      continue
    }

    if (VERTICAL[t.text]) {
      add('vertical', VERTICAL[t.text], VERTICAL[t.text], i, i + 1)
      continue
    }

    if (t.text === 'flight' && tokens[i + 1]?.text === 'level' && tokens[i + 2]?.number) {
      const fl = String(Number(tokens[i + 2].number)).padStart(3, '0')
      add('altitude', `FL${fl}`, `FL${fl}`, i, i + 3)
      i += 2
      continue
    }

    if ((t.text === 'squawk' || t.text === 'transponder') && tokens[i + 1]?.number?.length === 4) {
      add('squawk', tokens[i + 1].number!, tokens[i + 1].number!, i, i + 2)
      i += 1
      continue
    }

    if (t.text === 'qnh' && tokens[i + 1]?.number) {
      add('qnh', tokens[i + 1].number!, tokens[i + 1].number!, i, i + 2)
      i += 1
      continue
    }

    if (t.number) {
      const freq = isFrequency(t.number)
      if (freq) {
        const value = Number(freq).toFixed(3)
        add('frequency', value, freq, i, i + 1)
        continue
      }
      const next = tokens[i + 1]?.text
      if (next === 'degrees') {
        const h = String(Math.round(Number(t.number))).padStart(3, '0')
        add('heading', h, h, i, i + 2)
        i += 1
        continue
      }
      const recent = tokens.slice(Math.max(0, i - 3), i).map((x) => x.text)
      const afterVertical = recent.some((x) => VERTICAL[x] || x === 'maintain' || x === 'altitude')
      const n = Number(t.number)
      if (next === 'feet' || next === 'ft' || (afterVertical && n >= 500)) {
        add('altitude', String(n), `${n.toLocaleString('en-US')} ft`, i, next === 'feet' || next === 'ft' ? i + 2 : i + 1)
      }
    }
  }

  return { elements: [...found.values()], words }
}
