import type {
  MockExamAttemptSummary,
  MockExamResult,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { Badge } from '@inzpro/ui/components/badge'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDateTime, formatDuration } from '@inzpro/utils/date'
import { Link } from '@tanstack/react-router'
import { Duration } from 'effect'
import { ChevronRight } from 'lucide-react'
import type React from 'react'

import { examVerdictLabel } from '../utils'

type MockExamAttemptItemProps = { attempt: MockExamAttemptSummary }

export const MockExamAttemptItem: React.FC<MockExamAttemptItemProps> = ({ attempt }) => (
  <Item
    variant="background-soft"
    render={
      <Link
        to="/egzamin-probny/podejscie/$attemptId/podsumowanie"
        params={{ attemptId: attempt.id }}
      />
    }
  >
    <ItemContent className="gap-1">
      {attempt.result !== null && <AttemptResult result={attempt.result} />}
      <ItemDescription className="text-xs">
        <time dateTime={attempt.startedAt}>{formatDateTime(attempt.startedAt)}</time>
        {attempt.result !== null && (
          <>, czas trwania {formatDuration(Duration.seconds(attempt.result.activeSeconds))}</>
        )}
      </ItemDescription>
    </ItemContent>
    <ItemActions>
      <ChevronRight
        aria-hidden="true"
        className="size-4 transition-transform group-hover/item:translate-x-0.5"
      />
    </ItemActions>
  </Item>
)

type AttemptResultProps = { result: MockExamResult }

const AttemptResult: React.FC<AttemptResultProps> = ({ result }) => (
  <>
    <Badge
      size="sm"
      variant={
        result.passed === null
          ? 'outline'
          : result.passed
            ? 'outline-success'
            : 'outline-destructive'
      }
    >
      {examVerdictLabel(result.passed)}
    </Badge>
    <ItemTitle>
      {result.percent}%, poprawnych {result.correct}/{result.scored}
    </ItemTitle>
  </>
)

export const MockExamAttemptItemSkeleton = () => (
  <Item
    variant="background-soft"
    aria-hidden
  >
    <ItemContent className="gap-1">
      <Skeleton className="h-5 w-20 rounded-full" />
      <TextSkeleton
        size="sm"
        leading="snug"
        className="w-40"
      />
      <TextSkeleton
        size="xs"
        className="w-52"
      />
    </ItemContent>
    <ItemActions>
      <ChevronRight className="size-4 animate-pulse" />
    </ItemActions>
  </Item>
)
