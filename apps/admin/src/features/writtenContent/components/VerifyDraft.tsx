import type { VerifyWrittenDraftError } from '@inzpro/api-client/modules/written-content'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { VerificationDialog } from '~admin/features/content/components/VerificationDialog'
import { m } from '~admin/paraglide/messages.js'

import { useVerifyDraftMutation } from '../hooks/useVerifyDraftMutation'
import { questionRouteApi } from '../utils/routes'

type VerifyDraftProps = {
  revision: WrittenRevision
  disabled: boolean
}

export const VerifyDraft: React.FC<VerifyDraftProps> = ({ revision, disabled }) => {
  const { questionId } = questionRouteApi.useParams()
  const mutation = useVerifyDraftMutation()

  const submitVerification: React.ComponentProps<typeof VerificationDialog>['onVerify'] = (
    verification,
    version,
    close,
  ) => {
    const request = {
      params: { questionId, revisionId: revision.revisionId },
      payload: { version, verification },
    }

    void toast.promise(mutation.mutateAsync(request, { onSuccess: close }), {
      loading: { title: m['content.verifying']() },
      success: { title: m['content.verified']() },
      error: (error: VerifyWrittenDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag('WrittenDraftConflict', 'WrittenQuestionNotFound', () =>
            m['content.conflict'](),
          ),
          Match.tag('WrittenDraftNeedsReview', () => m['content.draftNeedsReview']()),
          Match.tag('WrittenDraftVerificationMismatch', () =>
            m['content.verificationIncomplete'](),
          ),
          Match.tag('QuestionReferenceUnavailable', () => m['content.referenceUnavailable']()),
          Match.tag('QuestionReferenceUnlocated', () => m['content.referenceUnlocated']()),
          Match.tag('CompatibilityCheckRequired', () => m['contentProposals.required']()),
          Match.orElse(() => m['content.verifyFailed']()),
        ),
      }),
    })
  }

  return (
    <VerificationDialog
      version={revision.version}
      references={revision.references}
      disabled={disabled}
      pending={mutation.isPending}
      onVerify={submitVerification}
    />
  )
}
