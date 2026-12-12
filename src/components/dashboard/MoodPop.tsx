import type { Mood } from './siteMood'

const EYES: Record<Mood, React.ReactNode> = {
  happy: <path d="M15 24q2-3 4 0M25 24q2-3 4 0" />,
  waiting: <path d="M17 22.5v2M27 22.5v2" strokeWidth={2.8} />,
  building: <path d="M15 23.5h4M25 23.5h4" />,
  worried: <path d="M17 23.5v2M27 23.5v2M14.5 20l4-1.5M29.5 20l-4-1.5" />,
  asleep: <path d="M15 23q2 2.5 4 0M25 23q2 2.5 4 0" />,
}
const MOUTHS: Record<Mood, React.ReactNode> = {
  happy: <path d="M18 29q4 4.5 8 0" />,
  waiting: <path d="M19.5 30.5h5" />,
  building: <path d="M19 30q1.5-2 3 0t3 0" />,
  worried: <path d="M18.5 32q3.5-3.5 7 0" />,
  asleep: <circle cx="22" cy="30.5" r="1.5" />,
}

/** An ice pop with the mood of a site. Decorative: the text next to it says the same. */
export function MoodPop({ mood, className = '' }: { mood: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 44 56" className={`mood-pop mood-pop--${mood} ${className}`} aria-hidden="true">
      <rect x="18.5" y="40" width="7" height="14" rx="3.5" className="mood-pop__stick" />
      <path d="M8 18a14 14 0 0 1 28 0v19a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" className="mood-pop__body" />
      <path d="M13 17.5a9 9 0 0 1 4-6.5" className="mood-pop__shine" />
      <g className="mood-pop__face">{EYES[mood]}{MOUTHS[mood]}</g>
    </svg>
  )
}
