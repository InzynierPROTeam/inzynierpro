import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import {
  contentPublishPermission,
  contentVerifyPermission,
  hasPermission,
} from '@inzpro/domain/common/permission'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { isVerificationOutdated } from '~admin/features/content/utils/verification'
import { staffRouteApi } from '~admin/features/staff/utils'

import { PublishOralDraft } from './PublishOralDraft'
import { VerifyOralDraft } from './VerifyOralDraft'

type OralDraftDecisionsProps = {
  revision: OralRevision
  publishedRevisionId: OralRevisionId | null
  disabled: boolean
}

export const OralDraftDecisions: React.FC<OralDraftDecisionsProps> = ({
  revision,
  publishedRevisionId,
  disabled,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <>
      {hasPermission(session, contentVerifyPermission) && (
        <VerifyOralDraft
          revision={revision}
          disabled={disabled || Boolean(revision.blocker)}
        />
      )}
      {hasPermission(session, contentPublishPermission) && (
        <PublishOralDraft
          revision={revision}
          publishedRevisionId={publishedRevisionId}
          disabled={disabled || revision.verification === null || isVerificationOutdated(revision)}
        />
      )}
    </>
  )
}

export const OralDraftDecisionsSkeleton = () => {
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
