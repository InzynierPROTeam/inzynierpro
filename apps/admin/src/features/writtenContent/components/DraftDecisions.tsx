import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  contentPublishPermission,
  contentVerifyPermission,
  hasPermission,
} from '@inzpro/domain/common/permission'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { isVerificationOutdated } from '~admin/features/content/utils/verification'
import { staffRouteApi } from '~admin/features/staff/utils'

import { PublishDraft } from './PublishDraft'
import { VerifyDraft } from './VerifyDraft'

export const DraftDecisionsSkeleton = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <>
      {hasPermission(session, contentVerifyPermission) && (
        <Skeleton className="h-9 w-28 rounded-4xl" />
      )}
      {hasPermission(session, contentPublishPermission) && (
        <Skeleton className="h-9 w-28 rounded-4xl" />
      )}
    </>
  )
}

type DraftDecisionsProps = {
  revision: WrittenRevision
  publishedRevisionId: QuestionRevisionId | null
  disabled: boolean
}

export const DraftDecisions: React.FC<DraftDecisionsProps> = ({
  revision,
  publishedRevisionId,
  disabled,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <>
      {hasPermission(session, contentVerifyPermission) && (
        <VerifyDraft
          revision={revision}
          disabled={disabled || Boolean(revision.blocker)}
        />
      )}
      {hasPermission(session, contentPublishPermission) && (
        <PublishDraft
          revision={revision}
          publishedRevisionId={publishedRevisionId}
          disabled={disabled || revision.verification === null || isVerificationOutdated(revision)}
        />
      )}
    </>
  )
}
