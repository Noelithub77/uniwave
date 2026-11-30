import { IconInfoCircle, IconMoon, IconMusic, IconMusicOff, IconPlayerPause, IconPlayerPlay, IconSun, IconVolume, IconVolumeOff } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { Mark } from './Mark'
import { useDirector, useStage } from './hooks'

export type Theme = 'light' | 'dark'

export function TopBar({ theme, onTheme }: { theme: Theme; onTheme: () => void }) {
  const d = useDirector()
  const scene = useStage((s) => s.scene)
  const started = useStage((s) => s.started)
  const paused = useStage((s) => s.paused)
  const muted = useStage((s) => s.muted)
  const music = useStage((s) => s.music)
  const audible = useStage((s) => s.audible)
  return (
    <header className="flex items-center gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <Mark size={30} />
        <span className="text-xl font-black tracking-tight">Uniwave</span>
        {started && <span className="hidden truncate pl-1 text-[15px] font-bold text-muted sm:inline">{d.scenes[scene].title}</span>}
      </div>
      <div className="ml-auto flex items-center gap-1">
        {started && (
          <>
            <nav className="mr-2 hidden items-center gap-1.5 md:flex" aria-label="Scenes">
              {d.scenes.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => d.goto(i)}
                  title={s.title}
                  aria-label={s.title}
                  aria-current={i === scene ? 'step' : undefined}
                  className="h-2 rounded-full transition-all duration-300"
                  style={{ width: i === scene ? 22 : 8, background: i === scene ? 'var(--ink)' : 'color-mix(in oklab, var(--ink) 22%, transparent)' }}
                />
              ))}
            </nav>
            <button type="button" className="icon-btn" onClick={() => void d.togglePause()} aria-label={paused ? 'Play' : 'Pause'} title={paused ? 'Play' : 'Pause'}>
              {paused ? <IconPlayerPlay size={20} /> : <IconPlayerPause size={20} />}
            </button>
            <button type="button" className="icon-btn" onClick={() => d.toggleMusic()} aria-label={music ? 'Music off' : 'Music on'} title={music ? 'Music off' : 'Music on'}>
              {music ? <IconMusic size={20} /> : <IconMusicOff size={20} />}
            </button>
            {audible || paused ? (
              <button type="button" className="icon-btn" onClick={() => d.toggleMute()} aria-label={muted ? 'Unmute' : 'Mute'} title={muted ? 'Unmute' : 'Mute'}>
                {muted ? <IconVolumeOff size={20} /> : <IconVolume size={20} />}
              </button>
            ) : (
              <button type="button" className="icon-btn w-auto gap-1.5 px-3 text-[13px] font-extrabold" style={{ display: 'inline-flex' }} onClick={() => d.unlock()}>
                <IconVolumeOff size={18} /> Tap for sound
              </button>
            )}
          </>
        )}
        <button type="button" className="icon-btn" onClick={onTheme} aria-label={theme === 'dark' ? 'Light theme' : 'Dark theme'} title={theme === 'dark' ? 'Light theme' : 'Dark theme'}>
          {theme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}
        </button>
        <Info />
      </div>
    </header>
  )
}

const ENGINE = { browser: 'Browser speech', whisper: 'Whisper on Workers AI' }

/** How it works, only for those who ask. */
function Info() {
  const engine = useStage((s) => s.engine)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target instanceof Node ? e.target : null)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const rows: Array<[string, string]> = [
    ['Speech to text', 'Browser speech while you talk, confirmed by Whisper on Workers AI'],
    ...(engine ? [['Last heard by', ENGINE[engine]] satisfies [string, string]] : []),
    ['Readback check', 'Rules in code. No AI decides a verdict'],
    ['Radio masks', 'Overlap and clipping, measured from the audio'],
    ['Radio voices', 'Gemini TTS, rendered ahead of time'],
    ['Music', 'Tollef, Take Our Time [NCS Release]'],
    ['Talk', 'Hold the mic or Space'],
  ]

  return (
    <div ref={box} className="relative">
      <button type="button" className="icon-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="How it works" title="How it works">
        <IconInfoCircle size={20} />
      </button>
      {open && (
        <div className="soft absolute right-0 top-11 z-20 w-[min(320px,calc(100vw-32px))] p-4 text-[14px]" role="dialog" aria-label="How it works">
          <dl className="grid gap-2.5">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[12px] font-extrabold text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  )
}
