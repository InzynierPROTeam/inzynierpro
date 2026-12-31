import { QuestionNotFound } from '@inzpro/api-contracts/modules/learning/errors'
import type { OralQuestionDetails } from '@inzpro/api-contracts/modules/oral-study/responses'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { readOnlyCardLocation } from '@inzpro/domain/modules/submissions/question-report'
import { oralQuestionDetailsQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardContent, CardHeader } from '@inzpro/ui/components/card'
import { RichText } from '@inzpro/ui/components/rich-text'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { Flag, ListChecks } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { QuestionFavoriteButton } from '~platform/features/favorites/components/QuestionFavoriteButton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { MyChamberSourceBadge } from '~platform/features/oralChamber/components/MyChamberSourceBadge'
import { OralAnswerExpansion } from '~platform/features/oralSession/components/OralAnswerExpansion'
import { selfAssessmentLevels } from '~platform/features/oralSession/utils'
import { oralStudyLabels } from '~platform/features/oralSession/utils'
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

import { useSaveOralQuestionDetailsNoteMutation } from '../hooks/useSaveOralQuestionDetailsNoteMutation'
import { useToggleOralQuestionDetailsFavoriteMutation } from '../hooks/useToggleOralQuestionDetailsFavoriteMutation'
import { oralQuestionDetailsRouteApi } from '../utils'

const skeletonLines = 4

export const OralQuestionDetailsSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/ustny' }} />
    <SuspenseQueryWrapper
      fallback={<OralQuestionDetailsSkeleton />}
      errorFallback={props =>
        Schema.is(QuestionNotFound)(props.error) ? (
          <QuestionUnavailable />
        ) : (
          <DefaultErrorFallback {...props} />
        )
      }
    >
      <OralQuestionDetailsContent />
    </SuspenseQueryWrapper>
  </section>
)

const OralQuestionDetailsContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { questionId } = oralQuestionDetailsRouteApi.useParams()

  return (
    <SuspenseQuery
      options={oralQuestionDetailsQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, questionId },
      })}
      isDataEmpty={() => false}
    >
      {details => (
        <article className="flex flex-col gap-6">
          <QuestionDetailsHeader
            label="Pytanie ustne"
            badge={<MyChamberSourceBadge sourceKinds={details.myChamberSourceKinds} />}
            actions={<OralQuestionDetailsActions details={details} />}
          />
          <Card>
            <CardHeader>
              <h1 className="text-lg leading-snug font-semibold">
                <RichText
                  content={details.body.content}
                  assets={details.body.assets}
                />
              </h1>
            </CardHeader>
            <CardContent className="*:text-current/70">
              <h2 className="sr-only">Przygotowana odpowiedź</h2>
              <RichText
                content={details.answer.content}
                assets={details.answer.assets}
              />
              {details.expansion && <OralAnswerExpansion expansion={details.expansion} />}
            </CardContent>
          </Card>
          <OralExamReports details={details} />
          <OralQuestionLearning learning={details.learning} />
          <QuestionReferences references={details.references} />
        </article>
      )}
    </SuspenseQuery>
  )
}

type OralExamReportsProps = { details: OralQuestionDetails }

const OralExamReports = ({ details }: OralExamReportsProps) => {
  const { reportedChambers, officialChambers, latestExamSession } = details
  const labels = oralStudyLabels()

  if (!reportedChambers.length && !officialChambers.length && !latestExamSession) {
    return null
  }

  return (
    <div className="text-muted-foreground flex flex-col gap-1 text-sm">
      {reportedChambers.length > 0 && (
        <p>
          {labels.reported}: {reportedChambers.join(', ')}
        </p>
      )}
      {latestExamSession && (
        <p>
          {labels.session}: {latestExamSession}
        </p>
      )}
      {officialChambers.length > 0 && (
        <p>
          {labels.official}: {officialChambers.join(', ')}
        </p>
      )}
    </div>
  )
}

type OralQuestionLearningProps = { learning: OralQuestionDetails['learning'] }

const OralQuestionLearning = ({ learning }: OralQuestionLearningProps) => {
  const { hardCount, mediumCount, easyCount, lastSelfAssessment } = learning

  return (
    <QuestionLearningCard
      hasEarlierAttempts={learning.hasEarlierAttempts}
      reviewAvailableAt={learning.reviewAvailableAt}
      stats={
        <QuestionLearningMetric
          icon={<ListChecks />}
          label="Samooceny"
        >
          {joinWithDivider(
            [`${hardCount} trudne`, `${mediumCount} średnie`, `${easyCount} łatwe`],
            ' · ',
          )}
        </QuestionLearningMetric>
      }
      lastAttempt={
        lastSelfAssessment === null
          ? null
          : {
              answeredAt: lastSelfAssessment.answeredAt,
              result: selfAssessmentLevels[lastSelfAssessment.rating].label,
            }
      }
    />
  )
}

type OralQuestionDetailsActionsProps = { details: OralQuestionDetails }

const OralQuestionDetailsActions: React.FC<OralQuestionDetailsActionsProps> = ({ details }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const req = { params: { qualificationPathId: selectedPath.id, questionId: details.questionId } }
  const favorite = useToggleOralQuestionDetailsFavoriteMutation(user.id, req)
  const note = useSaveOralQuestionDetailsNoteMutation(user.id, req)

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
        target={{ kind: oralQuestionRevision, revisionId: details.oralRevisionId }}
        location={readOnlyCardLocation}
        locationId={details.questionId}
      />
    </div>
  )
}

const OralQuestionDetailsSkeleton = () => (
  <div
    aria-hidden
    className="flex flex-col gap-6"
  >
    <QuestionDetailsHeaderSkeleton label="Pytanie ustne" />
    <Card>
      <CardHeader>
        <TextSkeleton
          size="lg"
          leading="snug"
          lines={2}
          className="max-w-xl"
        />
      </CardHeader>
      <CardContent>
        <TextSkeleton
          lines={skeletonLines}
          className="max-w-xl"
        />
      </CardContent>
    </Card>
    <QuestionLearningCardSkeleton />
  </div>
)
