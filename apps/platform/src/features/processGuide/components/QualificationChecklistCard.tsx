import { checklistQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ChecklistHistoryDialog } from './ChecklistHistoryDialog'
import { ChecklistItemRow } from './ChecklistItemRow'
import { ChecklistProgress } from './ChecklistProgress'

export const QualificationChecklistCard = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2>Twoja lista formalności</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SuspenseQueryWrapper fallback={<Skeleton className="h-64" />}>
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
        </SuspenseQueryWrapper>
        <p className="text-muted-foreground text-xs">
          Punkty zaznaczasz tylko Ty. Miniony termin niczego nie zaznacza za Ciebie.
        </p>
        <ChecklistHistoryDialog />
      </CardContent>
    </Card>
  )
}
