import { CandidateText } from '@inzpro/api-contracts/modules/candidates/requests/format'
import { oralCandidate } from '@inzpro/domain/modules/candidates/candidate'
import { CandidateKind, candidateKinds } from '@inzpro/domain/modules/candidates/candidate'
import { Button } from '@inzpro/ui/components/button'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { useAddCandidateMutation } from '../hooks/useAddCandidateMutation'
import { saving } from '../utils'

export const AddCandidateSection = () => {
  const mutation = useAddCandidateMutation()
  const navigate = useNavigate()

  const changeSelection = (event: React.ChangeEvent<HTMLSelectElement>) =>
    form.setFieldValue('kind', Schema.decodeUnknownSync(CandidateKind)(event.target.value))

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
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/candidates' }} />
      <h1 className="text-2xl font-semibold">{m['candidates.add']()}</h1>
      <form
        className="flex flex-col gap-4"
        onSubmit={submit}
      >
        <form.Field name="kind">
          {field => (
            <label className="flex flex-col gap-2">
              {m['candidates.kind']()}
              <select
                className="bg-background rounded-md border p-2"
                value={field.state.value}
                onChange={changeSelection}
              >
                {candidateKinds.map(kind => (
                  <option
                    value={kind}
                    key={kind}
                  >
                    {m[`candidates.${kind}`]()}
                  </option>
                ))}
              </select>
            </label>
          )}
        </form.Field>
        <form.Field name="question">
          {field => (
            <label>
              {m['candidates.question']()}
              <Textarea
                className="min-h-40"
                value={field.state.value}
                onChange={event => field.handleChange(event.target.value)}
              />
              {field.state.meta.errors.length > 0 && m['candidates.invalid']()}
            </label>
          )}
        </form.Field>
        <Button
          disabled={mutation.isPending}
          type="submit"
        >
          {m['candidates.add']()}
        </Button>
      </form>
    </section>
  )
}
