import { IconPlayerPlayFilled } from '@tabler/icons-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Director, type Field } from '../story/director'
import { SCENES } from '../story/scenes'
import { Balloon } from './Balloon'
import { CardView } from './CardView'
import { Mark } from './Mark'
import { Sandbox } from './Sandbox'
import { Scenery, type Art } from './Scenery'
import { DirectorContext, useDirector, useStage } from './hooks'
import { Cue } from './Talk'
import { TopBar, type Theme } from './TopBar'
import { WaveStrip } from './WaveStrip'

const FIELD_LABEL: Record<Field, string> = { runway: 'Runway 23', hudson: 'Over the Hudson', sydney: 'Go-around', azores: 'Approach' }
const THEME_KEY = 'uniwave-theme'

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
  const sandbox = useStage((s) => s.sandbox)

  useEffect(() => {
    document.documentElement.dataset.light = theme === 'dark' ? 'night' : light
  }, [theme, light])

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
    <main className="mx-auto grid max-w-6xl gap-3 px-4 py-4 sm:gap-4 sm:py-5">
      <TopBar theme={theme} onTheme={toggleTheme} />
      <Panels />
      <WaveStrip />
      <div className="min-h-[112px]">{sandbox ? <Sandbox /> : <Cue />}</div>
    </main>
  )
}

function Panels() {
  const d = useDirector()
  const s = useStage((x) => x)
  const result = (key?: number) => (s.check && key !== undefined && (s.check.towerKey === key || s.check.pilotKey === key) ? s.check.result : undefined)
  return (
    <div className="relative grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-[1fr_1fr_1.2fr]">
      <Panel art="tower" label="Tower" plane={s.plane}>
        {s.tower && <Balloon key={s.tower.key} t={s.tower} result={result(s.tower.key)} />}
      </Panel>
      <Panel art="cockpit" label="Cockpit" plane={s.plane}>
        {s.pilot && <Balloon key={s.pilot.key} t={s.pilot} result={result(s.pilot.key)} />}
      </Panel>
      <Panel art={s.field} label={FIELD_LABEL[s.field]} plane={s.plane} traffic={s.traffic} wide />
      {s.card && <CardView card={s.card} />}
      {!s.started && <Start onPlay={() => d.start()} />}
    </div>
  )
}

function Panel({ art, label, plane, traffic = 'none', wide, children }: { art: Art; label: string; plane: Parameters<typeof Scenery>[0]['plane']; traffic?: Parameters<typeof Scenery>[0]['traffic']; wide?: boolean; children?: ReactNode }) {
  return (
    <div className={`panel ${wide ? 'col-span-2 aspect-[16/10] md:col-span-1 md:aspect-auto' : 'aspect-[4/3]'}`}>
      <Scenery art={art} plane={plane} traffic={traffic} />
      <span className="absolute left-3 top-2.5 text-[12px] font-extrabold text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.45)]">{label}</span>
      {children}
    </div>
  )
}

function Start({ onPlay }: { onPlay: () => void }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center p-4" style={{ background: 'color-mix(in oklab, var(--page-1) 45%, transparent)', backdropFilter: 'blur(4px)' }}>
      <div className="soft w-full max-w-lg px-6 py-9 text-center sm:px-10">
        <div className="flex items-center justify-center gap-3">
          <Mark size={52} />
          <h1 className="text-[40px] font-black tracking-tight">Uniwave</h1>
        </div>
        <p className="mt-2 text-[18px] font-semibold text-muted">Two transmissions. One understanding.</p>
        <button
          type="button"
          onClick={onPlay}
          autoFocus
          className="mx-auto mt-8 flex h-16 items-center gap-3 rounded-full pl-8 pr-10 text-[21px] font-extrabold shadow-lg transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98]"
          style={{ background: 'var(--ink)', color: 'var(--page-1)' }}
        >
          <IconPlayerPlayFilled size={26} /> Play
        </button>
      </div>
    </div>
  )
}
