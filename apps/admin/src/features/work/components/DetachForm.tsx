import { Uuid } from '@inzpro/domain/common/id'
import { EditorReply, editorReplyMaxLength } from '@inzpro/domain/modules/submissions/submission'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useDetachSourceMutation } from '../hooks/useDetachSourceMutation'
import { showWorkProgress, detailRoute } from '../utils'

type DetachFormProps = { sourceId: Uuid; close: () => void }

export const DetachForm = ({ sourceId, close }: DetachFormProps) => {
  const params = detailRoute.useParams()
  const mutation = useDetachSourceMutation()

  const form = useForm({
    defaultValues: { reply: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({ reply: Schema.String.check(Schema.isPattern(/\S/)) }),
      ),
    },
    onSubmit: ({ value }) =>
      showWorkProgress(
        mutation.mutateAsync(
          { params, payload: { sourceId, reply: EditorReply.make(value.reply) } },
          { onSuccess: close },
        ),
      ),
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={submitForm}
    >
      <form.Field name="reply">
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['work.reply']()}</FieldLabel>
            <Textarea
              id={field.name}
              required
              maxLength={editorReplyMaxLength}
              value={field.state.value}
              onChange={e => field.handleChange(e.currentTarget.value)}
            />
          </Field>
        )}
      </form.Field>
      <Button
        variant="destructive"
        type="submit"
        disabled={mutation.isPending}
      >
        {m['work.detach']()}
      </Button>
    </form>
  )
}
