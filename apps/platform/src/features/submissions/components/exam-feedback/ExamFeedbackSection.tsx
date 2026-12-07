import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { examFeedbackStepValues } from '@inzpro/domain/modules/submissions/exam-feedback'
import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Array as Arr } from 'effect'
import { CalendarClock } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { examFeedbackPartOf, examFeedbackRouteApi, examFeedbacksAfterExam } from '../../utils'
import { ExamFeedbackPartChoice } from './ExamFeedbackPartChoice'
import { ExamFeedbackSurvey } from './ExamFeedbackSurvey'

export const ExamFeedbackSection = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <section className="app-layout-section @container gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/start' }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Ankieta po egzaminie</SectionHeaderTitle>
            <SectionHeaderDescription>
              Powiedz nam, jak poszedł Ci egzamin i jak pomogła Ci platforma.
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <div className="flex w-full max-w-2xl flex-col self-center">
        <SuspenseQueryWrapper fallback={<ExamFeedbackSkeleton />}>
          <SuspenseQuery
            options={{
              ...examFeedbackQueryOptions(apiHttpClient, session.user.id, {
                params: { qualificationPathId: selectedPath.id },
              }),
              select: examFeedbacksAfterExam,
            }}
            isDataEmpty={parts => parts.length === 0}
            noDataFallback={<ExamFeedbackNotYet />}
          >
            {parts => <ExamFeedbackParts parts={parts} />}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </div>
    </section>
  )
}

type ExamFeedbackPartsProps = { parts: ReadonlyArray<ExamFeedback> }

const ExamFeedbackParts: React.FC<ExamFeedbackPartsProps> = ({ parts }) => {
  const { egzamin } = examFeedbackRouteApi.useSearch()
  const feedback = examFeedbackPartOf(parts, egzamin)

  return feedback === undefined ? (
    <ExamFeedbackPartChoice parts={parts} />
  ) : (
    <ExamFeedbackSurvey
      key={`${feedback.examSession.id}-${feedback.examPart}`}
      feedback={feedback}
    />
  )
}

const ExamFeedbackSkeleton = () => (
  <div className="flex flex-col gap-12">
    <div className="flex justify-center gap-8 max-sm:gap-4">
      {Arr.makeBy(examFeedbackStepValues.length, index => (
        <Skeleton
          key={index}
          className="size-8 rounded-full"
        />
      ))}
    </div>
    <Skeleton className="h-64 rounded-2xl" />
  </div>
)

const ExamFeedbackNotYet = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CalendarClock />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Ankieta będzie dostępna po egzaminie</EmptyTitle>
      <EmptyDescription>
        Wróć tutaj, gdy Twój egzamin pisemny lub ustny będzie za Tobą.
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
)
