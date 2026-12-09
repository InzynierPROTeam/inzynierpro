import { checklistQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { CircleAlert } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ChecklistHistoryDialog } from './ChecklistHistoryDialog'
import { ChecklistItemRow, ChecklistItemRowSkeleton } from './ChecklistItemRow'
import { ChecklistProgress, ChecklistProgressSkeleton } from './ChecklistProgress'

export const QualificationChecklistDialog = () => (
  <DialogContent className="max-h-[85vh] overflow-y-auto">
    <DialogHeader>
      <DialogTitle>Twoja lista formalności</DialogTitle>
      <DialogDescription>
        Punkty zaznaczasz tylko Ty. Miniony termin niczego nie zaznacza za Ciebie.
      </DialogDescription>
    </DialogHeader>
    <div className="flex flex-col gap-4">
      <SuspenseQueryWrapper
        fallback={<QualificationChecklistSkeleton />}
        errorFallback={({ reset }) => <QualificationChecklistError reset={reset} />}
      >
        <QualificationChecklist />
      </SuspenseQueryWrapper>
    </div>
    <DialogFooter className="sm:justify-start">
      <ChecklistHistoryDialog />
    </DialogFooter>
  </DialogContent>
)

const QualificationChecklist = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      isDataEmpty={() => false}
      options={checklistQueryOptions(apiHttpClient, session.user.id, {
        params: { qualificationPathId: selectedPath.id },
      })}
    >
      {checklist => (
        <>
          <ChecklistProgress entries={checklist.entries} />
          <ul
            aria-label="Lista formalności"
            className="flex flex-col gap-3"
          >
            {checklist.entries.map(entry => (
              <ChecklistItemRow
                key={entry.id}
                checklistId={checklist.id}
                entry={entry}
              />
            ))}
          </ul>
        </>
      )}
    </SuspenseQuery>
  )
}

const QualificationChecklistSkeleton = () => (
  <>
    <ChecklistProgressSkeleton />
    <ul
      aria-hidden
      className="flex flex-col gap-3"
    >
      <ChecklistItemRowSkeleton />
      <ChecklistItemRowSkeleton />
      <ChecklistItemRowSkeleton />
      <ChecklistItemRowSkeleton />
    </ul>
  </>
)

type QualificationChecklistErrorProps = { reset: () => void }

const QualificationChecklistError: React.FC<QualificationChecklistErrorProps> = ({ reset }) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie udało się wczytać listy formalności</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)
