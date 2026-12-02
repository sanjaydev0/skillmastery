import { useCallback, useState } from 'react'
import type { UIEvent } from 'react'

/**
 * Tracks whether a page has scrolled past the point where its large title
 * should condense into the bar title. The state is only written when it
 * actually changes, so scrolling does not re-render every frame.
 */
export function useCollapsingTitle(threshold = 16): {
  condensed: boolean
  onScroll: (event: UIEvent<HTMLElement>) => void
} {
  const [condensed, setCondensed] = useState(false)

  const onScroll = useCallback(
    (event: UIEvent<HTMLElement>) => {
      const next = event.currentTarget.scrollTop > threshold
      setCondensed((previous) => (previous === next ? previous : next))
    },
    [threshold],
  )

  return { condensed, onScroll }
}
