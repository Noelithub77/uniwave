import { mergePath } from '../visuals/logo'

const A = mergePath(11, 53, 32, 12, 0.3, 44, 1)
const B = mergePath(11, 53, 32, 12, 0.3, 44, -1)

/** The mark in live colours: it inverts with the light, as the favicon cannot. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="14" fill="var(--ink)" />
      <path d={A} fill="none" stroke="var(--page-1)" strokeWidth="3.8" strokeLinecap="round" />
      <path d={B} fill="none" stroke="var(--crimson)" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M44 32H53" stroke="var(--page-1)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
