import { useRef } from 'react'
import type { Hearback } from '../core/compare'
import type { Word } from '../core/types'
import type { Role, Transmission } from '../story/director'
import { useFrame } from './hooks'

type Mark = 'contradicts' | 'missing' | 'masked' | null

/** Which words to mark, from the comparison: what came back wrong, what never came back. */
function marksFor(role: Role, words: Word[], result: Hearback | undefined): Mark[] {
  const marks: Mark[] = words.map((w) => (w.masked ? 'masked' : null))
  if (!result) return marks
  for (const r of result.results) {
    const el = role === 'pilot' ? r.heard : r.expected
    if (!el) continue
    const tone: Mark = r.verdict === 'contradicts' ? 'contradicts' : r.verdict === 'missing' && role === 'tower' ? 'missing' : null
    if (tone) for (const i of el.words) marks[i] = tone
  }
  if (role === 'pilot') result.readback.words.forEach((w, i) => w.masked && (marks[i] = 'masked'))
  return marks
}

type Fix = { end: number; text: string; heardAs: string }

/** Words the checker snapped (a dropped callsign digit, near-miss phraseology), keyed by their first word. */
function fixesFor(role: Role, words: Word[], result: Hearback | undefined): Map<number, Fix> {
  const fixes = new Map<number, Fix>()
  for (const r of result?.results ?? []) {
    const el = role === 'pilot' ? r.heard : r.expected
    if (!el?.heardAs || el.words.length === 0) continue
    const start = Math.min(...el.words)
    const end = Math.max(...el.words)
    const first = words[start]?.text ?? ''
    const text = first[0] && first[0] !== first[0].toLowerCase() ? el.display[0].toUpperCase() + el.display.slice(1) : el.display
    fixes.set(start, { end, text: text + (words[end]?.text.match(/[.,?!;:]+$/)?.[0] ?? ''), heardAs: el.heardAs })
  }
  return fixes
}

/** One radio call as a speech bubble, its words revealed in step with the audio. */
export function Balloon({ t, result }: { t: Transmission; result?: Hearback }) {
  const box = useRef<HTMLParagraphElement>(null)
  const words = shownWords(t, result)
  const marks = marksFor(t.role, words, result)
  const fixes = fixesFor(t.role, words, result)
  let skipTo = -1

  useFrame((now) => {
    const el = box.current
    if (!el || t.startedAt === null) return
    const elapsed = now - t.startedAt
    el.querySelectorAll<HTMLElement>('[data-start]').forEach((w) => {
      w.style.opacity = Number(w.dataset.start) <= elapsed + 0.05 ? '1' : '0.22'
    })
  })

  return (
    <div
      className={`max-w-[min(340px,100%)] animate-[rise_.3s_ease-out] rounded-2xl bg-balloon px-3 py-2 shadow-[0_8px_20px_rgb(0_0_0/0.1)] backdrop-blur-sm sm:px-4 sm:py-2.5 ${t.role === 'tower' ? 'rounded-bl-md' : 'rounded-br-md'}`}
      title={t.station}
    >
      <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-muted sm:text-[12px]">
        {t.live && <span className="size-1.5 animate-pulse rounded-full bg-crimson" />}
        {t.role === 'tower' ? 'Controller' : 'Captain'}
      </div>
      <p ref={box} className="text-[11px] font-bold leading-snug sm:text-[16px]" aria-live={t.live ? 'polite' : undefined}>
        {words.length === 0 && t.live && <span className="text-muted">Listening</span>}
        {words.map((w, i) => {
          if (i <= skipTo) return null
          const fix = fixes.get(i)
          if (fix) skipTo = fix.end
          return (
            <span key={i} data-start={t.startedAt === null || w.start === undefined ? undefined : w.start} className="transition-opacity duration-150">
              {i > 0 && !w.text.startsWith('-') ? ' ' : ''}
              {fix ? (
                <span title={`Heard as "${fix.heardAs}"`} className="cursor-help underline decoration-dotted decoration-1 underline-offset-4">
                  <Word text={fix.text} mark={marks[i]} />
                </span>
              ) : (
                <Word text={w.text} mark={marks[i]} />
              )}
            </span>
          )
        })}
      </p>
    </div>
  )
}

const shownWords = (t: Transmission, result?: Hearback) => (result ? (t.role === 'pilot' ? result.readback : result.controller).words : t.words)

function Word({ text, mark }: { text: string; mark: Mark }) {
  if (mark === 'masked') return <span className="hatch px-0.5">{text}</span>
  if (mark === 'contradicts') return <span className="font-extrabold text-crimson">{text}</span>
  if (mark === 'missing') return <span className="underline decoration-amber decoration-2 underline-offset-4">{text}</span>
  return <>{text}</>
}
