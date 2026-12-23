type Props = { closer: boolean; onToggle: () => void }

/** The name stays "Look closer"; aria-pressed tells assistive tech whether the closer view is on. */
export function ZoomButton({ closer, onToggle }: Props) {
  return (
    <button type="button" className="zoom-button" aria-label="Look closer" aria-pressed={closer} onClick={onToggle}>
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="M15 15l5 5" strokeLinecap="round" />
        {closer ? <path d="M8 10.5h5" strokeLinecap="round" /> : <path d="M8 10.5h5M10.5 8v5" strokeLinecap="round" />}
      </svg>
    </button>
  )
}
