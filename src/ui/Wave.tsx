import { useRef } from 'react'
import { wavePaths } from '../visuals/wave'
import { useDirector, useFrame, useStage } from './hooks'

/**
 * The two voices as two lines strung between the controller and the captain. They lie together when
 * the readback matches, tear apart in crimson on a contradiction, and leave an amber gap for anything
 * missing or unreadable. Drawn inside the scene SVG at (`x`, `y`).
 */
export function Wave({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const d = useDirector()
  const check = useStage((s) => s.check)
  const speaking = useStage((s) => s.speaking)
  const talking = useStage((s) => s.talking)
  const controller = useRef<SVGPathElement>(null)
  const pilot = useRef<SVGPathElement>(null)
  const tear = useRef<SVGPathElement>(null)
  const marks = useRef<SVGGElement>(null)
  const energy = useRef<[number, number]>([0, 0])

  const verdicts = check?.result.results.map((r) => r.verdict) ?? []
  const seg = verdicts.length ? width / verdicts.length : width

  useFrame((now) => {
    const e = d.energy()
    const who = talking ?? speaking
    const target: [number, number] = [who === 'tower' ? e : 0, who === 'pilot' ? e : 0]
    energy.current = [energy.current[0] * 0.8 + target[0] * 0.2, energy.current[1] * 0.8 + target[1] * 0.2]
    const since = check ? now - check.at : 0
    const p = wavePaths({ width, height, verdicts, since, time: now, energy: energy.current })
    controller.current?.setAttribute('d', p.controller)
    pilot.current?.setAttribute('d', p.pilot)
    tear.current?.setAttribute('d', p.tear)
    if (marks.current) marks.current.style.opacity = String(Math.min(1, Math.max(0, (since - 0.4) / 0.6)))
  })

  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <defs>
        <pattern id="wave-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2.4" height="7" fill="var(--amber)" />
        </pattern>
        <filter id="wave-glow" x="-10%" y="-60%" width="120%" height="220%">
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
            <path key={i} d={`M${i * seg + 18} ${height / 2}H${(i + 1) * seg - 18}`} stroke="var(--amber)" strokeWidth="3" strokeDasharray="5 7" strokeLinecap="round" />
          ) : v === 'unreadable' ? (
            <rect key={i} x={i * seg + 10} y={height / 2 - 20} width={seg - 20} height={40} rx={10} fill="url(#wave-hatch)" opacity=".85" />
          ) : null,
        )}
      </g>
      <path ref={pilot} fill="none" stroke="var(--muted)" strokeWidth="3.4" strokeLinecap="round" opacity=".8" />
      <path ref={controller} fill="none" stroke="var(--ink)" strokeWidth="3.6" strokeLinecap="round" />
      <path ref={tear} fill="none" stroke="var(--crimson)" strokeWidth="4" strokeLinecap="round" filter="url(#wave-glow)" />
    </g>
  )
}
