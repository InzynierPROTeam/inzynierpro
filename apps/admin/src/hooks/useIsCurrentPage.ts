import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'

export const useIsCurrentPage = () => {
  const router = useRouter()
  const [pathname] = useState(() => router.latestLocation.pathname)

  return () => router.latestLocation.pathname === pathname
}
