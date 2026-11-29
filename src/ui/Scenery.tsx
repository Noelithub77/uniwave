import gsap from 'gsap'
import { useEffect, useMemo, useRef } from 'react'
import type { Field, PlaneState, TrafficState } from '../story/director'
import { azores, cockpit, hudson, runway, sydney, tower } from '../visuals/scenery'

export type Art = 'tower' | 'cockpit' | Field

const DRAW: Record<Art, () => string> = { tower, cockpit, runway, hudson, sydney, azores }

const HOLD = { x: 152, y: 164, rotation: 0, scale: 1.1 }
const FINAL_FROM = { x: 360, y: 83, rotation: -90, scale: 1.35 }

/** One drawing, inserted once, then moved with GSAP as the aircraft state changes. */
export function Scenery({ art, plane, traffic }: { art: Art; plane: PlaneState; traffic: TrafficState }) {
  const root = useRef<HTMLDivElement>(null)
  const html = useMemo(() => DRAW[art](), [art])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const q = (part: string) => el.querySelector<SVGGElement>(`[data-part="${part}"]`)
    const tweens: gsap.core.Animation[] = []

    if (art === 'runway') {
      const ac = q('plane')
      const bar = q('bar')
      const lead = q('lead')
      if (!ac || !bar || !lead) return
      gsap.set(ac, { transformOrigin: '50% 50%' })
      if (plane === 'hold') {
        gsap.set(ac, HOLD)
        gsap.set(bar, { opacity: 1 })
        gsap.set(lead, { opacity: 0 })
      }
      if (plane === 'creep') tweens.push(gsap.to(ac, { y: 126, duration: 6, ease: 'none' }))
      if (plane === 'brake') tweens.push(gsap.timeline().to(ac, { y: '-=2.5', duration: 0.22, ease: 'power3.out' }).to(ac, { y: '+=1', duration: 0.3, ease: 'sine.inOut' }))
      if (plane === 'lineup') {
        tweens.push(
          gsap
            .timeline()
            .to(bar, { opacity: 0, duration: 0.4 })
            .to(lead, { opacity: 1, duration: 0.4 }, '<')
            .to(ac, { y: 100, duration: 1.8, ease: 'power1.inOut' })
            .to(ac, { x: 134, y: 83, rotation: -90, duration: 1.4, ease: 'power1.inOut' }),
        )
      }
    }

    if (art === 'cockpit') {
      const bar = q('bar')
      const lead = q('lead')
      if (!bar || !lead) return
      gsap.set(bar, { transformOrigin: '50% 50%' })
      if (plane === 'hold') {
        gsap.set(bar, { y: 0, scale: 1, opacity: 1 })
        gsap.set(lead, { opacity: 0 })
      }
      if (plane === 'creep') tweens.push(gsap.to(bar, { y: 22, scale: 1.5, duration: 6, ease: 'none' }))
      if (plane === 'lineup') tweens.push(gsap.timeline().to(bar, { opacity: 0, duration: 0.4 }).to(lead, { opacity: 1, duration: 0.4 }, '<'))
    }

    if (art === 'hudson') {
      const pulse = q('pulse')
      if (pulse) tweens.push(gsap.fromTo(pulse, { scale: 0.8, opacity: 1, transformOrigin: '50% 50%' }, { scale: 1.5, opacity: 0, duration: 1.6, repeat: -1, ease: 'sine.out' }))
    }

    return () => {
      for (const t of tweens) t.kill()
    }
  }, [art, plane, html])

  useEffect(() => {
    const el = root.current
    if (art !== 'runway' || !el) return
    const ac = el.querySelector<SVGGElement>('[data-part="traffic"]')
    const shadow = el.querySelector<SVGGElement>('[data-part="traffic-shadow"]')
    if (!ac || !shadow) return
    gsap.set(ac, { transformOrigin: '50% 50%' })
    if (traffic === 'none') {
      gsap.set(ac, FINAL_FROM)
      gsap.set(shadow, { x: 12, y: 16 })
      return
    }
    const t =
      traffic === 'final'
        ? gsap.fromTo(ac, FINAL_FROM, { x: 296, duration: 9, ease: 'sine.out' })
        : gsap
            .timeline()
            .to(ac, { scale: 1.1, duration: 0.9, ease: 'power1.out' })
            .to(shadow, { x: 4, y: 6, duration: 0.9 }, '<')
            .to(ac, { x: -40, duration: 3.4, ease: 'power2.out' }, '<')
    return () => {
      t.kill()
    }
  }, [art, traffic, html])

  return <div ref={root} className="absolute inset-0" dangerouslySetInnerHTML={{ __html: html }} />
}
