import { CandidateText } from '@inzpro/api-contracts/modules/candidates/requests/format'
import {
  outOfScope,
  claimedCandidate,
  convertedCandidate,
  duplicateCandidate,
  newCandidate,
  rejectedCandidate,
  reviewCandidate,
  type CandidateStatus,
  rejectionReasons,
  RejectionReason,
} from '@inzpro/domain/modules/candidates/candidate'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldGroup, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { Schema, Match } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import { useDecideCandidateMutation } from '../hooks/useDecideCandidateMutation'
import { detailRoute, saving } from '../utils'

type CandidateDecisionFormProps = { status: CandidateStatus }

export const CandidateDecisionForm = ({ status }: CandidateDecisionFormProps) => {
  const params = detailRoute.useParams()
  const mutation = useDecideCandidateMutation()

  const form = useForm({
    validationLogic: revalidateLogic(),
    defaultValues: { reason: RejectionReason.make(outOfScope), note: '' },
    validators: {
      onSubmit: Schema.toStandardSchemaV1(
        Schema.Struct({ reason: RejectionReason, note: CandidateText }),
      ),
    },
    onSubmit: ({ value }) => decide({ status: reviewCandidate, note: value.note }),
  })

  const decide = (payload: Parameters<typeof mutation.mutateAsync>[0]['payload']) => {
    void toast.promise(
      mutation.mutateAsync({ params, payload }).then(changed => {
        if (!changed) {
          throw new Error()
        }
      }),
      saving(),
    )
  }

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  const restore = (
    <Button
      variant="outline"
      type="button"
      disabled={mutation.isPending}
      onClick={() => decide({ status: newCandidate })}
    >
      {m['candidates.restore']()}
    </Button>
  )

  return Match.value(status).pipe(
    Match.whenOr(convertedCandidate, duplicateCandidate, () => null),
    Match.when(rejectedCandidate, () => restore),
    Match.whenOr(claimedCandidate, newCandidate, reviewCandidate, () => (
      <form
        className="flex max-w-xl flex-col gap-5"
        noValidate
        onSubmit={submit}
      >
        <SectionHeader size="sm">
          <SectionHeaderContent>
            <SectionHeaderTitle>{m['candidates.decision']()}</SectionHeaderTitle>
          </SectionHeaderContent>
        </SectionHeader>
        <FieldGroup>
          {status !== reviewCandidate ? (
            <form.Field name="note">
              {field => {
                const invalid = field.state.meta.isTouched && !field.state.meta.isValid

                return (
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor={field.name}>{m['candidates.note']()}</FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      aria-invalid={invalid}
                      onBlur={field.handleBlur}
                      value={field.state.value}
                      onChange={event => field.handleChange(event.currentTarget.value)}
                    />
                    {invalid && <FieldError>{m['candidates.invalid']()}</FieldError>}
                    <Button
                      type="submit"
                      className="self-start"
                      disabled={mutation.isPending || !field.state.value.trim()}
                    >
                      {m['candidates.review']()}
                    </Button>
                  </Field>
                )
              }}
            </form.Field>
          ) : (
            restore
          )}
          <form.Field name="reason">
            {field => (
              <div className="flex items-end gap-3 border-t pt-5 max-sm:flex-col max-sm:items-stretch">
                <SelectField
                  label={m['candidates.reason']()}
                  value={field.state.value}
                  items={rejectionReasons.map(value => ({
                    value,
                    label: m[`candidates.${value}`](),
                  }))}
                  onChange={field.handleChange}
                />
                <Button
                  variant="destructive"
                  type="button"
                  disabled={mutation.isPending}
                  onClick={() => decide({ status: rejectedCandidate, reason: field.state.value })}
                >
                  {m['candidates.reject']()}
                </Button>
              </div>
            )}
          </form.Field>
        </FieldGroup>
      </form>
    )),
    Match.exhaustive,
  )
}
