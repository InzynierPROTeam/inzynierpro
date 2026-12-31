import type { PublishBatchError } from '@inzpro/api-client/modules/publication-batches'
import type { PublicationBatch } from '@inzpro/api-contracts/modules/publication-batches/responses'
import { Uuid } from '@inzpro/domain/common/id'
import { writtenCandidate } from '@inzpro/domain/modules/candidates/candidate'
import {
  mcpVerification,
  QuestionDraftVersion,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  initialRevision,
  RevisionChangeKind,
  revisionChangeKindValues,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { Badge } from '@inzpro/ui/components/badge'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from '@inzpro/ui/components/collapsible'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { toast } from '@inzpro/ui/components/toast'
import { joinWithDivider } from '@inzpro/utils/string'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { SideBySide } from '~admin/features/content/components/SideBySide'
import { changeKindName } from '~admin/features/content/utils/labels'
import { m } from '~admin/paraglide/messages.js'

import { usePublishBatchMutation } from '../hooks/usePublishBatchMutation'
import { sampleSize } from '../utils'
import { BatchRevision } from './BatchRevision'

const selection = Schema.Struct({
  drafts: Schema.mutable(
    Schema.Array(
      Schema.Struct({
        questionId: Uuid,
        revisionId: Uuid,
        version: QuestionDraftVersion,
        included: Schema.Boolean,
        changeKind: Schema.NullOr(RevisionChangeKind),
      }),
    ),
  ),
})

type PublicationBatchFormProps = { batch: PublicationBatch }

export const PublicationBatchForm = ({ batch }: PublicationBatchFormProps) => {
  const mutation = usePublishBatchMutation()
  const [drafts] = useState(batch.drafts)

  const form = useForm({
    defaultValues: {
      drafts: drafts.map(({ questionId, revisionId, version, suggestion }) => ({
        questionId,
        revisionId,
        version,
        included: true,
        changeKind: suggestion === initialRevision ? null : suggestion,
      })),
    },
    validationLogic: revalidateLogic(),
    validators: { onSubmit: Schema.toStandardSchemaV1(Schema.toType(selection)) },
    onSubmit: ({ value }) => {
      const [first, ...rest] = value.drafts
        .filter(draft => draft.included)
        .map(({ questionId, revisionId, version, changeKind }) => ({
          questionId,
          revisionId,
          version,
          changeKind,
        }))

      if (!first) {
        return
      }

      void toast.promise(
        mutation.mutateAsync({
          payload: { kind: batch.kind, groupId: batch.groupId, drafts: [first, ...rest] },
        }),
        {
          loading: { title: m['content.publishing']() },
          success: { title: m['content.publicationDone']() },
          error: (error: PublishBatchError) => ({
            title: Match.value(error).pipe(
              Match.tag('PublicationBatchConflict', () => m['publicationBatches.conflict']()),
              Match.orElse(() => m['content.publishFailed']()),
            ),
          }),
        },
      )
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-5 rounded-xl border p-4 sm:p-6"
      onSubmit={submitForm}
    >
      <header className="flex flex-col items-start gap-3">
        <Badge variant="secondary">
          {batch.kind === writtenCandidate
            ? m['publicationBatches.written']()
            : m['publicationBatches.oral']()}
        </Badge>
        <h2 className="text-lg font-semibold wrap-anywhere">{batch.name}</h2>
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          {[
            [m['publicationBatches.fresh'](), batch.fresh],
            [m['publicationBatches.fixes'](), batch.fixes],
            [m['publicationBatches.converted'](), batch.converted],
            [m['publicationBatches.rejected'](), batch.rejected],
            [m['publicationBatches.duplicates'](), batch.duplicates],
          ].map(([label, count]) => (
            <div
              key={label}
              className="flex flex-col"
            >
              <dt className="text-muted-foreground text-sm">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{count}</dd>
            </div>
          ))}
        </dl>
        <p className="text-muted-foreground text-sm">
          {joinWithDivider(
            [
              m['publicationBatches.since'](),
              m['publicationBatches.sample']({ count: Math.min(sampleSize, batch.drafts.length) }),
            ],
            ' · ',
          )}
        </p>
      </header>
      {drafts.map((draft, index) => {
        const content = (
          <BatchRevision
            kind={batch.kind}
            questionId={draft.questionId}
            revisionId={draft.revisionId}
          />
        )

        return (
          <Collapsible
            key={draft.revisionId}
            defaultOpen={index < sampleSize}
            className="flex min-w-0 flex-col gap-3 border-t pt-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <form.Field name={`drafts[${index}].included`}>
                {field => (
                  <Label>
                    <Checkbox
                      disabled={mutation.isPending}
                      checked={field.state.value}
                      onCheckedChange={checked => field.handleChange(checked)}
                    />
                    {m['publicationBatches.include']()}
                  </Label>
                )}
              </form.Field>
              <Badge variant="outline">
                {draft.origin === mcpVerification
                  ? m['publicationBatches.mcp']()
                  : m['content.adminReview']()}
              </Badge>
            </div>
            <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 text-left font-medium wrap-anywhere">
              {draft.title}
              <ChevronDown className="size-4 shrink-0 group-aria-expanded:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              {draft.previousId ? (
                <SideBySide
                  first={
                    <div className="flex flex-col gap-2">
                      <strong>{m['content.publishedRevision']()}</strong>
                      <BatchRevision
                        kind={batch.kind}
                        questionId={draft.questionId}
                        revisionId={draft.previousId}
                      />
                    </div>
                  }
                  second={
                    <div className="flex flex-col gap-2">
                      <strong>{m['content.draft']()}</strong>
                      {content}
                    </div>
                  }
                />
              ) : (
                content
              )}
            </CollapsibleContent>
            {draft.suggestion === initialRevision || draft.withdrawn ? (
              <span className="text-muted-foreground text-sm">
                {changeKindName(draft.suggestion)}
              </span>
            ) : (
              <form.Field name={`drafts[${index}].changeKind`}>
                {field => (
                  <RadioGroup<RevisionChangeKind>
                    className="flex flex-wrap gap-4"
                    aria-label={m['content.changeKind']()}
                    disabled={mutation.isPending}
                    value={field.state.value}
                    onValueChange={field.handleChange}
                  >
                    {revisionChangeKindValues.map(kind => (
                      <Label key={kind}>
                        <RadioGroupItem value={kind} />
                        {changeKindName(kind)}
                      </Label>
                    ))}
                  </RadioGroup>
                )}
              </form.Field>
            )}
          </Collapsible>
        )
      })}
      <form.Subscribe
        selector={state => state.values.drafts.filter(draft => draft.included).length}
      >
        {selected => (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
            <span className="text-muted-foreground text-sm">
              {m['publicationBatches.selected']({ selected, total: batch.drafts.length })}
            </span>
            <Button
              type="submit"
              disabled={selected === 0 || mutation.isPending}
            >
              {m['publicationBatches.publish']()}
            </Button>
          </div>
        )}
      </form.Subscribe>
    </form>
  )
}
