import { SyllabusConflict } from '@inzpro/api-contracts/modules/syllabi/errors'
import { SyllabusSeriesPayload } from '@inzpro/api-contracts/modules/syllabi/requests'
import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import { legalActsSyllabus, syllabusKinds } from '@inzpro/domain/modules/learning-content/syllabus'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { createSyllabusSeries } from '../actions'
import { useInvalidateSyllabi } from '../hooks/useInvalidateSyllabi'
import { syllabusKindNames } from '../utils'

type NewSeriesFormProps = { chambers: SyllabusOptions['chambers'] }

export const NewSeriesForm = ({ chambers }: NewSeriesFormProps) => {
  const invalidate = useInvalidateSyllabi()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: createSyllabusSeries,
    onSuccess: async () => {
      await invalidate()
      await navigate({ to: '/syllabi/add', replace: true })
    },
  })

  const blank: typeof SyllabusSeriesPayload.Encoded = {
    generalChamberId: chambers[0]?.id ?? '',
    kind: legalActsSyllabus,
    name: '',
  }

  const form = useForm({
    defaultValues: blank,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(SyllabusSeriesPayload) },
    onSubmit: ({ value }) => {
      const payload = Schema.decodeSync(SyllabusSeriesPayload)(value)

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['syllabi.saving']() },
        success: { title: m['syllabi.saved']() },
        error: error => ({
          title: Schema.is(SyllabusConflict)(error)
            ? m['syllabi.seriesExists']()
            : m['syllabi.error'](),
        }),
      })
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
    >
      <form.Field name="generalChamberId">
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['syllabi.chamber']()}</FieldLabel>
            <Select
              value={field.state.value}
              onValueChange={value => field.handleChange(value ?? field.state.value)}
              items={chambers.map(chamber => ({ value: chamber.id, label: chamber.shortName }))}
            >
              <SelectTrigger
                id={field.name}
                className="w-full min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {chambers.map(chamber => (
                  <SelectItem
                    key={chamber.id}
                    value={chamber.id}
                  >
                    {chamber.shortName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </form.Field>
      <form.Field name="kind">
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['syllabi.kind']()}</FieldLabel>
            <Select
              value={field.state.value}
              onValueChange={value => field.handleChange(value ?? field.state.value)}
              items={syllabusKinds.map(kind => ({
                value: kind,
                label: syllabusKindNames[kind](),
              }))}
            >
              <SelectTrigger
                id={field.name}
                className="w-full min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {syllabusKinds.map(kind => (
                  <SelectItem
                    key={kind}
                    value={kind}
                  >
                    {syllabusKindNames[kind]()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </form.Field>
      <form.Field name="name">
        {field => (
          <Label className="flex-col items-start">
            {m['syllabi.name']()}
            <Input
              aria-required="true"
              value={field.state.value}
              onBlur={field.handleBlur}
              aria-invalid={!field.state.meta.isValid}
              onChange={event => field.handleChange(event.target.value)}
            />
            {!field.state.meta.isValid && <FieldError>{m['syllabi.required']()}</FieldError>}
          </Label>
        )}
      </form.Field>
      <Button
        type="submit"
        className="self-start"
        disabled={mutation.isPending}
      >
        {m['syllabi.save']()}
      </Button>
    </form>
  )
}
