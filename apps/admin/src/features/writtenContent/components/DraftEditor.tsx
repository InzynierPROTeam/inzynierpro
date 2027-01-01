import type { SaveWrittenDraftError } from '@inzpro/api-client/modules/written-content'
import { WrittenClassification } from '@inzpro/api-contracts/modules/learning-content/requests'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  maximumQuestionBodyLength,
  QuestionDraftVersion,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldGroup, FieldSet } from '@inzpro/ui/components/field'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { use, useId } from 'react'
import {
  ClassificationFields,
  ClassificationPaths,
} from '~admin/features/content/components/ClassificationFields'
import { OutdatedVerificationNotice } from '~admin/features/content/components/OutdatedVerificationNotice'
import { ReferenceFields } from '~admin/features/content/components/ReferenceFields'
import { VerificationStatus } from '~admin/features/content/components/VerificationStatus'
import { draftReferences, requiredText } from '~admin/features/content/validation'
import { toDraft, toDraftContent } from '~admin/features/writtenContent/utils/draft'
import { writtenAnswers } from '~admin/features/writtenContent/validation'
import { m } from '~admin/paraglide/messages.js'

import { useSaveDraftMutation } from '../hooks/useSaveDraftMutation'
import { questionRouteApi } from '../utils/routes'
import { AnswerField } from './AnswerField'
import { AnswersFieldSet } from './AnswersFieldSet'
import { DiscardDraft } from './DiscardDraft'
import { DraftDecisions, DraftDecisionsSkeleton } from './DraftDecisions'
import { ExplanationField } from './ExplanationField'
import { HeldDraft } from './HeldDraft'
import { OutdatedDraftAlert } from './OutdatedDraftAlert'
import { QuestionBodyField } from './QuestionBodyField'

const draftSchema = () =>
  Schema.Struct({
    version: QuestionDraftVersion,
    body: requiredText(maximumQuestionBodyLength, m['content.bodyRequired']()),
    answers: writtenAnswers(),
    correctAnswerIndex: Schema.Int,
    explanation: RichContent,
    classification: WrittenClassification,
    references: draftReferences(),
  })

type DraftEditorProps = {
  revision: WrittenRevision
  documentId: ReferenceDocumentId
  publishedRevisionId: QuestionRevisionId | null
  discardWarning: string
}

export const DraftEditor: React.FC<DraftEditorProps> = ({
  revision,
  documentId,
  publishedRevisionId,
  discardWarning,
}) => {
  const { questionId } = questionRouteApi.useParams()
  const paths = use(ClassificationPaths).filter(path => path.assigned)
  const formId = useId()

  const mutation = useSaveDraftMutation()

  const form = useForm({
    defaultValues: toDraft(revision),
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(draftSchema())) },
    onSubmit: ({ value }) => {
      const classification = {
        ...value.classification,
        importance: value.classification.importance.filter(entry =>
          paths.some(path => path.id === entry.pathId),
        ),
      }

      const request = {
        params: { questionId, revisionId: revision.revisionId },
        payload: { version: value.version, ...toDraftContent({ ...value, classification }) },
      }

      const saved = mutation.mutateAsync(request, {
        onSuccess: ({ version }) => form.reset({ ...value, classification, version }),
      })

      void toast.promise(saved, {
        loading: { title: m['content.saving']() },
        success: { title: m['content.saved']() },
        error: (error: SaveWrittenDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('WrittenDraftConflict', 'WrittenQuestionNotFound', () =>
              m['content.conflict'](),
            ),
            Match.tag('QuestionPathUnavailable', () => m['content.pathUnavailable']()),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.tag('QuestionReferenceDocumentUnknown', () => m['content.referenceUnknown']()),
            Match.orElse(() => m['content.saveFailed']()),
          ),
        }),
      })
    },
  })

  const loadLatest = () => form.reset(toDraft(revision))

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <form.Subscribe selector={state => revision.version > state.values.version}>
        {isOutdated => isOutdated && <OutdatedDraftAlert onLoadLatest={loadLatest} />}
      </form.Subscribe>
      <VerificationStatus
        review={revision.review ?? null}
        verification={revision.verification}
      />
      <OutdatedVerificationNotice revision={revision} />
      <HeldDraft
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
              <ClassificationFields
                value={field.state.value}
                paths={paths}
                disabled={mutation.isPending}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field name="body">
            {field => (
              <QuestionBodyField
                value={field.state.value}
                errors={field.state.meta.errors}
                invalid={!field.state.meta.isValid}
                disabled={mutation.isPending}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field
            name="answers"
            mode="array"
          >
            {answers => (
              <form.Field name="correctAnswerIndex">
                {correct => (
                  <AnswersFieldSet
                    correctAnswerIndex={correct.state.value}
                    errors={answers.state.meta.errors}
                    invalid={!answers.state.meta.isValid}
                    disabled={mutation.isPending}
                    onCorrectAnswerChange={correct.handleChange}
                  >
                    {answers.state.value.map((_, index) => (
                      <form.Field
                        key={index}
                        name={`answers[${index}]`}
                      >
                        {field => (
                          <AnswerField
                            index={index}
                            value={field.state.value}
                            errors={field.state.meta.errors}
                            invalid={!field.state.meta.isValid}
                            disabled={mutation.isPending}
                            onChange={field.handleChange}
                          />
                        )}
                      </form.Field>
                    ))}
                  </AnswersFieldSet>
                )}
              </form.Field>
            )}
          </form.Field>
          <form.Field name="explanation">
            {field => (
              <ExplanationField
                value={field.state.value}
                assets={revision.explanation.assets}
                disabled={mutation.isPending}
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
                defaultDocumentId={documentId}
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
        <Button
          type="submit"
          form={formId}
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.save']()}
        </Button>
        <form.Subscribe
          selector={state => state.isDefaultValue && revision.version <= state.values.version}
        >
          {isSaved => (
            <DraftDecisions
              revision={revision}
              publishedRevisionId={publishedRevisionId}
              disabled={!isSaved || mutation.isPending}
            />
          )}
        </form.Subscribe>
        <form.Subscribe selector={state => state.values.version}>
          {version => (
            <DiscardDraft
              draft={{ questionId, revisionId: revision.revisionId, version }}
              warning={discardWarning}
              disabled={mutation.isPending}
            />
          )}
        </form.Subscribe>
      </div>
    </div>
  )
}

export const DraftEditorSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <Skeleton className="h-5 w-32" />
    <FieldGroup>
      <Field>
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-16 w-full rounded-2xl" />
      </Field>
      <FieldSet>
        <Skeleton className="h-5 w-24" />
        <div className="flex flex-col gap-3">
          {['first', 'second', 'third'].map(row => (
            <div
              key={row}
              className="flex items-start gap-3"
            >
              <Skeleton className="mt-2.5 size-4 shrink-0 rounded-full" />
              <Skeleton className="h-10 min-w-0 flex-1 rounded-2xl" />
            </div>
          ))}
        </div>
        <Skeleton className="h-5 w-64 max-w-full" />
      </FieldSet>
      <Field>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-9 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-16 w-full rounded-2xl" />
      </Field>
      <FieldSet>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-40 rounded-4xl" />
      </FieldSet>
    </FieldGroup>
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 w-44 rounded-4xl" />
      <DraftDecisionsSkeleton />
      <Skeleton className="h-9 w-40 rounded-4xl" />
    </div>
  </div>
)
