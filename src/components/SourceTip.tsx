import { useId, useRef, useState } from 'react'

export function SourceTip({ text }: { text: string }) {
  const [box, setBox] = useState<{ top: number; left: number } | null>(null)
  const id = useId()
  const ref = useRef<HTMLButtonElement>(null)

  function place() {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const width = 320
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
    const below = rect.bottom + 6
    const top = below + 140 > window.innerHeight ? Math.max(8, rect.top - 148) : below
    setBox({ top, left })
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        className="src-btn"
        aria-label="Source and date"
        aria-describedby={box ? id : undefined}
        onMouseEnter={place}
        onMouseLeave={() => setBox(null)}
        onFocus={place}
        onBlur={() => setBox(null)}
      >
        i
      </button>
      {box ? (
        <span role="tooltip" id={id} className="src-pop" style={{ top: box.top, left: box.left }}>
          {text}
        </span>
      ) : null}
    </>
  )
}
