import type { SaveOralDraftError } from '@inzpro/api-client/modules/oral-content'
import { OralClassification } from '@inzpro/api-contracts/modules/learning-content/requests'
import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { FieldGroup } from '@inzpro/ui/components/field'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { use, useId } from 'react'
import {
  OralClassificationFields,
  ClassificationPaths,
} from '~admin/features/content/components/ClassificationFields'
import { OutdatedOralDraftAlert } from '~admin/features/content/components/OutdatedOralDraftAlert'
import { OutdatedVerificationNotice } from '~admin/features/content/components/OutdatedVerificationNotice'
import { ReferenceFields } from '~admin/features/content/components/ReferenceFields'
import { RichContentField } from '~admin/features/content/components/RichContentField'
import { VerificationStatus } from '~admin/features/content/components/VerificationStatus'
import { draftReferences } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useSaveOralDraftMutation } from '../../hooks/useSaveOralDraftMutation'
import { toOralDraft, toOralDraftContent } from '../../utils/draft'
import { oralQuestionRoute } from '../../utils/routes'
import { DiscardOralDraft } from './DiscardOralDraft'
import { HeldOralDraft } from './HeldOralDraft'
import { OralDraftDecisions, OralDraftDecisionsSkeleton } from './OralDraftDecisions'

const oralDraftSchema = () =>
  Schema.Struct({
    version: QuestionDraftVersion,
    body: RichContent.check(
      Schema.makeFilter(hasRichContent, { message: m['content.bodyRequired']() }),
    ),
    answer: RichContent.check(
      Schema.makeFilter(hasRichContent, { message: m['content.answerRequired']() }),
    ),
    classification: OralClassification,
    expansion: RichContent,
    references: draftReferences(),
  })

type OralDraftEditorProps = {
  revision: OralRevision
  publishedRevisionId: OralRevisionId | null
}

export const OralDraftEditor: React.FC<OralDraftEditorProps> = ({
  revision,
  publishedRevisionId,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const paths = use(ClassificationPaths).filter(path => path.assigned)
  const formId = useId()
  const mutation = useSaveOralDraftMutation()

  const form = useForm({
    defaultValues: toOralDraft(revision),
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(oralDraftSchema())) },
    onSubmit: ({ value }) => {
      const classification = {
        ...value.classification,
        importance: value.classification.importance.filter(entry =>
          paths.some(path => path.id === entry.pathId),
        ),
      }

      const request = {
        params: { questionId, revisionId: revision.revisionId },
        payload: { version: value.version, ...toOralDraftContent({ ...value, classification }) },
      }

      const saved = mutation.mutateAsync(request, {
        onSuccess: ({ version }) => form.reset({ ...value, classification, version }),
      })

      void toast.promise(saved, {
        loading: { title: m['content.saving']() },
        success: { title: m['content.saved']() },
        error: (error: SaveOralDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('OralDraftConflict', 'OralQuestionNotFound', () => m['content.conflict']()),
            Match.tag('QuestionPathUnavailable', () => m['content.pathUnavailable']()),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.tag('QuestionReferenceDocumentUnknown', () => m['content.referenceUnknown']()),
            Match.orElse(() => m['content.saveFailed']()),
          ),
        }),
      })
    },
  })

  const loadLatest = () => form.reset(toOralDraft(revision))

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <form.Subscribe selector={state => revision.version > state.values.version}>
        {isOutdated => isOutdated && <OutdatedOralDraftAlert onLoadLatest={loadLatest} />}
      </form.Subscribe>
      <VerificationStatus
        review={revision.review ?? null}
        verification={revision.verification}
      />
      <OutdatedVerificationNotice revision={revision} />
      <HeldOralDraft
        revision={revision}
        disabled={mutation.isPending}
      />
      <form
        id={formId}
        onSubmit={submitForm}
        noValidate
      >
        <FieldGroup>
          <form.Field name="classification">
            {field => (
              <OralClassificationFields
                value={field.state.value}
                paths={paths}
                disabled={mutation.isPending}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field name="body">
            {field => (
              <RichContentField
                label={m['content.body']()}
                value={field.state.value}
                errors={field.state.meta.errors}
                invalid={!field.state.meta.isValid}
                disabled={mutation.isPending}
                assets={revision.body.assets}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field name="answer">
            {field => (
              <RichContentField
                label={m['oralContent.answer']()}
                value={field.state.value}
                errors={field.state.meta.errors}
                invalid={!field.state.meta.isValid}
                disabled={mutation.isPending}
                assets={revision.answer.assets}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field name="expansion">
            {field => (
              <RichContentField
                label={m['classification.expansion']()}
                value={field.state.value}
                errors={field.state.meta.errors}
                invalid={!field.state.meta.isValid}
                disabled={mutation.isPending}
                assets={revision.expansion?.assets ?? []}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field
            name="references"
            mode="array"
          >
            {field => (
              <ReferenceFields
                references={field.state.value}
                defaultDocumentId=""
                disabled={mutation.isPending}
                errors={field.state.meta.errors}
                invalid={!field.state.meta.isValid}
                onChange={field.replaceValue}
                onMove={field.moveValue}
                onRemove={field.removeValue}
                onAdd={field.pushValue}
              />
            )}
          </form.Field>
        </FieldGroup>
      </form>
      <div className="flex flex-wrap gap-2">
        <form.Subscribe selector={state => revision.version > state.values.version}>
          {isOutdated => (
            <Button
              type="submit"
              form={formId}
              disabled={mutation.isPending || isOutdated}
            >
              {mutation.isPending && <LoaderCircle className="animate-spin" />}
              {m['content.save']()}
            </Button>
          )}
        </form.Subscribe>
        <form.Subscribe
          selector={state => state.isDefaultValue && revision.version <= state.values.version}
        >
          {isSaved => (
            <OralDraftDecisions
              revision={revision}
              publishedRevisionId={publishedRevisionId}
              disabled={mutation.isPending || !isSaved}
            />
          )}
        </form.Subscribe>
        <form.Subscribe selector={state => state.values.version}>
          {version => (
            <DiscardOralDraft
              revisionId={revision.revisionId}
              version={version}
              publishedRevisionId={publishedRevisionId}
              disabled={mutation.isPending || revision.version > version}
            />
          )}
        </form.Subscribe>
      </div>
    </div>
  )
}

export const OralDraftEditorSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <Skeleton className="h-5 w-32" />
    <FieldGroup>
      <Skeleton className="h-64 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
      <Skeleton className="h-8 w-40 rounded-4xl" />
    </FieldGroup>
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 w-44 rounded-4xl" />
      <OralDraftDecisionsSkeleton />
      <Skeleton className="h-9 w-40 rounded-4xl" />
    </div>
  </div>
)
