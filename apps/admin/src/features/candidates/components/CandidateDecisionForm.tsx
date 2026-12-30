import { CandidateText } from '@inzpro/api-contracts/modules/candidates/requests/format'
import {
  outOfScope,
  claimedCandidate,
  convertedCandidate,
  duplicateCandidate,
} from '@inzpro/domain/modules/candidates/candidate'
import {
  newCandidate,
  rejectedCandidate,
  reviewCandidate,
  type CandidateStatus,
  rejectionReasons,
  RejectionReason,
} from '@inzpro/domain/modules/candidates/candidate'
import { Button } from '@inzpro/ui/components/button'
import { Input } from '@inzpro/ui/components/input'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { Schema, Match } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useDecideCandidateMutation } from '../hooks/useDecideCandidateMutation'
import { detailRoute, saving } from '../utils'

type CandidateDecisionFormProps = { status: CandidateStatus }

export const CandidateDecisionForm = ({ status }: CandidateDecisionFormProps) => {
  const params = detailRoute.useParams()
  const mutation = useDecideCandidateMutation()

  const changeSelection = (event: React.ChangeEvent<HTMLSelectElement>) =>
    form.setFieldValue('reason', Schema.decodeUnknownSync(RejectionReason)(event.target.value))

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

  return Match.value(status).pipe(
    Match.when(rejectedCandidate, () => (
      <Button onClick={() => decide({ status: newCandidate })}>{m['candidates.restore']()}</Button>
    )),
    Match.whenOr(claimedCandidate, convertedCandidate, duplicateCandidate, () => null),
    Match.whenOr(newCandidate, reviewCandidate, () => (
      <div className="flex flex-col gap-4">
        <form.Field name="reason">
          {field => (
            <label className="flex flex-col gap-2">
              {m['candidates.reason']()}
              <select
                className="bg-background rounded-md border p-2"
                value={field.state.value}
                onChange={changeSelection}
              >
                {rejectionReasons.map(reason => (
                  <option
                    key={reason}
                    value={reason}
                  >
                    {m[`candidates.${reason}`]()}
                  </option>
                ))}
              </select>
            </label>
          )}
        </form.Field>
        <div>
          <Button
            variant="destructive"
            onClick={() => decide({ status: rejectedCandidate, reason: form.state.values.reason })}
          >
            {m['candidates.reject']()}
          </Button>
        </div>
        {status === newCandidate ? (
          <form.Field name="note">
            {field => (
              <div className="flex flex-col items-start gap-2">
                <Input
                  aria-label={m['candidates.note']()}
                  placeholder={m['candidates.note']()}
                  value={field.state.value}
                  onChange={event => field.handleChange(event.target.value)}
                />
                {field.state.meta.errors.length > 0 && m['candidates.invalid']()}
                <Button
                  variant="outline"
                  disabled={!field.state.value.trim()}
                  onClick={() => void form.handleSubmit()}
                >
                  {m['candidates.review']()}
                </Button>
              </div>
            )}
          </form.Field>
        ) : (
          <Button onClick={() => decide({ status: newCandidate })}>
            {m['candidates.restore']()}
          </Button>
        )}
      </div>
    )),
    Match.exhaustive,
  )
}
