import type { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import {
  getExamResultPosterContent,
  SHARE_POSTER_FILENAMES,
  sharePosterDialogCopy,
} from '@inzpro/utils/poster'
import { Option } from 'effect'
import type React from 'react'
import { useState } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { ExamResultSharePoster } from './ExamResultSharePoster'
import { SharePosterDialog } from './SharePosterDialog'

type ExamResultShareButtonProps = {
  attempt: MockExamAttempt
}

export const ExamResultShareButton: React.FC<ExamResultShareButtonProps> = ({ attempt }) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const [content] = useState(() => getExamResultPosterContent(attempt, selectedPath))

  return Option.match(content, {
    onNone: () => null,
    onSome: posterContent => (
      <SharePosterDialog
        copy={sharePosterDialogCopy.examResult}
        filename={SHARE_POSTER_FILENAMES.examResult}
        triggerVariant="primary"
        triggerClassName="self-center"
        poster={
          <ExamResultSharePoster
            content={posterContent}
            examSessionName={selectedPath.goal.sessionName}
          />
        }
      />
    ),
  })
}
