import { IconArrowRight } from '@tabler/icons-react'
import { useRef, useState } from 'react'
import type { Role } from '../story/director'
import { useDirector, useFrame, useStage } from './hooks'
import { TalkButton } from './Talk'

const SIDES: Array<{ role: Role; label: string; example: string }> = [
  { role: 'tower', label: 'Controller', example: 'IndiGo 3201, descend flight level 80' },
  { role: 'pilot', label: 'Captain', example: 'Descend flight level 90, IndiGo 3201' },
]

/** Any clearance and any readback, spoken or typed. */
export function Sandbox() {
  const d = useDirector()
  const autoAt = useStage((s) => s.autoAt)
  const finish = d.scenes.findIndex((s) => s.id === 'end')
  return (
    <section className="soft grid gap-3 px-4 py-3 sm:px-6 sm:py-4" aria-label="Your frequency">
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-6">
        {SIDES.map((s) => (
          <Side key={s.role} {...s} />
        ))}
      </div>
      <div className="flex items-center justify-end gap-4 text-[13px] font-semibold">
        {autoAt !== null && <AutoHint at={autoAt} />}
        <button type="button" onClick={() => d.goto(finish)} className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-muted hover:bg-[color-mix(in_oklab,var(--ink)_8%,transparent)] hover:text-ink">
          Finish <IconArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}

function Side({ role, label, example }: { role: Role; label: string; example: string }) {
  const d = useDirector()
  const [text, setText] = useState('')
  return (
    <form
      className="flex items-center gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) d.typed(role, text.trim())
        setText('')
      }}
    >
      <TalkButton role={role} />
      <label className="min-w-0 flex-1">
        <span className="text-[12px] font-extrabold text-muted">{label}</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={example}
          className="mt-0.5 w-full rounded-xl border border-rule bg-transparent px-3 py-2 text-[15px] font-semibold outline-none placeholder:text-muted/60 focus:border-[color-mix(in_oklab,var(--ink)_40%,transparent)]"
        />
      </label>
    </form>
  )
}

/** A quiet countdown to the example exchange, for the self-playing film. */
function AutoHint({ at }: { at: number }) {
  const label = useRef<HTMLSpanElement>(null)
  useFrame((now) => {
    if (label.current) label.current.textContent = `${Math.max(0, Math.ceil(at - now))}`
  })
  return (
    <span className="flex items-center gap-1.5 text-muted" title="An example plays unless you start first">
      Example in <span ref={label} className="font-mono" />
    </span>
  )
}
