import type { AttemptReviewQuestion } from '@inzpro/api-contracts/modules/mock-exams/responses'
import type { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import {
  AnswerOption,
  AnswerOptionIndicator,
  AnswerOptionSkeleton,
  AnswerOptionText,
  answerOptionTones,
} from '@inzpro/ui/components/answer-option'
import { Badge } from '@inzpro/ui/components/badge'
import { Card, CardContent, CardHeader } from '@inzpro/ui/components/card'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { withAnswerLetters } from '@inzpro/utils/answer'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Match } from 'effect'
import { Check, X } from 'lucide-react'
import type React from 'react'
import {
  SessionAnswerExplanation,
  SessionAnswerExplanationContent,
  SessionAnswerExplanationMore,
} from '~platform/features/learningSession/components/SessionAnswerExplanation'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { attemptSummaryRouteApi } from '../utils'
import { AttemptReviewActions } from './AttemptReviewActions'

const answerTone = (
  question: AttemptReviewQuestion,
  answerId: AttemptReviewQuestion['correctAnswerId'],
) => {
  if (answerId === question.correctAnswerId) {
    return question.selectedAnswerId === null ? 'primary' : 'correct'
  }

  return answerId === question.selectedAnswerId ? 'incorrect' : 'neutral'
}

type AttemptReviewQuestionCardProps = { question: AttemptReviewQuestion }

export const AttemptReviewQuestionCard: React.FC<AttemptReviewQuestionCardProps> = ({
  question,
}) => (
  <article>
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">Pytanie {question.position}</span>
            <AttemptReviewSectionBadge section={question.section} />
          </div>
          <AttemptReviewActions question={question} />
        </div>
        <h3 className="leading-relaxed font-medium">{question.body}</h3>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {question.isWithdrawn && (
          <p className="text-muted-foreground text-sm">
            Pytanie wycofane — wynik tego podejścia jest niepełny.
          </p>
        )}
        {question.selectedAnswerId === null && (
          <p className="text-muted-foreground text-sm">Bez odpowiedzi</p>
        )}
        <RadioGroup
          aria-label={`Odpowiedzi do pytania ${question.position}`}
          value={question.selectedAnswerId ?? ''}
          disabled
          className="@container flex flex-col gap-3"
        >
          {withAnswerLetters(question.answers).map(([answer, letter]) => {
            const tone = answerTone(question, answer.id)

            return (
              <AnswerOption
                key={answer.id}
                value={answer.id}
                tone={tone}
              >
                <AnswerOptionIndicator>
                  {Match.value(tone).pipe(
                    Match.when(
                      Match.is(answerOptionTones.correct, answerOptionTones.primary),
                      () => <Check aria-hidden />,
                    ),
                    Match.when(answerOptionTones.incorrect, () => <X aria-hidden />),
                    Match.when(answerOptionTones.neutral, () => letter),
                    Match.exhaustive,
                  )}
                </AnswerOptionIndicator>
                <AnswerOptionText>
                  {answer.text}
                  {answer.id === question.correctAnswerId && (
                    <span className="sr-only"> · Poprawna odpowiedź</span>
                  )}
                  {answer.id === question.selectedAnswerId && (
                    <span className="sr-only"> · Twoja odpowiedź</span>
                  )}
                </AnswerOptionText>
              </AnswerOption>
            )
          })}
        </RadioGroup>
        <div className="flex flex-col gap-3">
          <h4 className="text-muted-foreground text-sm font-medium">Wyjaśnienie</h4>
          <SessionAnswerExplanation>
            <SessionAnswerExplanationContent explanation={question.explanation} />
            <SessionAnswerExplanationMore references={question.references} />
          </SessionAnswerExplanation>
        </div>
      </CardContent>
    </Card>
  </article>
)

type AttemptReviewSectionBadgeProps = { section: ExamSectionPosition }

const AttemptReviewSectionBadge: React.FC<AttemptReviewSectionBadgeProps> = ({ section }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptSummaryRouteApi.useParams()

  const { data: sectionName } = useSuspenseQuery({
    ...mockExamAttemptQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, attemptId },
    }),
    select: attempt => attempt?.sections.find(({ position }) => position === section)?.name,
  })

  return sectionName !== undefined && <Badge variant="outline">{sectionName}</Badge>
}

export const AttemptReviewQuestionCardSkeleton = () => (
  <Card>
    <CardHeader className="gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <TextSkeleton
            size="sm"
            className="w-20"
          />
          <Skeleton className="h-6 w-32 rounded-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="size-8 rounded-full" />
        </div>
      </div>
      <TextSkeleton
        size="base"
        leading="relaxed"
        lines={2}
        className="max-w-xl"
      />
    </CardHeader>
    <CardContent className="flex flex-col gap-5">
      <div className="@container flex flex-col gap-3">
        <AnswerOptionSkeleton textClassName="max-w-24" />
        <AnswerOptionSkeleton textClassName="max-w-40" />
        <AnswerOptionSkeleton textClassName="max-w-32" />
      </div>
      <div className="flex flex-col gap-3">
        <TextSkeleton
          size="sm"
          className="w-24"
        />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    </CardContent>
  </Card>
)
