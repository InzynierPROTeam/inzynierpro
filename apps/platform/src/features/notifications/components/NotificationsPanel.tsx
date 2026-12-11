import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import type React from 'react'

import { NotificationsList } from './NotificationsList'

type NotificationsPanelProps = { children: React.ReactNode }

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ children }) => (
  <div className="flex min-h-0 flex-col gap-3">
    <div className="max-h-96 overflow-y-auto">
      <NotificationsList>{children}</NotificationsList>
    </div>
    <Button
      variant="link"
      className="self-center"
      render={<Link to="/powiadomienia" />}
    >
      Zobacz wszystkie powiadomienia
    </Button>
  </div>
)
