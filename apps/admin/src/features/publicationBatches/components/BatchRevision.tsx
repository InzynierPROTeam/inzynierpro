import type { Uuid } from '@inzpro/domain/common/id'
import { writtenCandidate, type CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import {
  OralRevisionContent,
  OralRevisionSkeleton,
} from '~admin/features/oralContent/components/OralRevisionContent'
import { staffRouteApi } from '~admin/features/staff/utils'
import {
  RevisionContent,
  RevisionContentSkeleton,
} from '~admin/features/writtenContent/components/RevisionContent'

import { oralOptions, writtenOptions } from '../utils'

type Props = { kind: CandidateKind; questionId: Uuid; revisionId: Uuid }

export const BatchRevision = ({ kind, questionId, revisionId }: Props) => {
  const { session } = staffRouteApi.useRouteContext()

  return kind === writtenCandidate ? (
    <SuspenseQueryWrapper fallback={<RevisionContentSkeleton />}>
      <SuspenseQuery
        options={writtenOptions(session.user.id, questionId, revisionId)}
        isDataEmpty={() => false}
      >
        {revision => <RevisionContent revision={revision} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  ) : (
    <SuspenseQueryWrapper fallback={<OralRevisionSkeleton />}>
      <SuspenseQuery
        options={oralOptions(session.user.id, questionId, revisionId)}
        isDataEmpty={() => false}
      >
        {revision => <OralRevisionContent revision={revision} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
