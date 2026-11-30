import { IconMicrophone, IconPencil, IconPlayerPlayFilled, IconRotateClockwise } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { Director, type Field } from '../story/director'
import { SCENES } from '../story/scenes'
import { CaptionView } from './CaptionView'
import { Mark } from './Mark'
import { Sandbox } from './Sandbox'
import { SceneView } from './SceneView'
import { Scenery } from './Scenery'
import { DirectorContext, useDirector, useStage } from './hooks'
import { Cue } from './Talk'
import { TopBar, type Theme } from './TopBar'
import { STAGE } from '../visuals/stage'

const FIELD_LABEL: Record<Field, string> = { runway: 'Runway', hudson: 'New York', sydney: 'Sydney', azores: 'Azores' }
const THEME_KEY = 'uniwave-theme'
/** Seconds the title card counts down before the story starts by itself. */
const AUTOSTART = 3
const SCENE_RATIO = STAGE.width / STAGE.height
/** The page's widest content, `max-w-6xl`, so the scene's row never grows taller than the scene. */
const MAX_WIDTH = 1152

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
    <main className="mx-auto flex h-dvh max-w-6xl flex-col gap-3 px-4 py-3 sm:gap-4 sm:py-4">
      <TopBar theme={theme} onTheme={toggleTheme} />
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 sm:gap-4">
        {/* The scene keeps its shape and shrinks to the height left over, so nothing needs a scroll. */}
        <div className="min-h-[180px] flex-1" style={{ containerType: 'size', maxHeight: `calc(min(100vw, ${MAX_WIDTH}px) / ${SCENE_RATIO} - 32px / ${SCENE_RATIO})` }}>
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

/**
 * The title and two ways in. Watching starts by itself after a short countdown; a click on either
 * button starts at once and is also what lets the browser play sound.
 */
function Start() {
  const d = useDirector()
  const free = d.scenes.findIndex((s) => s.id === 'sandbox')
  const [left, setLeft] = useState(AUTOSTART)

  useEffect(() => {
    if (left <= 0) return d.start()
    const timer = window.setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [left, d])

  return (
    <div className="absolute inset-0 z-10 grid place-items-center rounded-[28px] p-4" style={{ background: 'color-mix(in oklab, var(--page-1) 50%, transparent)', backdropFilter: 'blur(6px)' }}>
      <div className="grid justify-items-center text-center">
        <div className="flex items-center gap-3">
          <Mark size={46} />
          <h1 className="text-[34px] font-black tracking-tight sm:text-[42px]">Uniwave</h1>
        </div>
        <p className="mt-1 text-[17px] font-semibold text-muted sm:text-[19px]">Two transmissions. One understanding.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => d.start()} autoFocus className="relative flex h-13 items-center gap-2.5 overflow-hidden rounded-full px-7 text-[17px] font-extrabold shadow-lg transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]" style={{ background: 'var(--ink)', color: 'var(--page-1)' }}>
            <span aria-hidden="true" className="countdown absolute inset-0" style={{ background: 'color-mix(in oklab, var(--page-1) 16%, transparent)', animationDuration: `${AUTOSTART}s` }} />
            <IconPlayerPlayFilled size={20} className="relative" />
            <span className="relative">Watch the story</span>
            <span className="relative w-3 font-mono tabular-nums opacity-70" aria-live="polite">{Math.max(left, 1)}</span>
          </button>
          <button type="button" onClick={() => d.start(free)} className="soft flex h-13 items-center gap-2.5 rounded-full px-7 text-[17px] font-extrabold transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]">
            <IconMicrophone size={20} /> Try it yourself
          </button>
        </div>
      </div>
    </div>
  )
}
