import { CardFooter } from '@inzpro/ui/components/card'
import type React from 'react'

type SessionPreviewFooterProps = { children: React.ReactNode }

export const SessionPreviewFooter: React.FC<SessionPreviewFooterProps> = ({ children }) => (
  <CardFooter className="flex-col gap-2 text-center *:w-full @md:*:w-auto @md:*:min-w-64">
    {children}
  </CardFooter>
)
