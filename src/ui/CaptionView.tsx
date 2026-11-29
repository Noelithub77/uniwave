import { captionTimes } from '../story/captions'
import { useStage } from './hooks'

/** The story's caption, written in word by word at reading pace. */
export function CaptionView() {
  const caption = useStage((s) => s.caption)
  const paused = useStage((s) => s.paused)
  if (!caption) return null
  return (
    <p key={caption.key} className="text-[18px] font-extrabold leading-snug text-balance sm:text-[25px]" aria-live="polite">
      {captionTimes(caption.text).words.map((w, i) => (
        <span key={i} className="caption-word" style={{ animationDelay: `${w.at.toFixed(2)}s`, animationPlayState: paused ? 'paused' : 'running' }}>
          {w.text}
        </span>
      ))}
    </p>
  )
}
