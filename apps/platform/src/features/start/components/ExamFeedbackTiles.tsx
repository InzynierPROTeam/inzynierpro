import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ExamFeedbackTile } from './ExamFeedbackTile'

const isOfferedOnStart = (feedback: ExamFeedback) => feedback.isAfterExam && !feedback.isDismissed

export const ExamFeedbackTiles = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={examFeedbackQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
        })}
        isDataEmpty={data => !data.parts.some(isOfferedOnStart)}
        noDataFallback={null}
      >
        {({ parts }) =>
          parts.filter(isOfferedOnStart).map(feedback => (
            <ExamFeedbackTile
              key={`${feedback.examSession.id}-${feedback.examPart}`}
              feedback={feedback}
            />
          ))
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
