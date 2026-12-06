import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { BellOff, CircleAlert } from 'lucide-react'
import type React from 'react'
import { SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'

import { NotificationItemSkeleton } from './NotificationItem'

type NotificationsListProps = { children: React.ReactNode }

export const NotificationsList: React.FC<NotificationsListProps> = ({ children }) => (
  <ItemGroup
    render={<ul />}
    aria-label="Lista powiadomień"
    className="gap-2"
  >
    <SuspenseQueryWrapper
      fallback={<NotificationsListSkeleton />}
      errorFallback={({ reset }) => <NotificationsListError reset={reset} />}
    >
      {children}
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const NotificationsListSkeleton = () => (
  <>
    <NotificationItemSkeleton />
    <NotificationItemSkeleton />
    <NotificationItemSkeleton />
  </>
)

export const NotificationsListEmpty = () => (
  <li>
    <Empty className="py-6">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <BellOff />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie masz jeszcze powiadomień</EmptyTitle>
        <EmptyDescription>
          Dowiesz się tu o nowych odznakach, aktualizacjach materiałów i odpowiedziach na
          zgłoszenia.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)

type NotificationsListErrorProps = { reset: () => void }

const NotificationsListError: React.FC<NotificationsListErrorProps> = ({ reset }) => (
  <li>
    <Empty
      role="alert"
      className="py-6"
    >
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać powiadomień</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          variant="outline"
          size="sm"
          onClick={reset}
        >
          Spróbuj ponownie
        </Button>
      </EmptyContent>
    </Empty>
  </li>
)
