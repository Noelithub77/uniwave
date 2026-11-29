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

/** The words of one transmission, revealed in step with the audio. They double as captions. */
export function Balloon({ t, result }: { t: Transmission; result?: Hearback }) {
  const box = useRef<HTMLParagraphElement>(null)
  const words = shownWords(t, result)
  const marks = marksFor(t.role, words, result)

  useFrame((now) => {
    const el = box.current
    if (!el || t.startedAt === null) return
    const elapsed = now - t.startedAt
    el.querySelectorAll<HTMLElement>('[data-start]').forEach((w) => {
      w.style.opacity = Number(w.dataset.start) <= elapsed + 0.05 ? '1' : '0.22'
    })
  })

  return (
    <div className="absolute inset-x-2.5 bottom-2.5 rounded-xl bg-balloon px-3 py-2 shadow-[0_6px_16px_rgb(0_0_0/0.12)] backdrop-blur-sm sm:inset-x-3 sm:bottom-3">
      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-muted">
        {t.live && <span className="size-1.5 animate-pulse rounded-full bg-crimson" />}
        {t.station}
      </div>
      <p ref={box} className="text-[13px] font-semibold leading-snug sm:text-[15px]" aria-live={t.live ? 'polite' : undefined}>
        {words.length === 0 && t.live && <span className="text-muted">Listening</span>}
        {words.map((w, i) => (
          <span key={i} data-start={t.startedAt === null || w.start === undefined ? undefined : w.start} className="transition-opacity duration-150">
            {i > 0 && !w.text.startsWith('-') ? ' ' : ''}
            <Word text={w.text} mark={marks[i]} />
          </span>
        ))}
      </p>
    </div>
  )
}

const shownWords = (t: Transmission, result?: Hearback) => (t.role === 'pilot' && result ? result.readback.words : t.words)

function Word({ text, mark }: { text: string; mark: Mark }) {
  if (mark === 'masked') return <span className="hatch px-0.5">{text}</span>
  if (mark === 'contradicts') return <span className="font-extrabold text-crimson">{text}</span>
  if (mark === 'missing') return <span className="underline decoration-amber decoration-2 underline-offset-4">{text}</span>
  return <>{text}</>
}
