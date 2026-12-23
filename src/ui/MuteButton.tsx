type Props = { muted: boolean; onToggle: () => void }

/** The name stays "Mute sound"; aria-pressed tells assistive tech whether sound is muted. */
export function MuteButton({ muted, onToggle }: Props) {
  return (
    <button type="button" className="mute-button" aria-label="Mute sound" aria-pressed={muted} onClick={onToggle}>
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" strokeLinejoin="round" />
        {muted ? (
          <path d="M16 9.5l4 5M20 9.5l-4 5" strokeLinecap="round" />
        ) : (
          <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" strokeLinecap="round" />
        )}
      </svg>
    </button>
  )
}
