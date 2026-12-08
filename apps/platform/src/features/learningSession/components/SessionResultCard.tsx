import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { ItemGroup } from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { CircleCheck, CircleSlash, LightbulbOff, ListChecks } from 'lucide-react'
import type React from 'react'
import type { SessionResult } from '~platform/features/learningSession/utils/session'

import {
  SessionResultRing,
  SessionResultRingArc,
  sessionResultRingLabel,
} from './SessionResultRing'
import { SessionResultRow } from './SessionResultRow'

type SessionResultCardProps = { result: SessionResult }

export const SessionResultCard: React.FC<SessionResultCardProps> = ({ result }) => (
  <Card className="@container/session-result">
    <CardHeader>
      <CardTitle>
        <h2>Wynik sesji</h2>
      </CardTitle>
      <CardDescription className="line-clamp-2">{result.scopeLabel}</CardDescription>
    </CardHeader>
    <CardContent className="flex flex-col gap-8 @lg/session-result:flex-row @lg/session-result:items-center">
      <div className="flex flex-1 justify-center">
        <SessionResultRing
          percent={result.percent}
          label={sessionResultRingLabel({
            percent: result.percent,
            correct: result.correct,
            total: result.scored,
            answered: result.answered,
          })}
        >
          <SessionResultRingArc
            className="stroke-primary"
            value={result.answered}
            total={result.scored}
          />
          <SessionResultRingArc
            className="stroke-success delay-150"
            value={result.correct}
            total={result.scored}
          />
        </SessionResultRing>
      </div>
      <div className="flex flex-1 flex-col gap-4">
        <h3 className="text-muted-foreground text-sm">W tym:</h3>
        <ItemGroup>
          <SessionResultRow
            icon={<ListChecks />}
            iconClassName="bg-primary/10 text-primary"
            label="Odpowiedziano na"
            value={`${result.answered} z ${result.scored} pytań`}
          />
          <SessionResultRow
            icon={<CircleCheck />}
            iconClassName="bg-success/10 text-success"
            label="W tym poprawne"
            value={`${result.correct} z ${result.answered}`}
          />
          <SessionResultRow
            icon={<LightbulbOff />}
            label="Bez podpowiedzi"
            value={`${result.unassisted} z ${result.answered}`}
          />
          {result.skipped > 0 && (
            <SessionResultRow
              icon={<CircleSlash />}
              iconClassName="bg-muted text-muted-foreground"
              label="Wycofane pytania"
              value={`${result.skipped} z ${result.total} pytań nie liczy się do wyniku`}
            />
          )}
        </ItemGroup>
      </div>
    </CardContent>
  </Card>
)

export const SessionResultCardSkeleton = () => (
  <Card className="@container/session-result">
    <CardHeader>
      <TextSkeleton
        size="base"
        className="w-32"
      />
      <TextSkeleton
        size="sm"
        className="max-w-80"
      />
    </CardHeader>
    <CardContent className="flex flex-col gap-8 @lg/session-result:flex-row @lg/session-result:items-center">
      <div className="flex flex-1 justify-center">
        <Skeleton className="size-48 shrink-0 rounded-full" />
      </div>
      <div className="flex flex-1 flex-col gap-4">
        <TextSkeleton
          size="sm"
          className="w-14"
        />
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map(row => (
            <div
              key={row}
              className="flex items-center gap-3.5"
            >
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex flex-col gap-1">
                <TextSkeleton
                  size="sm"
                  className="w-28"
                />
                <TextSkeleton
                  size="sm"
                  className="w-20"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </CardContent>
  </Card>
)
