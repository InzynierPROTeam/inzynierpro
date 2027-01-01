import type { Uuid } from '@inzpro/domain/common/id'
import { writtenCandidate, type CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { ClassificationPaths } from '~admin/features/content/components/ClassificationFields'
import {
  OralRevisionContent,
  OralRevisionSkeleton,
} from '~admin/features/oralContent/components/OralRevisionContent'
import { staffRouteApi } from '~admin/features/staff/utils'
import {
  RevisionContent,
  RevisionContentSkeleton,
} from '~admin/features/writtenContent/components/RevisionContent'

import { oralOptions, oralQuestionOptions, writtenOptions, writtenQuestionOptions } from '../utils'

type Props = { kind: CandidateKind; questionId: Uuid; revisionId: Uuid }

export const BatchRevision = ({ kind, questionId, revisionId }: Props) => {
  const { session } = staffRouteApi.useRouteContext()

  return kind === writtenCandidate ? (
    <SuspenseQueryWrapper fallback={<RevisionContentSkeleton />}>
      <SuspenseQuery
        options={writtenQuestionOptions(session.user.id, questionId)}
        isDataEmpty={() => false}
      >
        {question => (
          <SuspenseQuery
            options={writtenOptions(session.user.id, questionId, revisionId)}
            isDataEmpty={() => false}
          >
            {revision => (
              <ClassificationPaths value={question.paths}>
                <RevisionContent revision={revision} />
              </ClassificationPaths>
            )}
          </SuspenseQuery>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  ) : (
    <SuspenseQueryWrapper fallback={<OralRevisionSkeleton />}>
      <SuspenseQuery
        options={oralQuestionOptions(session.user.id, questionId)}
        isDataEmpty={() => false}
      >
        {question => (
          <SuspenseQuery
            options={oralOptions(session.user.id, questionId, revisionId)}
            isDataEmpty={() => false}
          >
            {revision => (
              <ClassificationPaths value={question.paths}>
                <OralRevisionContent revision={revision} />
              </ClassificationPaths>
            )}
          </SuspenseQuery>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
