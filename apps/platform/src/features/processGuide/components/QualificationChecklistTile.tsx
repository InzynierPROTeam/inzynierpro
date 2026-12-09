import type {
  ChecklistEntry,
  QualificationChecklist,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { checklistQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { Dialog, DialogTrigger } from '@inzpro/ui/components/dialog'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { ListChecks } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { TileDetailsFooter } from '~platform/components/TileDetailsFooter'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { QualificationChecklistDialog } from './QualificationChecklistDialog'

type ChecklistSummary = {
  done: number
  total: number
  nextEntry: ChecklistEntry | undefined
}

const summarize = ({ entries }: QualificationChecklist): ChecklistSummary => ({
  done: entries.filter(entry => entry.tickedAt !== null).length,
  total: entries.length,
  nextEntry: entries.find(entry => entry.tickedAt === null),
})

export const QualificationChecklistTile = () => (
  <Dialog>
    <Card
      size="sm"
      background="gradient-brand"
      className="has-focus-visible:ring-ring/50 relative min-w-0 justify-between has-focus-visible:ring-3 @3xl:flex-1"
    >
      <CardHeader className="flex items-center gap-2.5">
        <IconWrapper
          size="sm"
          variant="primary-foreground-soft"
        >
          <ListChecks />
        </IconWrapper>
        <CardTitle className="font-semibold">
          <h2>
            <DialogTrigger
              render={
                <button
                  type="button"
                  className="text-start outline-none after:absolute after:inset-0"
                />
              }
            >
              Twoja lista formalności
            </DialogTrigger>
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <SuspenseQueryWrapper
          fallback={<NextChecklistStepSkeleton />}
          errorFallback={() => (
            <ChecklistTileMessage>Nie udało się wczytać listy formalności.</ChecklistTileMessage>
          )}
        >
          <NextChecklistStep />
        </SuspenseQueryWrapper>
      </CardContent>
      <TileDetailsFooter />
    </Card>
    <QualificationChecklistDialog />
  </Dialog>
)

const NextChecklistStep = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{
        ...checklistQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
        }),
        select: summarize,
      }}
      isDataEmpty={({ total }) => total === 0}
      noDataFallback={
        <p className="text-sm text-current/70">Twoja lista formalności jest pusta.</p>
      }
    >
      {({ done, total, nextEntry }) =>
        nextEntry === undefined ? (
          <ChecklistAllDone
            done={done}
            total={total}
          />
        ) : (
          <ChecklistNextEntry
            done={done}
            total={total}
            entry={nextEntry}
          />
        )
      }
    </SuspenseQuery>
  )
}

type ChecklistProgressTextProps = { done: number; total: number }

const ChecklistAllDone = ({ done, total }: ChecklistProgressTextProps) => (
  <div className="flex flex-col gap-1">
    <p className="text-xs text-current/70">
      {done}/{total}
    </p>
    <p className="text-sm font-semibold">Wszystkie formalności zrobione</p>
  </div>
)

type ChecklistNextEntryProps = ChecklistProgressTextProps & { entry: ChecklistEntry }

const ChecklistNextEntry = ({ done, total, entry }: ChecklistNextEntryProps) => (
  <div className="flex flex-col gap-1">
    <p className="text-xs text-current/70">
      {done}/{total}, następny krok:
    </p>
    <p className="text-sm font-semibold">{entry.text}</p>
  </div>
)

type ChecklistTileMessageProps = { children: React.ReactNode }

const ChecklistTileMessage = ({ children }: ChecklistTileMessageProps) => (
  <p className="text-sm text-current/70">{children}</p>
)

const NextChecklistStepSkeleton = () => (
  <div
    aria-hidden
    className="flex flex-col gap-1"
  >
    <TextSkeleton
      size="xs"
      className="w-32"
    />
    <TextSkeleton
      size="sm"
      className="w-48 max-w-full"
    />
  </div>
)
