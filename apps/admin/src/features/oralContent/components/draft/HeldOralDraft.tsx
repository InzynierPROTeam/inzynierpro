import type { ReleaseOralDraftError } from '@inzpro/api-client/modules/oral-content'
import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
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

import { useReleaseOralDraftMutation } from '../../hooks/useReleaseOralDraftMutation'
import { oralQuestionRoute } from '../../utils/routes'

type HeldOralDraftProps = {
  revision: OralRevision
  disabled: boolean
}

export const HeldOralDraft: React.FC<HeldOralDraftProps> = ({ revision, disabled }) => {
  const { questionId } = oralQuestionRoute.useParams()
  const { session } = staffRouteApi.useRouteContext()
  const mutation = useReleaseOralDraftMutation()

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
      error: (error: ReleaseOralDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag('OralDraftConflict', 'OralQuestionNotFound', () => m['content.conflict']()),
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
