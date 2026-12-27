import { NoteWorkPayload } from '@inzpro/api-contracts/modules/work-items/requests'
import { workStatusMerged, workTextMaxLength } from '@inzpro/domain/modules/work-items/work-item'
import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Button } from '@inzpro/ui/components/button'
import { Textarea } from '@inzpro/ui/components/textarea'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useNoteWorkMutation } from '../hooks/useNoteWorkMutation'
import { showWorkProgress, detailRoute } from '../utils'

export const NoteForm = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQuery
      options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={item => item.status === workStatusMerged}
      noDataFallback={null}
    >
      {() => <AddNoteForm />}
    </SuspenseQuery>
  )
}

const AddNoteForm = () => {
  const params = detailRoute.useParams()
  const mutation = useNoteWorkMutation()

  const form = useForm({
    defaultValues: { note: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(NoteWorkPayload),
    },
    onSubmit: ({ value, formApi }) =>
      showWorkProgress(
        mutation.mutateAsync({ params, payload: value }, { onSuccess: () => formApi.reset() }),
      ),
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex max-w-xl flex-col items-start gap-2"
      onSubmit={submitForm}
    >
      <form.Field name="note">
        {field => (
          <Textarea
            aria-label={m['work.note']()}
            placeholder={m['work.note']()}
            required
            maxLength={workTextMaxLength}
            value={field.state.value}
            onChange={e => field.handleChange(e.currentTarget.value)}
          />
        )}
      </form.Field>
      <Button
        variant="outline"
        type="submit"
        disabled={mutation.isPending}
      >
        {m['work.addNote']()}
      </Button>
    </form>
  )
}
