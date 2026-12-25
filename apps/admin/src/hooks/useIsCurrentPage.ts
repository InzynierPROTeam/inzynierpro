import { trimPathRight, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

export const useIsCurrentPage = () => {
  const router = useRouter()
  const [pathname] = useState(() => trimPathRight(router.latestLocation.pathname))

  return () => trimPathRight(router.latestLocation.pathname) === pathname
}
