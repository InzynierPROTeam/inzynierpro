import type {
  MockExamAttempt,
  MockExamResult,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { timeExpiredAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@inzpro/ui/components/card'
import { ItemGroup } from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDuration } from '@inzpro/utils/date'
import { Duration, Match } from 'effect'
import { CircleCheck, CircleX, CircleHelp, Clock, Pause, Timer } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import {
  SessionResultRing,
  SessionResultRingArc,
  sessionResultRingLabel,
} from '~platform/features/learningSession/components/SessionResultRing'
import { SessionResultRow } from '~platform/features/learningSession/components/SessionResultRow'
import { BricksAmount } from '~platform/features/learningXp/components/BricksAmount'
import { EarnedBadges } from '~platform/features/learningXp/components/EarnedBadges'
import { ExamResultShareButton } from '~platform/features/sharePoster/components/ExamResultShareButton'

import { AttemptSectionResults, AttemptSectionResultsSkeleton } from './AttemptSectionResults'

const attemptVerdict = (passed: boolean | null) =>
  Match.value(passed).pipe(
    Match.when(Match.null, () => ({ label: 'niepełny', className: 'text-muted-foreground' })),
    Match.when(true, () => ({ label: 'zaliczony', className: 'text-success' })),
    Match.when(false, () => ({ label: 'niezaliczony', className: 'text-destructive' })),
    Match.exhaustive,
  )

type AttemptResultCardProps = { attempt: MockExamAttempt; result: MockExamResult }

export const AttemptResultCard: React.FC<AttemptResultCardProps> = ({ attempt, result }) => {
  const verdict = attemptVerdict(result.passed)

  return (
    <Card className="@container/attempt-result">
      <CardHeader className="text-center">
        <CardTitle>
          <h2 className={cx('text-2xl font-semibold', verdict.className)}>
            {attempt.retryOf === null ? 'Wynik' : 'Wynik powtórki'}: {verdict.label}
          </h2>
        </CardTitle>
        <CardDescription>
          {result.passed === null
            ? 'Egzamin zawiera wycofane pytanie i nie ma oceny zaliczenia.'
            : `Próg zaliczenia: ${attempt.passThreshold} z ${attempt.questionCount} poprawnych odpowiedzi.`}
        </CardDescription>
        {attempt.endReason === timeExpiredAttempt && (
          <CardDescription>Czas minął. Wynik obliczono z zapisanych odpowiedzi.</CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-8">
        <p className="text-center font-medium">
          Zdobyte cegiełki: <BricksAmount amount={attempt.earnedXp} />
        </p>
        {attempt.endReason === timeExpiredAttempt && attempt.badges.length > 0 && (
          <EarnedBadges badges={attempt.badges} />
        )}
        <div className="grid gap-8 @2xl/attempt-result:grid-cols-[1fr_2fr] @2xl/attempt-result:items-center">
          <div className="flex justify-center">
            <SessionResultRing
              percent={result.percent}
              label={sessionResultRingLabel({
                percent: result.percent,
                correct: result.correct,
                total: result.scored,
                answered: result.scored - result.unanswered,
              })}
            >
              <SessionResultRingArc
                className="stroke-muted-foreground/20"
                value={result.scored - result.unanswered}
                total={result.scored}
              />
              <SessionResultRingArc
                className="stroke-success delay-150"
                value={result.correct}
                total={result.scored}
              />
            </SessionResultRing>
          </div>
          <div className="grid gap-5 @md/attempt-result:grid-cols-2">
            <ItemGroup
              aria-label="Odpowiedzi"
              className="gap-5"
            >
              <SessionResultRow
                icon={<CircleCheck />}
                iconClassName="bg-success/10 text-success"
                label="Poprawne"
                value={`${result.correct} z ${result.scored}`}
              />
              <SessionResultRow
                icon={<CircleX />}
                iconClassName="bg-destructive/10 text-destructive"
                label="Błędne łącznie"
                value={String(result.incorrect)}
              />
              <SessionResultRow
                icon={<CircleHelp />}
                label="W tym bez odpowiedzi"
                value={String(result.unanswered)}
              />
            </ItemGroup>
            <ItemGroup
              aria-label="Czas"
              className="gap-5"
            >
              <SessionResultRow
                icon={<Clock />}
                label="Czas rozwiązywania"
                value={formatDuration(Duration.seconds(result.activeSeconds))}
              />
              <SessionResultRow
                icon={<Pause />}
                label="Liczba przerw"
                value={String(result.pauseCount)}
              />
              <SessionResultRow
                icon={<Timer />}
                label="Czas przerw"
                value={formatDuration(Duration.seconds(result.pauseSeconds))}
              />
            </ItemGroup>
          </div>
        </div>
        {attempt.retryOf === null && <ExamResultShareButton attempt={attempt} />}
        <AttemptSectionResults result={result} />
      </CardContent>
    </Card>
  )
}

export const AttemptResultCardSkeleton = () => (
  <Card className="@container/attempt-result">
    <CardHeader className="justify-items-center">
      <TextSkeleton
        size="2xl"
        className="w-56"
      />
      <TextSkeleton
        size="sm"
        className="w-72 max-w-full"
      />
    </CardHeader>
    <CardContent className="flex flex-col gap-8">
      <TextSkeleton
        size="base"
        className="w-44 self-center"
      />
      <div className="grid gap-8 @2xl/attempt-result:grid-cols-[1fr_2fr] @2xl/attempt-result:items-center">
        <div className="flex justify-center">
          <Skeleton className="size-48 shrink-0 rounded-full" />
        </div>
        <div className="grid gap-5 @md/attempt-result:grid-cols-2">
          <ResultRowsSkeleton />
          <ResultRowsSkeleton />
        </div>
      </div>
      <Skeleton className="h-8 w-40 self-center rounded-full" />
      <AttemptSectionResultsSkeleton />
    </CardContent>
  </Card>
)

const ResultRowsSkeleton = () => (
  <div className="flex flex-col gap-5">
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
            size="base"
            className="w-16"
          />
        </div>
      </div>
    ))}
  </div>
)
