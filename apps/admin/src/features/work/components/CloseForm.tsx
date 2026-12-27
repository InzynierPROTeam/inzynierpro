import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { Uuid } from '@inzpro/domain/common/id'
import { EditorReply, editorReplyMaxLength } from '@inzpro/domain/modules/submissions/submission'
import { workStatusDismissed } from '@inzpro/domain/modules/work-items/work-item'
import { Button } from '@inzpro/ui/components/button'
import { DialogFooter } from '@inzpro/ui/components/dialog'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Textarea } from '@inzpro/ui/components/textarea'
import { joinWithDivider } from '@inzpro/utils/string'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useChangeWorkStatusMutation } from '../hooks/useChangeWorkStatusMutation'
import { showWorkProgress, detailRoute, label, shortId } from '../utils'
import { ReplyOverrides } from './ReplyOverrides'

const CloseDraft = Schema.Struct({
  status: Schema.Literals(['done', 'dismissed']),
  reply: Schema.String,
  page: Schema.Int,
  overrides: Schema.Record(Schema.String, Schema.String),
})

type CloseOutcome = (typeof CloseDraft.Type)['status']

type CloseFormProps = {
  outcomes?: ReadonlyArray<CloseOutcome>
  reasonRequiredFor?: CloseOutcome
  attachedCount: WorkItem['submissionCount']
  close: () => void
}

export const CloseForm = ({
  close,
  attachedCount,
  outcomes = CloseDraft.fields.status.literals,
  reasonRequiredFor = workStatusDismissed,
}: CloseFormProps) => {
  const params = detailRoute.useParams()
  const mutation = useChangeWorkStatusMutation()

  const defaults: typeof CloseDraft.Type = {
    status: 'done',
    reply: '',
    page: 1,
    overrides: {},
  }

  const form = useForm({
    defaultValues: defaults,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(CloseDraft) },
    onSubmit: ({ value }) => {
      const reply = value.reply.trim()

      if (value.status === reasonRequiredFor && !reply) {
        return
      }

      showWorkProgress(
        mutation.mutateAsync(
          {
            params,
            payload: {
              status: value.status,
              reply: reply ? EditorReply.make(reply) : null,
              overrides: Object.entries(value.overrides).flatMap(([sourceId, text]) =>
                text.trim()
                  ? [
                      {
                        sourceId: Uuid.make(sourceId),
                        reply: EditorReply.make(text.trim()),
                      },
                    ]
                  : [],
              ),
            },
          },
          { onSuccess: close },
        ),
      )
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
      <form.Field name="status">
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['work.status']()}</FieldLabel>
            <Select
              value={field.state.value}
              onValueChange={status => field.handleChange(status ?? field.state.value)}
            >
              <SelectTrigger
                id={field.name}
                className="max-w-full min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {outcomes.map(outcome => (
                  <SelectItem
                    key={outcome}
                    value={outcome}
                  >
                    {label(outcome)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={state => state.values.status}>
        {status => (
          <form.Field name="reply">
            {field => (
              <Field>
                <FieldLabel htmlFor={field.name}>
                  {attachedCount ? m['work.reply']() : m['work.reason']()}
                </FieldLabel>
                <Textarea
                  id={field.name}
                  required={status === reasonRequiredFor}
                  maxLength={editorReplyMaxLength}
                  value={field.state.value}
                  onChange={e => field.handleChange(e.currentTarget.value)}
                />
                {status === reasonRequiredFor && !field.state.value.trim() && (
                  <span className="text-muted-foreground text-xs">
                    {attachedCount ? m['work.required']() : m['work.reasonRequired']()}
                  </span>
                )}
              </Field>
            )}
          </form.Field>
        )}
      </form.Subscribe>
      <form.Subscribe selector={state => state.values.page}>
        {page => (
          <ReplyOverrides
            page={page}
            attachedCount={attachedCount}
            onPageChange={next => form.setFieldValue('page', next)}
          >
            {sourceId => (
              <form.Field
                key={sourceId}
                name={`overrides.${sourceId}`}
              >
                {field => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      {joinWithDivider([m['work.override'](), shortId(sourceId)], ' · ')}
                    </FieldLabel>
                    <Textarea
                      id={field.name}
                      maxLength={editorReplyMaxLength}
                      value={field.state.value ?? ''}
                      onChange={e => field.handleChange(e.currentTarget.value)}
                    />
                  </Field>
                )}
              </form.Field>
            )}
          </ReplyOverrides>
        )}
      </form.Subscribe>
      <DialogFooter>
        <Button
          type="submit"
          disabled={mutation.isPending}
        >
          {m['work.save']()}
        </Button>
      </DialogFooter>
    </form>
  )
}
