import { CandidateText } from '@inzpro/api-contracts/modules/candidates/requests/format'
import {
  oralCandidate,
  CandidateKind,
  candidateKinds,
} from '@inzpro/domain/modules/candidates/candidate'
import { Button } from '@inzpro/ui/components/button'
import {
  Field,
  FieldGroup,
  FieldError,
  FieldLabel,
  FieldDescription,
} from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import { useAddCandidateMutation } from '../hooks/useAddCandidateMutation'
import { saving } from '../utils'

export const AddCandidateForm = () => {
  const mutation = useAddCandidateMutation()
  const navigate = useNavigate()

  const form = useForm({
    validationLogic: revalidateLogic(),
    defaultValues: { question: '', kind: CandidateKind.make(oralCandidate) },
    validators: {
      onSubmit: Schema.toStandardSchemaV1(
        Schema.Struct({ question: CandidateText, kind: CandidateKind }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        mutation
          .mutateAsync({ payload: value })
          .then(({ id }) => navigate({ to: '/candidates/$id', params: { id } })),
        saving(),
      )
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex max-w-xl flex-col gap-5"
      noValidate
      onSubmit={submit}
    >
      <FieldGroup>
        <form.Field name="kind">
          {field => (
            <SelectField
              label={m['candidates.kind']()}
              items={candidateKinds.map(value => ({ value, label: m[`candidates.${value}`]() }))}
              value={field.state.value}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Field name="question">
          {field => {
            const invalid = field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={field.name}>{m['candidates.question']()}</FieldLabel>
                <Textarea
                  className="min-h-40"
                  id={field.name}
                  name={field.name}
                  onBlur={field.handleBlur}
                  aria-invalid={invalid}
                  value={field.state.value}
                  onChange={event => field.handleChange(event.currentTarget.value)}
                />
                {invalid ? (
                  <FieldError>{m['candidates.invalid']()}</FieldError>
                ) : (
                  <FieldDescription>{m['candidates.hint']()}</FieldDescription>
                )}
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
      <Button
        className="self-start"
        type="submit"
        disabled={mutation.isPending}
      >
        {m['candidates.add']()}
      </Button>
    </form>
  )
}
