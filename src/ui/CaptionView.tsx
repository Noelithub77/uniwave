import { WORD_STEP } from '../story/captions'
import { useStage } from './hooks'

/** The story's caption, written in word by word at reading pace. */
export function CaptionView() {
  const caption = useStage((s) => s.caption)
  const paused = useStage((s) => s.paused)
  if (!caption) return <div className="min-h-16" />
  return (
    <p key={caption.key} className="min-h-16 text-[20px] font-extrabold leading-snug text-balance sm:text-[27px]" aria-live="polite">
      {caption.text.split(' ').map((w, i) => (
        <span key={i} className="caption-word" style={{ animationDelay: `${(i * WORD_STEP).toFixed(2)}s`, animationPlayState: paused ? 'paused' : 'running' }}>
          {w}
        </span>
      ))}
    </p>
  )
}
