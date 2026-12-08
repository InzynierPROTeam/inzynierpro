import { ClientOnly } from '@tanstack/react-router'
import type React from 'react'
import { createPortal } from 'react-dom'
import { layoutHeaderSlotId } from '~platform/config/layout'

const LayoutHeaderSlotPortal: React.FC<React.PropsWithChildren> = ({ children }) => {
  const slot = document.getElementById(layoutHeaderSlotId)

  return slot === null ? null : createPortal(children, slot)
}

export const LayoutHeaderPortal: React.FC<React.PropsWithChildren> = ({ children }) => (
  <ClientOnly>
    <LayoutHeaderSlotPortal>{children}</LayoutHeaderSlotPortal>
  </ClientOnly>
)
