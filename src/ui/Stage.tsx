import { IconPencil, IconPlayerPlayFilled, IconRotateClockwise } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { Director, type Field } from '../story/director'
import { SCENES } from '../story/scenes'
import { CaptionView } from './CaptionView'
import { Mark } from './Mark'
import { Sandbox } from './Sandbox'
import { SCENE, SceneView } from './SceneView'
import { Scenery } from './Scenery'
import { DirectorContext, useDirector, useStage } from './hooks'
import { Cue } from './Talk'
import { TopBar, type Theme } from './TopBar'

const FIELD_LABEL: Record<Field, string> = { runway: 'Runway', hudson: 'New York', sydney: 'Sydney', azores: 'Azores' }
const THEME_KEY = 'uniwave-theme'
const AUTOSTART = 3
const SCENE_RATIO = SCENE.width / SCENE.height

export function Stage() {
  const [director] = useState(() => new Director(SCENES))
  return (
    <DirectorContext.Provider value={director}>
      <Screen />
    </DirectorContext.Provider>
  )
}

function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>('light')
  useEffect(() => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem(THEME_KEY)
    } catch {}
    setTheme(saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light')
  }, [])
  const toggle = () =>
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {}
      return next
    })
  return [theme, toggle]
}

function Screen() {
  const d = useDirector()
  const [theme, toggleTheme] = useTheme()
  const light = useStage((s) => s.light)
  const started = useStage((s) => s.started)

  useEffect(() => {
    document.documentElement.dataset.light = theme === 'dark' ? 'night' : light
  }, [theme, light])

  // Browsers hold sound back until the first tap or key press, so every one is a chance to let it out.
  useEffect(() => {
    const unlock = () => d.unlock()
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [d])

  // Space is push to talk whenever there is something to say.
  useEffect(() => {
    const role = () => {
      const s = d.get()
      if (s.cue) return 'tower'
      if (s.sandbox) return s.tower && !s.tower.live && !s.pilot ? 'pilot' : 'tower'
      return null
    }
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || typing(e)) return
      const r = role()
      if (!r) return
      e.preventDefault()
      void d.talk(true, r)
    }
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typing(e) || !d.get().talking) return
      e.preventDefault()
      void d.talk(false, d.get().talking ?? 'tower')
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [d])

  return (
    <main className="mx-auto grid h-dvh max-w-6xl grid-rows-[auto_minmax(180px,1fr)_auto] gap-3 px-4 py-3 sm:gap-4 sm:py-4">
      <TopBar theme={theme} onTheme={toggleTheme} />
      {/* The scene keeps its shape and shrinks to whatever height is left, so nothing needs a scroll. */}
      <div className="min-h-0" style={{ containerType: 'size' }}>
        <div className="relative mx-auto" style={{ width: `min(100cqw, ${SCENE_RATIO * 100}cqh)`, aspectRatio: SCENE_RATIO }}>
          <SceneView />
          {!started && <Start />}
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,120px)_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-6">
        <FieldInset />
        <div className="grid min-w-0 gap-3">
          <CaptionView />
          <Actions />
        </div>
      </div>
    </main>
  )
}

/** The airfield from above, so the plane's moves are easy to follow. */
function FieldInset() {
  const field = useStage((s) => s.field)
  const plane = useStage((s) => s.plane)
  const traffic = useStage((s) => s.traffic)
  return (
    <div className="panel aspect-[16/10]">
      <Scenery art={field} plane={plane} traffic={traffic} />
      <span className="absolute left-3 top-2.5 text-[12px] font-extrabold text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.45)]">{FIELD_LABEL[field]}</span>
    </div>
  )
}

function Actions() {
  const d = useDirector()
  const sandbox = useStage((s) => s.sandbox)
  const ended = useStage((s) => s.ended)
  if (sandbox) return <Sandbox />
  if (!ended) return <Cue />
  const free = d.scenes.findIndex((s) => s.id === 'sandbox')
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => d.goto(0)} className="flex h-12 items-center gap-2 rounded-full px-6 text-[16px] font-extrabold shadow-md" style={{ background: 'var(--ink)', color: 'var(--page-1)' }}>
        <IconRotateClockwise size={19} /> Watch again
      </button>
      <button type="button" onClick={() => d.goto(free)} className="soft flex h-12 items-center gap-2 rounded-full px-6 text-[16px] font-extrabold">
        <IconPencil size={19} /> Try your own
      </button>
    </div>
  )
}

const RING = 2 * Math.PI * 52

/** The title, with a ring that fills while nobody moves. When it closes, the story starts on its own. */
function Start() {
  const d = useDirector()
  const [round, setRound] = useState(0)

  useEffect(() => {
    let timer = window.setTimeout(() => d.start(), AUTOSTART * 1000)
    const restart = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => d.start(), AUTOSTART * 1000)
      setRound((r) => r + 1)
    }
    const events = ['pointermove', 'keydown', 'wheel', 'touchstart'] as const
    for (const e of events) window.addEventListener(e, restart, { passive: true })
    return () => {
      window.clearTimeout(timer)
      for (const e of events) window.removeEventListener(e, restart)
    }
  }, [d])

  return (
    <div className="absolute inset-0 z-10 grid place-items-center rounded-[28px] p-4" style={{ background: 'color-mix(in oklab, var(--page-1) 50%, transparent)', backdropFilter: 'blur(6px)' }}>
      <div className="grid justify-items-center text-center">
        <div className="flex items-center gap-3">
          <Mark size={46} />
          <h1 className="text-[34px] font-black tracking-tight sm:text-[42px]">Uniwave</h1>
        </div>
        <p className="mt-1 text-[17px] font-semibold text-muted sm:text-[19px]">Two transmissions. One understanding.</p>
        <button type="button" onClick={() => d.start()} autoFocus aria-label="Play" className="relative mt-7 grid size-[120px] place-items-center transition-transform duration-200 hover:scale-[1.05] active:scale-[0.97]">
          <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="color-mix(in oklab, var(--ink) 14%, transparent)" strokeWidth="4" />
            <circle key={round} cx="60" cy="60" r="52" fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" strokeDasharray={RING} className="autostart-ring" style={{ animationDuration: `${AUTOSTART}s` }} />
          </svg>
          <span className="grid size-[92px] place-items-center rounded-full shadow-lg" style={{ background: 'var(--ink)', color: 'var(--page-1)' }}>
            <IconPlayerPlayFilled size={38} className="translate-x-0.5" />
          </span>
        </button>
      </div>
    </div>
  )
}
