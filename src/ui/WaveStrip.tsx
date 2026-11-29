import { useEffect, useRef, useState } from 'react'
import type { ClearanceElement, ElementResult, Overall } from '../core/types'
import { wavePaths } from '../visuals/wave'
import { Num } from './Num'
import { useDirector, useFrame, useStage } from './hooks'

const H = 96

const PREFIX: Partial<Record<ClearanceElement['kind'], string>> = { runway: 'runway', heading: 'heading', turn: 'turn', squawk: 'squawk', qnh: 'QNH' }
export const labelOf = (e: ClearanceElement) => (PREFIX[e.kind] ? `${PREFIX[e.kind]} ${e.display}` : e.display)

function status(overall: Overall, results: ElementResult[]): { word: string; tone: 'ink' | 'crimson' | 'amber' } {
  if (overall === 'aligned') return { word: 'Aligned', tone: 'ink' }
  if (overall === 'contradiction') return { word: 'Contradicts', tone: 'crimson' }
  return results.some((r) => r.verdict === 'unreadable') ? { word: 'Unreadable', tone: 'amber' } : { word: 'Missing', tone: 'amber' }
}

const TONE = { ink: 'var(--ink)', crimson: 'var(--crimson)', amber: 'var(--amber)' }

export function WaveStrip() {
  const d = useDirector()
  const check = useStage((s) => s.check)
  const speaking = useStage((s) => s.speaking)
  const talking = useStage((s) => s.talking)
  const box = useRef<HTMLDivElement>(null)
  const controller = useRef<SVGPathElement>(null)
  const pilot = useRef<SVGPathElement>(null)
  const tear = useRef<SVGPathElement>(null)
  const marks = useRef<SVGGElement>(null)
  const timer = useRef<HTMLSpanElement>(null)
  const energy = useRef<[number, number]>([0, 0])
  const [width, setWidth] = useState(800)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(200, Math.round(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const results = check?.result.results ?? []
  const verdicts = results.map((r) => r.verdict)
  const seg = verdicts.length ? width / verdicts.length : width

  useFrame((now) => {
    const e = d.energy()
    const who = talking ?? speaking
    const target: [number, number] = [who === 'tower' ? e : 0, who === 'pilot' ? e : 0]
    energy.current = [energy.current[0] * 0.8 + target[0] * 0.2, energy.current[1] * 0.8 + target[1] * 0.2]
    const since = check ? now - check.at : 0
    const p = wavePaths({ width, height: H, verdicts, since, time: performance.now() / 1000, energy: energy.current })
    controller.current?.setAttribute('d', p.controller)
    pilot.current?.setAttribute('d', p.pilot)
    tear.current?.setAttribute('d', p.tear)
    if (marks.current) marks.current.style.opacity = String(Math.min(1, Math.max(0, (since - 0.4) / 0.6)))
    if (timer.current && check?.result.overall === 'contradiction') {
      timer.current.textContent = `${((check.resolvedAt ?? now) - check.at).toFixed(1)} s`
    }
  })

  const st = check && status(check.result.overall, results)
  const contradiction = check?.result.overall === 'contradiction' || check?.resolvedAt !== undefined

  return (
    <section className="soft px-4 pt-3 pb-3 sm:px-5" aria-label="Readback check">
      <div className="flex h-6 items-center justify-between text-sm font-bold">
        <span className="flex items-center gap-2" aria-live="polite">
          {st && (
            <>
              <span className="size-2.5 rounded-full" style={{ background: TONE[st.tone] }} />
              <span style={{ color: st.tone === 'ink' ? 'var(--ink)' : st.tone === 'crimson' ? 'var(--crimson)' : 'var(--amber-ink)' }}>{st.word}</span>
            </>
          )}
        </span>
        {contradiction && check && (
          <span className="flex items-center gap-2" title="Time from the contradicting readback until it was put right">
            <span className="font-semibold text-muted">{check.resolvedAt === undefined ? 'Diverged' : 'Corrected in'}</span>
            <span ref={timer} className="font-mono" style={{ color: check.resolvedAt === undefined ? 'var(--crimson)' : 'var(--ink)' }} />
          </span>
        )}
      </div>
      <div ref={box} className="w-full">
        <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} className="block" aria-hidden="true">
          <defs>
            <pattern id="strip-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="2.4" height="7" fill="var(--amber)" />
            </pattern>
            <filter id="strip-glow" x="-10%" y="-60%" width="120%" height="220%">
              <feGaussianBlur stdDeviation="2.4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g ref={marks} style={{ opacity: 0 }}>
            {verdicts.map((v, i) =>
              v === 'missing' ? (
                <path key={i} d={`M${i * seg + 18} ${H / 2}H${(i + 1) * seg - 18}`} stroke="var(--amber)" strokeWidth="2.4" strokeDasharray="4 6" strokeLinecap="round" />
              ) : v === 'unreadable' ? (
                <rect key={i} x={i * seg + 12} y={H / 2 - 18} width={seg - 24} height={36} rx={8} fill="url(#strip-hatch)" opacity=".85" />
              ) : null,
            )}
          </g>
          <path ref={pilot} fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" opacity=".75" />
          <path ref={controller} fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          <path ref={tear} fill="none" stroke="var(--crimson)" strokeWidth="2.6" strokeLinecap="round" filter="url(#strip-glow)" />
        </svg>
      </div>
      <div className="grid min-h-10 text-center text-[13px] leading-snug" style={{ gridTemplateColumns: `repeat(${Math.max(1, results.length)}, minmax(0, 1fr))` }}>
        {results.map((r) => (
          <div key={r.kind} className="px-1" title={r.heard?.heardAs ? `Heard as "${r.heard.heardAs}"` : undefined}>
            <div className="truncate font-bold text-muted">
              <Num text={labelOf(r.expected)} />
            </div>
            {r.verdict === 'contradicts' && r.heard && (
              <div className="truncate font-bold text-crimson">
                heard <Num text={labelOf(r.heard)} />
              </div>
            )}
            {(r.verdict === 'missing' || r.verdict === 'unreadable') && <div className="font-bold text-amber-ink">{r.verdict}</div>}
          </div>
        ))}
      </div>
    </section>
  )
}
