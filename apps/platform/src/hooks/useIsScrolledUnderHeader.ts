import { useState } from 'react'

const layoutHeaderHeight = 104

export const useIsScrolledUnderHeader = () => {
  const [isScrolledUnder, setIsScrolledUnder] = useState(false)

  const observe = (element: HTMLElement | null) => {
    if (element === null) {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) =>
        setIsScrolledUnder(
          entry !== undefined &&
            !entry.isIntersecting &&
            entry.boundingClientRect.top < layoutHeaderHeight,
        ),
      { rootMargin: `-${layoutHeaderHeight}px 0px 0px 0px` },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }

  return [observe, isScrolledUnder] as const
}
