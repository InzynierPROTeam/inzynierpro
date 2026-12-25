import {
  VerificationReasoning,
  maximumVerificationReasoningLength,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Button } from '@inzpro/ui/components/button'
import { DialogFooter } from '@inzpro/ui/components/dialog'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidateWork } from '../hooks/useInvalidateWork'

type ReferenceDecisionFormProps = {
  onResolve: (reasoning: typeof VerificationReasoning.Type) => Promise<void>
  close: () => void
}

export const ReferenceDecisionForm = ({ onResolve, close }: ReferenceDecisionFormProps) => {
  const invalidate = useInvalidateWork()

  const form = useForm({
    defaultValues: { reasoning: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onSubmit: Schema.toStandardSchemaV1(
        Schema.Struct({ reasoning: Schema.Trim.pipe(Schema.decodeTo(VerificationReasoning)) }),
      ),
    },
    onSubmit: async ({ value }) => {
      await toast.promise(
        onResolve(VerificationReasoning.make(value.reasoning.trim())).finally(invalidate),
        {
          loading: { title: m['work.saving']() },
          success: { title: m['work.referenceSaved']() },
          error: { title: m['work.error']() },
        },
      )
      close()
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit().catch(constVoid)
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={submit}
    >
      <form.Field name="reasoning">
        {field => (
          <Field data-invalid={field.state.meta.isTouched && !field.state.meta.isValid}>
            <FieldLabel htmlFor={field.name}>{m['work.referenceReasoning']()}</FieldLabel>
            <Textarea
              aria-invalid={field.state.meta.isTouched && !field.state.meta.isValid}
              id={field.name}
              required
              maxLength={maximumVerificationReasoningLength}
              value={field.state.value}
              onChange={event => field.handleChange(event.target.value)}
            />
            {field.state.meta.isTouched && !field.state.meta.isValid && (
              <FieldError errors={[{ message: m['work.referenceReasoningInvalid']() }]} />
            )}
          </Field>
        )}
      </form.Field>
      <DialogFooter>
        <form.Subscribe selector={state => state.isSubmitting}>
          {pending => (
            <Button
              type="submit"
              disabled={pending}
            >
              {m['work.save']()}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  )
}
