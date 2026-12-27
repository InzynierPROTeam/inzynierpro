import { Uuid } from '@inzpro/domain/common/id'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useMergeWorkMutation } from '../hooks/useMergeWorkMutation'
import { useMoveSourceMutation } from '../hooks/useMoveSourceMutation'
import { showWorkProgress, detailRoute } from '../utils'

type MergeFormProps = { close: () => void }

export const MergeForm = ({ close }: MergeFormProps) => {
  const params = detailRoute.useParams()
  const mutation = useMergeWorkMutation()

  const merge = (targetId: WorkItemId) =>
    showWorkProgress(mutation.mutateAsync({ params, payload: { targetId } }, { onSuccess: close }))

  return (
    <TargetForm
      pending={mutation.isPending}
      onSubmit={merge}
    />
  )
}

type MoveFormProps = { sourceId: Uuid; close: () => void }

export const MoveForm = ({ sourceId, close }: MoveFormProps) => {
  const params = detailRoute.useParams()
  const mutation = useMoveSourceMutation()

  const move = (targetId: WorkItemId) =>
    showWorkProgress(
      mutation.mutateAsync({ params, payload: { sourceId, targetId } }, { onSuccess: close }),
    )

  return (
    <TargetForm
      pending={mutation.isPending}
      onSubmit={move}
    />
  )
}

type TargetFormProps = { pending: boolean; onSubmit: (targetId: WorkItemId) => void }

const TargetForm = ({ pending, onSubmit }: TargetFormProps) => {
  const form = useForm({
    defaultValues: { target: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({ target: Schema.String.check(Schema.isUUID()) }),
      ),
    },
    onSubmit: ({ value }) => {
      onSubmit(WorkItemId.make(value.target))
    },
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
      <form.Field name="target">
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['work.targetId']()}</FieldLabel>
            <Input
              id={field.name}
              required
              value={field.state.value}
              onChange={e => field.handleChange(e.currentTarget.value.trim())}
            />
            {!field.state.meta.isValid && <span role="alert">{m['work.error']()}</span>}
          </Field>
        )}
      </form.Field>
      <Button
        type="submit"
        disabled={pending}
      >
        {m['work.confirm']()}
      </Button>
    </form>
  )
}
