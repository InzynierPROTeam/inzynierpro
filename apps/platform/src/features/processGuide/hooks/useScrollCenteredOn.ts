import { useLayoutEffect, useRef } from 'react'

export const useScrollCenteredOn = (x: number) => {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const scroller = ref.current

    if (scroller !== null) {
      scroller.scrollLeft = x - scroller.clientWidth / 2
    }
  }, [x])

  return ref
}
