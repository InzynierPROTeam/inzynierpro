import type { AttemptReviewQuestion } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { mockExamReviewLocation } from '@inzpro/domain/modules/submissions/question-report'
import { Button } from '@inzpro/ui/components/button'
import { Flag } from 'lucide-react'
import type React from 'react'
import { QuestionReportDialog } from '~platform/features/submissions/components/QuestionReportDialog'

import { attemptSummaryRouteApi } from '../utils'
import { AttemptFavoriteButton } from './AttemptFavoriteButton'
import { AttemptNoteDialog } from './AttemptNoteDialog'

type AttemptReviewActionsProps = { question: AttemptReviewQuestion }

export const AttemptReviewActions: React.FC<AttemptReviewActionsProps> = ({ question }) => {
  const { attemptId } = attemptSummaryRouteApi.useParams()

  return (
    <div className="flex flex-wrap gap-2">
      <AttemptFavoriteButton question={question} />
      <AttemptNoteDialog question={question} />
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
        target={{ kind: writtenQuestionRevision, revisionId: question.questionRevisionId }}
        location={mockExamReviewLocation}
        locationId={attemptId}
      />
    </div>
  )
}
