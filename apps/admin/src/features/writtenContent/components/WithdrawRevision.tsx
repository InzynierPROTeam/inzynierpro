import type { WithdrawWrittenRevisionError } from '@inzpro/api-client/modules/written-content'
import { maximumWithdrawalReasonLength } from '@inzpro/domain/modules/learning-content/question-draft'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useWithdrawRevisionMutation } from '../hooks/useWithdrawRevisionMutation'
import { questionRouteApi } from '../utils/routes'

const withdrawalSchema = () =>
  Schema.Struct({
    reason: requiredText(maximumWithdrawalReasonLength, m['content.withdrawReasonRequired']()),
  })

type WithdrawRevisionProps = { revisionId: QuestionRevisionId }

export const WithdrawRevision: React.FC<WithdrawRevisionProps> = ({ revisionId }) => {
  const [open, setOpen] = useState(false)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="destructive"
          />
        }
      >
        {m['content.withdraw']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['content.withdrawTitle']()}</DialogTitle>
          <DialogDescription>{m['content.withdrawDescription']()}</DialogDescription>
        </DialogHeader>
        <WithdrawalForm
          revisionId={revisionId}
          onWithdrawn={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

type WithdrawalFormProps = WithdrawRevisionProps & { onWithdrawn: VoidFunction }

const WithdrawalForm: React.FC<WithdrawalFormProps> = ({ revisionId, onWithdrawn }) => {
  const { questionId } = questionRouteApi.useParams()
  const mutation = useWithdrawRevisionMutation(onWithdrawn)

  const form = useForm({
    defaultValues: { reason: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(withdrawalSchema())) },
    onSubmit: ({ value }) => {
      const request = {
        params: { questionId, revisionId },
        payload: { reason: value.reason.trim() },
      }

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['content.withdrawing']() },
        success: { title: m['content.withdrawalDone']() },
        error: (error: WithdrawWrittenRevisionError) => ({
          title: Match.value(error).pipe(
            Match.tag('WrittenRevisionNotWithdrawable', () => m['content.notWithdrawable']()),
            Match.orElse(() => m['content.withdrawFailed']()),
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
        {field => {
          const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

          return (
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={field.name}>{m['content.withdrawReason']()}</FieldLabel>
              <Textarea
                id={field.name}
                name={field.name}
                value={field.state.value}
                maxLength={maximumWithdrawalReasonLength}
                onBlur={field.handleBlur}
                onChange={event => field.handleChange(event.target.value)}
                aria-invalid={isInvalid}
                disabled={mutation.isPending}
              />
              {isInvalid && <FieldError errors={field.state.meta.errors} />}
            </Field>
          )
        }}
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
