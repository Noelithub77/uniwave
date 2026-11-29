import { IconMicrophone, IconMicrophoneOff } from '@tabler/icons-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { micSupport } from '../speech/mic'
import { COOLDOWN, type Role } from '../story/director'
import { useDirector, useFrame, useStage } from './hooks'

const R = 34
const C = 2 * Math.PI * R

/**
 * Push to talk. Hold to speak, or tap once to start and again to stop. The ring around it is the
 * cooldown: when it runs out, the scripted line plays by itself.
 */
export function TalkButton({ role, deadline, cooldown = COOLDOWN }: { role: Role; deadline?: number | null; cooldown?: number }) {
  const d = useDirector()
  const talking = useStage((s) => s.talking === role)
  const ring = useRef<SVGCircleElement>(null)
  const downAt = useRef(0)
  const latched = useRef(false)
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    const s = micSupport()
    setSupported(s.speech || s.record)
  }, [])

  useFrame((now) => {
    const left = deadline == null ? 1 : Math.max(0, Math.min(1, (deadline - now) / cooldown))
    ring.current?.setAttribute('stroke-dashoffset', String(C * (1 - left)))
  })

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    if (latched.current) {
      latched.current = false
      void d.talk(false, role)
      return
    }
    downAt.current = performance.now()
    void d.talk(true, role)
  }

  const up = () => {
    if (!talking) return
    if (performance.now() - downAt.current < 250) {
      latched.current = true
      return
    }
    void d.talk(false, role)
  }

  return (
    <button
      type="button"
      disabled={!supported}
      onPointerDown={down}
      onPointerUp={up}
      onContextMenu={(e) => e.preventDefault()}
      aria-pressed={talking}
      aria-label={supported ? 'Hold to talk' : 'No microphone in this browser'}
      title={supported ? 'Hold to talk, or tap to start and stop. Space works too.' : 'No microphone in this browser'}
      className="relative grid size-[76px] shrink-0 touch-none select-none place-items-center rounded-full disabled:opacity-40"
    >
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
        <circle cx="38" cy="38" r={R} fill="none" stroke="var(--rule)" strokeWidth="3" />
        {deadline !== undefined && <circle ref={ring} cx="38" cy="38" r={R} fill="none" stroke="var(--ink)" strokeWidth="3" strokeDasharray={C} strokeLinecap="round" />}
      </svg>
      <span
        className="grid size-14 place-items-center rounded-full transition-transform duration-150"
        style={{ background: talking ? 'var(--crimson)' : 'var(--ink)', color: 'var(--page-1)', transform: talking ? 'scale(1.08)' : undefined }}
      >
        {supported ? <IconMicrophone size={26} stroke={2} /> : <IconMicrophoneOff size={26} stroke={2} />}
      </span>
    </button>
  )
}

/** The teleprompter for an interactive beat. */
export function Cue() {
  const d = useDirector()
  const cue = useStage((s) => s.cue)
  if (!cue) return null
  return (
    <section key={cue.key} className="soft flex items-center gap-4 px-4 py-3 sm:gap-6 sm:px-6 sm:py-4" aria-label="Your turn">
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-extrabold text-muted">Say as {cue.station}</div>
        <p className="mt-0.5 text-lg font-bold leading-snug sm:text-[22px]">{cue.line}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-semibold">
          {cue.missing.length > 0 && (
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="text-amber-ink">Not heard</span>
              {cue.missing.map((m) => (
                <span key={m} className="rounded-full px-2 py-0.5 text-amber-ink" style={{ background: 'color-mix(in oklab, var(--amber) 16%, transparent)' }}>
                  {m}
                </span>
              ))}
            </span>
          )}
          <button type="button" onClick={() => d.sendWithoutMic()} className="text-muted underline decoration-rule underline-offset-4 hover:text-ink">
            Send without mic
          </button>
        </div>
      </div>
      <TalkButton role="tower" deadline={cue.deadline} />
    </section>
  )
}
