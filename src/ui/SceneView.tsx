import { useMemo, useRef } from 'react'
import type { ClearanceElement, ElementResult, Overall } from '../core/types'
import type { Role } from '../story/director'
import { person, PERSON_BOX } from '../visuals/people'
import { cockpitPanel, cockpitRoom, SEAT, towerDesk, towerRoom } from '../visuals/rooms'
import { Balloon } from './Balloon'
import { Num } from './Num'
import { useDirector, useFrame, useStage } from './hooks'
import { Wave } from './Wave'

export const SCENE = { width: 1000, height: 460 }
const W = SCENE.width
const H = SCENE.height
const LEFT = { x: 10, y: 30 }
const RIGHT = { x: 530, y: 30 }
const SCALE = SEAT.width / PERSON_BOX.width

const seat = (svg: string) => `<svg x="${SEAT.x}" y="${SEAT.y}" width="${SEAT.width}" height="${SEAT.height}" viewBox="0 0 ${PERSON_BOX.width} ${PERSON_BOX.height}" overflow="visible">${svg}</svg>`

/** The tower cab and the cockpit, drawn once. Mouths and heads move per frame. */
function drawing(): string {
  const controller = person({ outfit: 'controller', facing: 'right', skin: '#d9a07a', hairStyle: 'side' })
  const captain = person({ outfit: 'captain', facing: 'left', skin: '#b97f5a' })
  return `
    <g data-role="tower" transform="translate(${LEFT.x} ${LEFT.y})">${towerRoom('tw')}${seat(controller)}${towerDesk('tw')}</g>
    <g data-role="pilot" transform="translate(${RIGHT.x} ${RIGHT.y})">${cockpitRoom('ck')}${seat(captain)}${cockpitPanel('ck')}</g>`
}

/** The conversation: the controller in the tower, the captain in the cockpit, the two voices between. */
export function SceneView() {
  const d = useDirector()
  const s = useStage((x) => x)
  const root = useRef<SVGGElement>(null)
  const html = useMemo(drawing, [])
  const level = useRef(0)

  useFrame(() => {
    const el = root.current
    if (!el) return
    const who = s.talking ?? s.speaking
    level.current = level.current * 0.6 + d.energy() * 0.4
    for (const role of ['tower', 'pilot'] satisfies Role[]) {
      const g = el.querySelector(`[data-role="${role}"]`)
      const on = who === role
      g?.querySelector('[data-part="mouth"]')?.setAttribute('ry', on ? String(1 + level.current * 9) : '0')
      g?.querySelector<SVGGElement>('[data-part="head"]')?.setAttribute('transform', on ? `translate(0 ${(-level.current * 3).toFixed(2)})` : '')
    }
  })

  const result = (key?: number) => (s.check && key !== undefined && (s.check.towerKey === key || s.check.pilotKey === key) ? s.check.result : undefined)
  const mouthY = LEFT.y + SEAT.y + 116 * SCALE

  return (
    <div className="relative h-full overflow-hidden rounded-[28px]" style={{ background: 'var(--page-2)', boxShadow: 'var(--panel-shadow)' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block size-full" role="img" aria-label="The controller in the tower and the captain in the cockpit">
        <g ref={root} dangerouslySetInnerHTML={{ __html: html }} />
        <Wave x={290} y={mouthY - 60} width={420} height={120} />
      </svg>
      <div className="absolute inset-x-[3%] top-[4%] grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3">
        <div className="justify-self-start">{s.tower && <Balloon key={s.tower.key} t={s.tower} result={result(s.tower.key)} />}</div>
        <Verdict />
        <div className="justify-self-end">{s.pilot && <Balloon key={s.pilot.key} t={s.pilot} result={result(s.pilot.key)} />}</div>
      </div>
    </div>
  )
}

const PREFIX: Partial<Record<ClearanceElement['kind'], string>> = { runway: 'runway', heading: 'heading', turn: 'turn', squawk: 'squawk', qnh: 'QNH' }
const labelOf = (e: ClearanceElement) => (PREFIX[e.kind] ? `${PREFIX[e.kind]} ${e.display}` : e.display)

function status(overall: Overall, results: ElementResult[]): { word: string; tone: string } {
  if (overall === 'aligned') return { word: 'They match', tone: 'var(--ink)' }
  if (overall === 'contradiction') return { word: "They don't match", tone: 'var(--crimson)' }
  return results.some((r) => r.verdict === 'unreadable') ? { word: "Couldn't hear it all", tone: 'var(--amber)' } : { word: 'Something left out', tone: 'var(--amber)' }
}

/** The result in plain words, with the one detail that differs. */
function Verdict() {
  const check = useStage((s) => s.check)
  const time = useRef<HTMLSpanElement>(null)
  useFrame(() => {
    if (time.current && check?.resolvedAt !== undefined) time.current.textContent = `${(check.resolvedAt - check.at).toFixed(1)} s`
  })
  if (!check) return <span />
  const st = status(check.result.overall, check.result.results)
  const off = check.result.results.find((r) => r.verdict !== 'agrees')
  return (
    <div key={check.key} className="animate-[rise_.4s_ease-out] rounded-2xl px-3 py-2 text-center" style={{ background: 'var(--balloon)', boxShadow: '0 8px 20px rgb(0 0 0 / 0.1)' }} aria-live="polite">
      <div className="flex items-center justify-center gap-2 text-[13px] font-black sm:text-[16px]" style={{ color: st.tone === 'var(--amber)' ? 'var(--amber-ink)' : st.tone }}>
        <span className="size-2.5 rounded-full" style={{ background: st.tone }} />
        {st.word}
      </div>
      {off && (
        <div className="mt-0.5 text-[11px] font-bold text-muted sm:text-[13px]">
          <Num text={labelOf(off.expected)} />
          {off.verdict === 'contradicts' && off.heard && (
            <>
              {' → '}
              <span className="text-crimson">
                <Num text={labelOf(off.heard)} />
              </span>
            </>
          )}
        </div>
      )}
      {check.resolvedAt !== undefined && (
        <div className="mt-0.5 text-[11px] font-bold text-muted sm:text-[13px]">
          Fixed in <span ref={time} className="font-mono text-ink" />
        </div>
      )}
    </div>
  )
}
