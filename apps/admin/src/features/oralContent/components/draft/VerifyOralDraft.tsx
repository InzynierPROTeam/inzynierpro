import type { VerifyOralDraftError } from '@inzpro/api-client/modules/oral-content'
import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import { maximumVerificationReasoningLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { useState } from 'react'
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
  const [reason, setReason] = useState('')
  const mutation = useVerifyOralDraftMutation()

  const verify: React.ComponentProps<typeof VerificationDialog>['onVerify'] = (
    verification,
    version,
    close,
  ) => {
    const noChecksReason = reason.trim()
    const verified = { version, verification }
    const payload = noChecksReason ? { ...verified, noChecksReason } : verified

    const request = {
      params: { questionId, revisionId: revision.revisionId },
      payload,
    }

    void toast.promise(mutation.mutateAsync(request, { onSuccess: close }), {
      loading: { title: m['content.verifying']() },
      success: { title: m['content.verified']() },
      error: (error: VerifyOralDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag('OralDraftConflict', 'OralQuestionNotFound', () => m['content.conflict']()),
          Match.tag('OralDraftNeedsReview', () => m['content.draftNeedsReview']()),
          Match.tag('OralDraftVerificationMismatch', () => m['content.verificationIncomplete']()),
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
    >
      <Field>
        <FieldLabel htmlFor="noChecksReason">{m['content.noChecksReason']()}</FieldLabel>
        <Textarea
          id="noChecksReason"
          value={reason}
          onChange={event => setReason(event.target.value)}
          maxLength={maximumVerificationReasoningLength}
          disabled={mutation.isPending}
        />
      </Field>
    </VerificationDialog>
  )
}
