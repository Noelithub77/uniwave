import { IconPlayerPlay, IconRepeat } from '@tabler/icons-react'
import type { Verdict } from '../core/types'
import type { Card } from '../story/director'
import { glyphSvg } from '../visuals/wave'
import { Mark } from './Mark'
import { useDirector } from './hooks'

const LEGEND: Array<[Verdict, string, string]> = [
  ['agrees', 'Agrees', 'The same detail came back'],
  ['contradicts', 'Contradicts', 'A different detail came back'],
  ['missing', 'Missing', 'The detail never came back'],
  ['unreadable', 'Unreadable', 'The radio could not carry it'],
]

export function Glyph({ v }: { v: Verdict }) {
  return <span className="inline-block" dangerouslySetInnerHTML={{ __html: glyphSvg(v, `glyph-${v}`) }} />
}

/** Title, incident and case cards float over the panels, one idea at a time. */
export function CardView({ card }: { card: Card }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center p-4" style={{ background: 'color-mix(in oklab, var(--page-1) 55%, transparent)', backdropFilter: 'blur(6px)' }}>
      <div key={card.title} className="soft w-full max-w-md animate-[rise_.5s_ease-out] px-6 py-6 text-center sm:px-8 sm:py-7">
        {card.kind === 'title' && <TitleCard card={card} />}
        {(card.kind === 'incident' || card.kind === 'case') && (
          <>
            {card.verdict && (
              <div className="mb-3 flex justify-center">
                <Glyph v={card.verdict} />
              </div>
            )}
            <h2 className="text-2xl font-black sm:text-[28px]">{card.title}</h2>
            {card.body && <p className="mt-1.5 text-[17px] font-semibold text-muted">{card.body}</p>}
          </>
        )}
        {card.kind === 'debrief' && <Debrief card={card} />}
      </div>
    </div>
  )
}

function TitleCard({ card }: { card: Card }) {
  return (
    <>
      <div className="flex items-center justify-center gap-3">
        <Mark size={44} />
        <span className="text-[34px] font-black tracking-tight">{card.title}</span>
      </div>
      {card.body && <p className="mt-2 text-[17px] font-semibold text-muted">{card.body}</p>}
    </>
  )
}

function Debrief({ card }: { card: Card }) {
  const d = useDirector()
  const sandbox = d.scenes.findIndex((s) => s.id === 'sandbox')
  return (
    <>
      <h2 className="text-[22px] font-black leading-tight sm:text-2xl">{card.title}</h2>
      <ul className="mt-5 grid gap-3 text-left">
        {LEGEND.map(([v, word, meaning]) => (
          <li key={v} className="flex items-center gap-4">
            <Glyph v={v} />
            <span>
              <span className="block font-extrabold">{word}</span>
              <span className="block text-[14px] font-semibold text-muted">{meaning}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-center gap-2">
        <button type="button" onClick={() => d.goto(0)} className="flex items-center gap-2 rounded-xl px-4 py-2 font-bold" style={{ background: 'var(--ink)', color: 'var(--page-1)' }}>
          <IconRepeat size={18} /> Watch again
        </button>
        <button type="button" onClick={() => d.goto(sandbox)} className="flex items-center gap-2 rounded-xl px-4 py-2 font-bold text-ink hover:bg-[color-mix(in_oklab,var(--ink)_8%,transparent)]">
          <IconPlayerPlay size={18} /> Try your own
        </button>
      </div>
    </>
  )
}
