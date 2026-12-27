import { CreateTaskPayload } from '@inzpro/api-contracts/modules/work-items/requests'
import { CatalogueQuestion } from '@inzpro/api-contracts/modules/work-items/responses'
import { type WorkItemId, workTextMaxLength } from '@inzpro/domain/modules/work-items/work-item'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldGroup, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useCreateTaskMutation } from '../hooks/useCreateTaskMutation'
import { PrioritySelect } from './PrioritySelect'
import { RelatedQuestions } from './RelatedQuestions'

const taskSchema = () =>
  Schema.Struct({
    ...CreateTaskPayload.fields,
    title: CreateTaskPayload.fields.title.annotate({ message: m['work.invalidTitle']() }),
    targets: Schema.mutable(Schema.Array(Schema.toType(CatalogueQuestion))),
  })

type CreateTaskFormProps = { onCreated: (id: WorkItemId) => void }

export const CreateTaskForm: React.FC<CreateTaskFormProps> = ({ onCreated }) => {
  const mutation = useCreateTaskMutation(onCreated)

  const defaultValues: ReturnType<typeof taskSchema>['Type'] = {
    title: '',
    description: '',
    priority: 'normal',
    targets: [],
  }

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(taskSchema()) },
    onSubmit: ({ value }) => {
      const payload = {
        ...value,
        title: value.title.trim(),
        targets: value.targets.map(({ type, id }) => ({ type, targetId: id })),
      }

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['work.saving']() },
        success: { title: m['work.saved']() },
        error: { title: m['work.error']() },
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
      className="flex max-w-xl flex-col gap-5"
      onSubmit={submitForm}
      noValidate
    >
      <FieldGroup>
        <form.Field name="title">
          {field => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>{m['work.name']()}</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  onBlur={field.handleBlur}
                  aria-invalid={isInvalid}
                  maxLength={workTextMaxLength}
                  value={field.state.value}
                  onChange={e => field.handleChange(e.currentTarget.value)}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="description">
          {field => (
            <Field>
              <FieldLabel htmlFor={field.name}>{m['work.description']()}</FieldLabel>
              <Textarea
                id={field.name}
                name={field.name}
                onBlur={field.handleBlur}
                maxLength={workTextMaxLength}
                value={field.state.value}
                onChange={e => field.handleChange(e.currentTarget.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="priority">
          {field => (
            <Field>
              <FieldLabel htmlFor={field.name}>{m['work.priority']()}</FieldLabel>
              <PrioritySelect
                id={field.name}
                value={field.state.value}
                onValueChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>

        <form.Field name="targets">
          {field => (
            <Field>
              <FieldLabel htmlFor={field.name}>{m['work.targets']()}</FieldLabel>
              <RelatedQuestions
                id={field.name}
                value={field.state.value}
                onValueChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
      </FieldGroup>
      <Button
        className="self-start"
        type="submit"
        disabled={mutation.isPending}
      >
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        {m['work.create']()}
      </Button>
    </form>
  )
}
