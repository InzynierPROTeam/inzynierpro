import type { CreateWrittenQuestionError } from '@inzpro/api-client/modules/written-content'
import { WrittenClassification } from '@inzpro/api-contracts/modules/learning-content/requests'
import { maximumQuestionBodyLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { FieldGroup } from '@inzpro/ui/components/field'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import type { Candidate } from '~admin/features/content/components/CandidateSource'
import { ClassificationFields } from '~admin/features/content/components/ClassificationFields'
import { DocumentField } from '~admin/features/content/components/DocumentField'
import { ReferenceFields } from '~admin/features/content/components/ReferenceFields'
import {
  draftReferences,
  requiredText,
  documentId,
  pathIds,
} from '~admin/features/content/validation'
import { emptyQuestion, toDraftContent } from '~admin/features/writtenContent/utils/draft'
import { writtenAnswers } from '~admin/features/writtenContent/validation'
import { m } from '~admin/paraglide/messages.js'

import { useCreateQuestionMutation } from '../hooks/useCreateQuestionMutation'
import { AnswerField } from './AnswerField'
import { AnswersFieldSet } from './AnswersFieldSet'
import { DocumentPaths } from './DocumentPaths'
import { ExplanationField } from './ExplanationField'
import { QuestionBodyField } from './QuestionBodyField'

const newQuestionSchema = () =>
  Schema.Struct({
    documentId: documentId(),
    pathIds: Schema.UndefinedOr(pathIds()),
    body: requiredText(maximumQuestionBodyLength, m['content.bodyRequired']()),
    answers: writtenAnswers(),
    correctAnswerIndex: Schema.Int,
    explanation: RichContent,
    classification: WrittenClassification,
    references: draftReferences(),
  })

type NewQuestionFormProps = {
  candidate: Candidate | null
  onCreated: (questionId: WrittenQuestionId) => void
}

export const NewQuestionForm: React.FC<NewQuestionFormProps> = ({ onCreated, candidate }) => {
  const mutation = useCreateQuestionMutation(onCreated)

  const form = useForm({
    defaultValues: { ...emptyQuestion(), body: candidate?.text ?? '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(newQuestionSchema())) },
    onSubmit: ({ value }) => {
      const payload = {
        ...(candidate && { recall: candidate.recall }),
        documentId: ReferenceDocumentId.make(value.documentId),
        ...(value.pathIds && { pathIds: value.pathIds }),
        ...toDraftContent(value),
      }

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['content.creating']() },
        success: { title: m['content.created']() },
        error: (error: CreateWrittenQuestionError) => ({
          title: Match.value(error).pipe(
            Match.tag('QuestionPathUnavailable', () => m['content.pathUnavailable']()),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.tag('QuestionReferenceDocumentUnknown', () => m['content.referenceUnknown']()),
            Match.tag('WorkConflict', () => m['work.candidateUnavailable']()),
            Match.orElse(() => m['content.createFailed']()),
          ),
        }),
      })
    },
  })

  const changePaths = (ids: Array<QualificationPathId>) => {
    form.setFieldValue('pathIds', ids)
    form.setFieldValue('classification.importance', entries =>
      entries.filter(entry => ids.includes(entry.pathId)),
    )
  }

  const resetPaths = () => {
    form.setFieldValue('pathIds', undefined)
    form.setFieldValue('classification.importance', [])
  }

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex w-full max-w-3xl min-w-0 flex-col gap-5"
      onSubmit={submitForm}
      noValidate
    >
      <FieldGroup>
        <form.Field
          name="documentId"
          listeners={{ onChange: resetPaths }}
        >
          {field => (
            <DocumentField
              value={field.state.value}
              errors={field.state.meta.errors}
              invalid={!field.state.meta.isValid}
              disabled={mutation.isPending}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Subscribe selector={state => state.values.documentId}>
          {documentId =>
            documentId && (
              <form.Field name="pathIds">
                {field => (
                  <DocumentPaths
                    documentId={ReferenceDocumentId.make(documentId)}
                    value={field.state.value}
                    disabled={mutation.isPending}
                    onChange={changePaths}
                  >
                    {paths => (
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
                    )}
                  </DocumentPaths>
                )}
              </form.Field>
            )
          }
        </form.Subscribe>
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
              defaultDocumentId={form.state.values.documentId}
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
      <Button
        type="submit"
        className="self-start"
        disabled={mutation.isPending}
      >
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        {m['content.createDraft']()}
      </Button>
    </form>
  )
}
