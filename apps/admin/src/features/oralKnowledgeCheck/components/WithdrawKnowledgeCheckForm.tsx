import type { WithdrawKnowledgeCheckRevisionError } from '@inzpro/api-client/modules/knowledge-check-content'
import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { maximumWithdrawalReasonLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { Button } from '@inzpro/ui/components/button'
import { DialogClose, DialogFooter } from '@inzpro/ui/components/dialog'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useWithdrawKnowledgeCheckRevisionMutation } from '../hooks/useWithdrawKnowledgeCheckRevisionMutation'
import { oralQuestionRoute } from '../utils/routes'

const withdrawalSchema = () =>
  Schema.Struct({
    reason: requiredText(maximumWithdrawalReasonLength, m['content.withdrawReasonRequired']()),
  })

type WithdrawKnowledgeCheckFormProps = {
  checkId: OralKnowledgeCheckId
  revisionId: OralKnowledgeCheckRevisionId
  onWithdrawn: VoidFunction
}

export const WithdrawKnowledgeCheckForm: React.FC<WithdrawKnowledgeCheckFormProps> = ({
  checkId,
  revisionId,
  onWithdrawn,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const mutation = useWithdrawKnowledgeCheckRevisionMutation(onWithdrawn)

  const form = useForm({
    defaultValues: { reason: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(withdrawalSchema())) },
    onSubmit: ({ value }) => {
      const request = {
        params: { questionId, checkId, revisionId },
        payload: { reason: value.reason.trim() },
      }

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['content.withdrawing']() },
        success: { title: m['knowledgeCheckContent.withdrawn']() },
        error: (error: WithdrawKnowledgeCheckRevisionError) => ({
          title: Match.value(error).pipe(
            Match.tag('KnowledgeCheckNotWithdrawable', 'KnowledgeCheckNotFound', () =>
              m['content.conflict'](),
            ),
            Match.orElse(() => m['knowledgeCheckContent.withdrawFailed']()),
          ),
        }),
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-5"
      onSubmit={submitForm}
      noValidate
    >
      <form.Field name="reason">
        {field => (
          <Field data-invalid={!field.state.meta.isValid}>
            <FieldLabel htmlFor={field.name}>{m['content.withdrawReason']()}</FieldLabel>
            <Textarea
              id={field.name}
              value={field.state.value}
              maxLength={maximumWithdrawalReasonLength}
              onBlur={field.handleBlur}
              onChange={event => field.handleChange(event.target.value)}
              aria-invalid={!field.state.meta.isValid}
              disabled={mutation.isPending}
            />
            {!field.state.meta.isValid && <FieldError errors={field.state.meta.errors} />}
          </Field>
        )}
      </form.Field>
      <DialogFooter>
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
            />
          }
        >
          {m['common.cancel']()}
        </DialogClose>
        <Button
          type="submit"
          variant="destructive"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.withdraw']()}
        </Button>
      </DialogFooter>
    </form>
  )
}
