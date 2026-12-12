import { useSyncExternalStore } from 'react'

const mobileQuery = '(max-width: 767px)'

const subscribe = (callback: VoidFunction) => {
  const query = window.matchMedia(mobileQuery)

  query.addEventListener('change', callback)

  return () => query.removeEventListener('change', callback)
}

const isMobile = () => window.matchMedia(mobileQuery).matches

const isMobileOnServer = () => false

export const useIsMobile = () => useSyncExternalStore(subscribe, isMobile, isMobileOnServer)
