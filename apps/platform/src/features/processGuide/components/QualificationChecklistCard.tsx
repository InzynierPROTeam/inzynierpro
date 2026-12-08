import { checklistQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ChecklistHistoryDialog } from './ChecklistHistoryDialog'
import { ChecklistItemRow, ChecklistItemRowSkeleton } from './ChecklistItemRow'
import { ChecklistProgress, ChecklistProgressSkeleton } from './ChecklistProgress'

export const QualificationChecklistCard = () => (
  <Card size="sm">
    <CardHeader>
      <CardTitle>
        <h2>Twoja lista formalności</h2>
      </CardTitle>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
      <SuspenseQueryWrapper
        fallback={<QualificationChecklistSkeleton />}
        errorFallback={({ reset }) => <QualificationChecklistError reset={reset} />}
      >
        <QualificationChecklist />
      </SuspenseQueryWrapper>
      <p className="text-muted-foreground text-xs">
        Punkty zaznaczasz tylko Ty. Miniony termin niczego nie zaznacza za Ciebie.
      </p>
      <ChecklistHistoryDialog />
    </CardContent>
  </Card>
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
            className="flex flex-col gap-2"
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
      className="flex flex-col gap-2"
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
  <div
    role="alert"
    className="flex flex-col items-start gap-2"
  >
    <p className="text-muted-foreground text-sm">Nie udało się wczytać listy formalności.</p>
    <Button
      variant="outline"
      size="sm"
      onClick={reset}
    >
      Spróbuj ponownie
    </Button>
  </div>
)
