import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react'
import type { Director, StageState } from '../story/director'

export const DirectorContext = createContext<Director | null>(null)

export function useDirector(): Director {
  const d = useContext(DirectorContext)
  if (!d) throw new Error('useDirector outside DirectorContext')
  return d
}

export function useStage<T>(pick: (s: StageState) => T): T {
  const d = useDirector()
  return useSyncExternalStore(d.subscribe, () => pick(d.get()), () => pick(d.get()))
}

/** Calls `frame` on every animation frame with the story clock, without re-rendering React. */
export function useFrame(frame: (now: number) => void) {
  const d = useDirector()
  const ref = useRef(frame)
  ref.current = frame
  useEffect(() => {
    let id = 0
    const loop = () => {
      ref.current(d.now())
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [d])
}
