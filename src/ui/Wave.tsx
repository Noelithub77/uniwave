import { useRef } from 'react'
import { WAVE_DEFS, waveMarks, wavePaths, WAVE_STROKES } from '../visuals/wave'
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
      <defs dangerouslySetInnerHTML={{ __html: WAVE_DEFS }} />
      <g ref={marks} style={{ opacity: 0 }} dangerouslySetInnerHTML={{ __html: waveMarks(width, height, verdicts) }} />
      <path ref={pilot} fill="none" strokeLinecap="round" {...WAVE_STROKES.pilot} />
      <path ref={controller} fill="none" strokeLinecap="round" {...WAVE_STROKES.controller} />
      <path ref={tear} fill="none" strokeLinecap="round" filter="url(#wave-glow)" {...WAVE_STROKES.tear} />
    </g>
  )
}
