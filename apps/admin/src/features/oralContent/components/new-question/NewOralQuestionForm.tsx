import type { CreateOralQuestionError } from '@inzpro/api-client/modules/oral-content'
import { OralClassification } from '@inzpro/api-contracts/modules/learning-content/requests'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { hasRichContent, paragraphs, RichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { FieldGroup } from '@inzpro/ui/components/field'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import type { Candidate } from '~admin/features/content/components/CandidateSource'
import { OralClassificationFields } from '~admin/features/content/components/ClassificationFields'
import { ReferenceFields } from '~admin/features/content/components/ReferenceFields'
import { RichContentField } from '~admin/features/content/components/RichContentField'
import { draftReferences, pathIds } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { useCreateOralQuestionMutation } from '../../hooks/useCreateOralQuestionMutation'
import { emptyOralQuestion, toOralDraftContent } from '../../utils/draft'
import { CategoryField } from './CategoryField'
import { CategoryPaths } from './CategoryPaths'

const newOralQuestionSchema = () =>
  Schema.Struct({
    categoryId: Schema.String.check(
      Schema.makeFilter(Schema.is(OralQuestionCategoryId), {
        message: m['oralContent.categoryRequired'](),
      }),
    ),
    pathIds: Schema.UndefinedOr(pathIds()),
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

type NewOralQuestionFormProps = { candidate: Candidate | null }

export const NewOralQuestionForm = ({ candidate }: NewOralQuestionFormProps) => {
  const navigate = useNavigate()

  const mutation = useCreateOralQuestionMutation(
    questionId =>
      void navigate({
        to: '/content/oral-questions/$questionId',
        params: { questionId },
        replace: true,
      }),
  )

  const form = useForm({
    defaultValues: {
      ...emptyOralQuestion(),
      ...(candidate && { body: paragraphs(candidate.text) }),
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(newOralQuestionSchema())) },
    onSubmit: ({ value }) => {
      const payload = {
        ...(candidate && { recall: candidate.recall }),
        categoryId: OralQuestionCategoryId.make(value.categoryId),
        ...(value.pathIds && { pathIds: value.pathIds }),
        ...toOralDraftContent(value),
      }

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['content.creating']() },
        success: { title: m['content.created']() },
        error: (error: CreateOralQuestionError) => ({
          title: Match.value(error).pipe(
            Match.tag('OralCategoryNotFound', () => m['oralContent.categoryRequired']()),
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
          name="categoryId"
          listeners={{ onChange: resetPaths }}
        >
          {field => (
            <CategoryField
              value={field.state.value}
              errors={field.state.meta.errors}
              invalid={!field.state.meta.isValid}
              disabled={mutation.isPending}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Subscribe selector={state => state.values.categoryId}>
          {categoryId =>
            Schema.is(OralQuestionCategoryId)(categoryId) && (
              <form.Field name="pathIds">
                {field => (
                  <CategoryPaths
                    categoryId={categoryId}
                    value={field.state.value}
                    disabled={mutation.isPending}
                    onChange={changePaths}
                  >
                    {paths => (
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
                    )}
                  </CategoryPaths>
                )}
              </form.Field>
            )
          }
        </form.Subscribe>
        <form.Field name="body">
          {field => (
            <RichContentField
              label={m['content.body']()}
              value={field.state.value}
              errors={field.state.meta.errors}
              invalid={!field.state.meta.isValid}
              disabled={mutation.isPending}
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
