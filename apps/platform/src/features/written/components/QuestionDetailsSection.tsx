import { QuestionNotFound } from '@inzpro/api-contracts/modules/learning/errors'
import type { QuestionDetails } from '@inzpro/api-contracts/modules/written-study/responses'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { readOnlyCardLocation } from '@inzpro/domain/modules/submissions/question-report'
import { questionDetailsQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import {
  AnswerOption,
  AnswerOptionText,
  answerOptionVariants,
} from '@inzpro/ui/components/answer-option'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardContent, CardHeader } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { RichText } from '@inzpro/ui/components/rich-text'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { Check, Flag, Lightbulb, TrendingUp } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import {
  QuestionSectionItem,
  QuestionSectionItemSkeleton,
} from '~platform/components/QuestionSectionItem'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { QuestionFavoriteButton } from '~platform/features/favorites/components/QuestionFavoriteButton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { QuestionDetailsNoteDialog } from '~platform/features/questionNotes/components/QuestionDetailsNoteDialog'
import {
  QuestionDetailsHeader,
  QuestionDetailsHeaderSkeleton,
} from '~platform/features/sources/components/QuestionDetailsHeader'
import {
  QuestionLearningCard,
  QuestionLearningCardSkeleton,
  QuestionLearningMetric,
} from '~platform/features/sources/components/QuestionLearningCard'
import { QuestionReferences } from '~platform/features/sources/components/QuestionReferences'
import { QuestionUnavailable } from '~platform/features/sources/components/QuestionUnavailable'
import { QuestionReportDialog } from '~platform/features/submissions/components/QuestionReportDialog'
import { apiHttpClient } from '~platform/lib/api-client'

import { useSaveQuestionDetailsNoteMutation } from '../hooks/useSaveQuestionDetailsNoteMutation'
import { useToggleQuestionDetailsFavoriteMutation } from '../hooks/useToggleQuestionDetailsFavoriteMutation'
import { questionDetailsRouteApi } from '../utils'

export const QuestionDetailsSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/pisemny' }} />
    <SuspenseQueryWrapper
      fallback={<QuestionDetailsSkeleton />}
      errorFallback={props =>
        Schema.is(QuestionNotFound)(props.error) ? (
          <QuestionUnavailable />
        ) : (
          <DefaultErrorFallback {...props} />
        )
      }
    >
      <QuestionDetailsContent />
    </SuspenseQueryWrapper>
  </section>
)

const QuestionDetailsContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { questionId } = questionDetailsRouteApi.useParams()

  return (
    <SuspenseQuery
      options={questionDetailsQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, questionId },
      })}
      isDataEmpty={() => false}
    >
      {details => (
        <article className="flex flex-col gap-6">
          <QuestionDetailsHeader
            label="Pytanie pisemne"
            actions={<QuestionDetailsActions details={details} />}
          />
          <Card>
            <CardHeader>
              <h1 className="text-lg leading-snug font-semibold">{details.body}</h1>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <RadioGroup
                aria-label="Odpowiedzi"
                value={details.answers.find(answer => answer.isCorrect)?.id ?? ''}
                disabled
                className="flex flex-col gap-3"
              >
                {details.answers.map(answer => (
                  <AnswerOption
                    key={answer.id}
                    value={answer.id}
                    tone={answer.isCorrect ? 'correct' : 'neutral'}
                  >
                    <AnswerOptionText>
                      {answer.text}
                      {answer.isCorrect && <span className="sr-only"> · Poprawna odpowiedź</span>}
                    </AnswerOptionText>
                    {answer.isCorrect && (
                      <Check
                        aria-hidden
                        className="text-success size-4 shrink-0"
                      />
                    )}
                  </AnswerOption>
                ))}
              </RadioGroup>
              <QuestionSectionItem
                variant="outline"
                title={
                  <>
                    <IconWrapper
                      variant="primary-soft"
                      size="xs"
                    >
                      <Lightbulb />
                    </IconWrapper>
                    Wyjaśnienie
                  </>
                }
              >
                <RichText
                  content={details.explanation.content}
                  assets={details.explanation.assets}
                />
              </QuestionSectionItem>
            </CardContent>
          </Card>
          <QuestionLearning learning={details.learning} />
          <QuestionReferences references={details.references} />
        </article>
      )}
    </SuspenseQuery>
  )
}

type QuestionLearningProps = { learning: QuestionDetails['learning'] }

const QuestionLearning = ({ learning }: QuestionLearningProps) => {
  const { answerCount, correctCount, lastAnswer } = learning
  const correctPercent = ratioToPercent(calculateCompletionRatio(correctCount, answerCount))

  return (
    <QuestionLearningCard
      hasEarlierAttempts={learning.hasEarlierAttempts}
      reviewAvailableAt={learning.reviewAvailableAt}
      stats={
        <QuestionLearningMetric
          icon={<TrendingUp />}
          label="Skuteczność"
        >
          {joinWithDivider(
            [`${correctCount}/${answerCount} poprawnych`, `${correctPercent}%`],
            ' · ',
          )}
        </QuestionLearningMetric>
      }
      lastAttempt={
        lastAnswer === null
          ? null
          : {
              answeredAt: lastAnswer.answeredAt,
              result: (
                <>
                  {lastAnswer.isCorrect ? 'Poprawna' : 'Błędna'}
                  {lastAnswer.isAssisted && ' z pomocą'}
                </>
              ),
            }
      }
    />
  )
}

type QuestionDetailsActionsProps = { details: QuestionDetails }

const QuestionDetailsActions: React.FC<QuestionDetailsActionsProps> = ({ details }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const req = { params: { qualificationPathId: selectedPath.id, questionId: details.questionId } }
  const favorite = useToggleQuestionDetailsFavoriteMutation(user.id, req)
  const note = useSaveQuestionDetailsNoteMutation(user.id, req)

  return (
    <div className="flex shrink-0 gap-2">
      <QuestionFavoriteButton
        isFavorite={details.isFavorite}
        disabled={favorite.isPending}
        onToggle={favorite.mutate}
      />
      <QuestionDetailsNoteDialog
        note={details.note}
        isSaving={note.isPending}
        onSave={note.mutateAsync}
      />
      <QuestionReportDialog
        trigger={
          <Button
            variant="outline"
            size="icon-md"
          >
            <Flag />
            <span className="sr-only">Zgłoś błąd</span>
          </Button>
        }
        target={{ kind: writtenQuestionRevision, revisionId: details.questionRevisionId }}
        location={readOnlyCardLocation}
        locationId={details.questionId}
      />
    </div>
  )
}

const QuestionDetailsSkeleton = () => (
  <div
    aria-hidden
    className="flex flex-col gap-6"
  >
    <QuestionDetailsHeaderSkeleton label="Pytanie pisemne" />
    <Card>
      <CardHeader>
        <TextSkeleton
          size="lg"
          leading="snug"
          lines={2}
          className="max-w-xl"
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <AnswerSkeleton />
          <AnswerSkeleton />
          <AnswerSkeleton />
        </div>
        <QuestionSectionItemSkeleton
          variant="outline"
          title={
            <>
              <IconWrapper
                variant="primary-soft"
                size="xs"
              >
                <Lightbulb />
              </IconWrapper>
              Wyjaśnienie
            </>
          }
        />
      </CardContent>
    </Card>
    <QuestionLearningCardSkeleton />
  </div>
)

const AnswerSkeleton = () => (
  <div className={answerOptionVariants()}>
    <TextSkeleton
      size="sm"
      leading="relaxed"
      className="max-w-sm"
    />
  </div>
)
