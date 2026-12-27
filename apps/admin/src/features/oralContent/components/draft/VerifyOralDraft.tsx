import type { VerifyOralDraftError } from '@inzpro/api-client/modules/oral-content'
import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { VerificationDialog } from '~admin/features/content/components/VerificationDialog'
import { m } from '~admin/paraglide/messages.js'

import { useVerifyOralDraftMutation } from '../../hooks/useVerifyOralDraftMutation'
import { oralQuestionRoute } from '../../utils/routes'

type VerifyOralDraftProps = {
  revision: OralRevision
  disabled: boolean
}

export const VerifyOralDraft: React.FC<VerifyOralDraftProps> = ({ revision, disabled }) => {
  const { questionId } = oralQuestionRoute.useParams()
  const mutation = useVerifyOralDraftMutation()

  const verify: React.ComponentProps<typeof VerificationDialog>['onVerify'] = (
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
      error: (error: VerifyOralDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag(
            'OralDraftConflict',
            'OralQuestionNotFound',
            'OralDraftVerificationMismatch',
            () => m['content.conflict'](),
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
      onVerify={verify}
    />
  )
}
