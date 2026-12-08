import type { OralSessionQuestion } from '@inzpro/api-contracts/modules/oral-study/responses'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { oralSessionLocation } from '@inzpro/domain/modules/submissions/question-report'
import {
  oralSessionQueryOptions,
  oralSessionQuestionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardContent, CardFooter, CardHeader } from '@inzpro/ui/components/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { RichText } from '@inzpro/ui/components/rich-text'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { FileQuestionMark, Flag } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionQuestionWithdrawn } from '~platform/features/learningSession/components/SessionQuestionWithdrawn'
import { sessionReportLocation } from '~platform/features/learningSession/utils/session'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { MyChamberSourceBadges } from '~platform/features/oralChamber/components/MyChamberSourceBadges'
import { OralFavoriteToggleButton } from '~platform/features/oralFavorites/components/OralFavoriteToggleButton'
import { OralQuestionNoteDialog } from '~platform/features/oralQuestionNotes/components/OralQuestionNoteDialog'
import { QuestionReportDialog } from '~platform/features/submissions/components/QuestionReportDialog'
import { apiHttpClient } from '~platform/lib/api-client'

import { oralSessionQuestionRouteApi } from '../utils'
import { OralAnswerReveal } from './OralAnswerReveal'
import { OralSelfAssessmentActions } from './OralSelfAssessmentActions'

export const OralSessionQuestionCard = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId, questionNumber } = oralSessionQuestionRouteApi.useParams()

  return (
    <Card className="w-full max-w-3xl self-center">
      <SuspenseQueryWrapper fallback={<OralSessionQuestionSkeleton />}>
        <SuspenseQuery
          options={oralSessionQuestionQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, sessionId, position: questionNumber },
          })}
          isDataEmpty={question => question === null}
          noDataFallback={<MissingOralSessionQuestion />}
        >
          {question => (
            <>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <MyChamberSourceBadges sourceKinds={question.myChamberSourceKinds} />
                  <div className="ml-auto flex flex-wrap justify-end gap-2">
                    <OralFavoriteToggleButton question={question} />
                    <OralQuestionNoteDialog
                      key={question.questionId}
                      question={question}
                    />
                    <OralSessionQuestionReport
                      key={question.oralRevisionId}
                      question={question}
                    />
                  </div>
                </div>
                <h2 className="sr-only">Treść pytania</h2>
                <div className="text-base leading-relaxed font-medium">
                  <RichText
                    content={question.body.content}
                    assets={question.body.assets}
                  />
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                {question.isWithdrawn && question.selfAssessment === null && (
                  <SessionQuestionWithdrawn />
                )}
                <OralAnswerReveal
                  answer={question.answer}
                  references={question.references}
                />
              </CardContent>
              <CardFooter>
                <OralSelfAssessmentActions
                  key={question.position}
                  question={question}
                />
              </CardFooter>
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </Card>
  )
}

type OralSessionQuestionReportProps = {
  question: Pick<OralSessionQuestion, 'sessionId' | 'oralRevisionId'>
}

const OralSessionQuestionReport: React.FC<OralSessionQuestionReportProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { data: session } = useQuery(
    oralSessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId: question.sessionId },
    }),
  )

  if (session === undefined || session === null) {
    return null
  }

  return (
    <QuestionReportDialog
      trigger={
        <Button
          variant="ghost"
          size="sm"
        >
          <Flag />
          Zgłoś błąd
        </Button>
      }
      target={{ kind: oralQuestionRevision, revisionId: question.oralRevisionId }}
      location={sessionReportLocation(session.kind, oralSessionLocation)}
      locationId={question.sessionId}
    />
  )
}

const OralSessionQuestionSkeleton = () => (
  <>
    <CardHeader>
      <TextSkeleton
        size="base"
        leading="relaxed"
        lines={2}
        className="max-w-xl"
      />
    </CardHeader>
    <CardContent>
      <Button
        variant="outline"
        disabled
      >
        Pokaż odpowiedź
      </Button>
    </CardContent>
  </>
)

const MissingOralSessionQuestion = () => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <FileQuestionMark />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h1>Nie znaleziono pytania</h1>
        </EmptyTitle>
        <EmptyDescription>
          Ta sesja nauki nie istnieje, należy do innej ścieżki lub nie ma pytania o tym numerze.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          nativeButton={false}
          render={<Link to="/ustny" />}
        >
          Wróć do kategorii
        </Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)
