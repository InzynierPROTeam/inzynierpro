import type { ReleaseWrittenDraftError } from '@inzpro/api-client/modules/written-content'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  contentEditPermission,
  contentVerifyPermission,
  hasPermission,
} from '@inzpro/domain/common/permission'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { HeldDraftAlert } from '~admin/features/content/components/HeldDraftAlert'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { useReleaseDraftMutation } from '../hooks/useReleaseDraftMutation'
import { questionRouteApi } from '../utils/routes'

type HeldDraftProps = {
  revision: WrittenRevision
  disabled: boolean
}

export const HeldDraft: React.FC<HeldDraftProps> = ({ revision, disabled }) => {
  const { questionId } = questionRouteApi.useParams()
  const { session } = staffRouteApi.useRouteContext()
  const mutation = useReleaseDraftMutation()

  if (!revision.blocker) {
    return null
  }

  const required = revision.review?.reasons.length ? contentEditPermission : contentVerifyPermission

  const release = (reason: string) => {
    const request = {
      params: { questionId, revisionId: revision.revisionId },
      payload: { version: revision.version, reason },
    }

    void toast.promise(mutation.mutateAsync(request), {
      loading: { title: m['content.releasing']() },
      success: { title: m['content.released']() },
      error: (error: ReleaseWrittenDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag('WrittenDraftConflict', 'WrittenQuestionNotFound', () =>
            m['content.conflict'](),
          ),
          Match.orElse(() => m['content.releaseFailed']()),
        ),
      }),
    })
  }

  return (
    <HeldDraftAlert
      reason={revision.blocker}
      releasable={hasPermission(session, required)}
      pending={mutation.isPending}
      disabled={disabled}
      onRelease={release}
    />
  )
}
