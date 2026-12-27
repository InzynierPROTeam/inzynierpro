import type { CreateKnowledgeCheckError } from '@inzpro/api-client/modules/knowledge-check-content'
import {
  KnowledgeCheckFormat,
  allowsSeveralOptions,
  hasValidCorrectOptionCount,
  knowledgeCheckOptionCounts,
  multipleChoiceFormat,
  singleChoiceFormat,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { hasDistinctAnswers } from '@inzpro/domain/modules/learning-content/question-draft'
import { getBackOrigin } from '@inzpro/react-utils/back-navigation'
import { hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Field, FieldGroup, FieldSet } from '@inzpro/ui/components/field'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useId } from 'react'
import { RichContentField } from '~admin/features/content/components/RichContentField'
import { m } from '~admin/paraglide/messages.js'

import { useCreateKnowledgeCheckMutation } from '../hooks/useCreateKnowledgeCheckMutation'
import { emptyKnowledgeCheck, toKnowledgeCheckContent } from '../utils/knowledge-check'
import { newKnowledgeCheckRoute } from '../utils/routes'
import { KnowledgeCheckFormatField } from './KnowledgeCheckFormatField'
import { KnowledgeCheckOptionField } from './KnowledgeCheckOptionField'
import { KnowledgeCheckOptionsFieldset } from './KnowledgeCheckOptionsFieldset'
import { KnowledgeCheckPromptField } from './KnowledgeCheckPromptField'
import { TrueFalseAnswerField } from './TrueFalseAnswerField'

const newKnowledgeCheckForm = () =>
  Schema.Struct({
    format: KnowledgeCheckFormat,
    prompt: Schema.String,
    trueFalseAnswer: Schema.String,
    singleChoiceAnswer: Schema.String,
    options: Schema.mutable(
      Schema.Array(Schema.Struct({ text: Schema.String, isCorrect: Schema.Boolean })),
    ),
    explanation: RichContent,
  }).check(
    Schema.makeFilter(values => {
      const content = toKnowledgeCheckContent(values)
      const issues: Array<Schema.FilterIssue> = []

      if (!content.prompt) {
        issues.push({ path: ['prompt'], issue: m['knowledgeCheckContent.promptRequired']() })
      }

      if (!hasRichContent(content.explanation)) {
        issues.push({
          path: ['explanation'],
          issue: m['knowledgeCheckContent.explanationRequired'](),
        })
      }

      if (content.format === trueFalseFormat) {
        if (!values.trueFalseAnswer) {
          issues.push({ path: ['options'], issue: m['knowledgeCheckContent.oneCorrectRequired']() })
        }

        return issues
      }

      content.options.forEach((option, index) => {
        if (!option.text) {
          issues.push({
            path: ['options', index, 'text'],
            issue: m['knowledgeCheckContent.optionRequired'](),
          })
        }
      })

      if (content.options.every(option => option.text) && !hasDistinctAnswers(content.options)) {
        issues.push({ path: ['options'], issue: m['knowledgeCheckContent.optionsDistinct']() })
      }

      if (!hasValidCorrectOptionCount(content.format, content.options)) {
        issues.push({
          path: ['options'],
          issue: allowsSeveralOptions(content.format)
            ? m['knowledgeCheckContent.severalCorrectRequired']()
            : m['knowledgeCheckContent.oneCorrectRequired'](),
        })
      }

      return issues
    }),
  )

export const NewKnowledgeCheckForm = () => {
  const params = newKnowledgeCheckRoute.useParams()
  const navigate = useNavigate()
  const router = useRouter()
  const formId = useId()

  const returnToQuestion = () => {
    if (getBackOrigin(router.history.location)) {
      router.history.back()

      return
    }

    void navigate({ to: '/content/oral-questions/$questionId', params, replace: true })
  }

  const mutation = useCreateKnowledgeCheckMutation(returnToQuestion)

  const form = useForm({
    defaultValues: emptyKnowledgeCheck(),
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.toType(newKnowledgeCheckForm())),
    },
    onSubmit: ({ value }) => {
      const request = { params, payload: toKnowledgeCheckContent(value) }

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['knowledgeCheckContent.creating']() },
        success: { title: m['knowledgeCheckContent.created']() },
        error: (error: CreateKnowledgeCheckError) => ({
          title: Match.value(error).pipe(
            Match.tag('KnowledgeCheckBasisUnavailable', () =>
              m['knowledgeCheckContent.basisUnavailable'](),
            ),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.orElse(() => m['knowledgeCheckContent.createFailed']()),
          ),
        }),
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <form
        id={formId}
        className="min-w-0"
        onSubmit={submitForm}
        noValidate
      >
        <FieldGroup>
          <form.Field name="format">
            {field => (
              <KnowledgeCheckFormatField
                value={field.state.value}
                disabled={mutation.isPending}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field name="prompt">
            {field => (
              <KnowledgeCheckPromptField
                value={field.state.value}
                errors={field.state.meta.errors}
                invalid={!field.state.meta.isValid}
                disabled={mutation.isPending}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Subscribe selector={state => state.values.format}>
            {format => (
              <form.Field name="options">
                {optionsField => (
                  <KnowledgeCheckOptionsFieldset
                    format={format}
                    errors={optionsField.state.meta.errors}
                    invalid={!optionsField.state.meta.isValid}
                  >
                    {Match.value(format).pipe(
                      Match.when(trueFalseFormat, () => (
                        <form.Field name="trueFalseAnswer">
                          {field => (
                            <TrueFalseAnswerField
                              value={field.state.value}
                              disabled={mutation.isPending}
                              onChange={field.handleChange}
                            />
                          )}
                        </form.Field>
                      )),
                      Match.when(singleChoiceFormat, () => (
                        <form.Field name="singleChoiceAnswer">
                          {answerField => (
                            <RadioGroup
                              aria-label={m['knowledgeCheckContent.options']()}
                              value={answerField.state.value}
                              disabled={mutation.isPending}
                              onValueChange={answerField.handleChange}
                            >
                              {optionsField.state.value
                                .slice(0, knowledgeCheckOptionCounts[singleChoiceFormat])
                                .map((_, index) => (
                                  <form.Field
                                    key={index}
                                    name={`options[${index}].text`}
                                  >
                                    {field => (
                                      <KnowledgeCheckOptionField
                                        number={index + 1}
                                        control={<RadioGroupItem value={String(index)} />}
                                        text={field.state.value}
                                        errors={field.state.meta.errors}
                                        invalid={!field.state.meta.isValid}
                                        disabled={mutation.isPending}
                                        onTextChange={field.handleChange}
                                      />
                                    )}
                                  </form.Field>
                                ))}
                            </RadioGroup>
                          )}
                        </form.Field>
                      )),
                      Match.when(multipleChoiceFormat, () => (
                        <div className="flex flex-col gap-3">
                          {optionsField.state.value.map((_, index) => (
                            <form.Field
                              key={index}
                              name={`options[${index}].isCorrect`}
                            >
                              {correctField => (
                                <form.Field name={`options[${index}].text`}>
                                  {field => (
                                    <KnowledgeCheckOptionField
                                      number={index + 1}
                                      control={
                                        <Checkbox
                                          checked={correctField.state.value}
                                          disabled={mutation.isPending}
                                          onCheckedChange={correctField.handleChange}
                                        />
                                      }
                                      text={field.state.value}
                                      errors={field.state.meta.errors}
                                      invalid={!field.state.meta.isValid}
                                      disabled={mutation.isPending}
                                      onTextChange={field.handleChange}
                                    />
                                  )}
                                </form.Field>
                              )}
                            </form.Field>
                          ))}
                        </div>
                      )),
                      Match.exhaustive,
                    )}
                  </KnowledgeCheckOptionsFieldset>
                )}
              </form.Field>
            )}
          </form.Subscribe>
          <form.Field name="explanation">
            {field => (
              <RichContentField
                label={m['knowledgeCheckContent.explanation']()}
                value={field.state.value}
                errors={field.state.meta.errors}
                invalid={!field.state.meta.isValid}
                disabled={mutation.isPending}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
        </FieldGroup>
      </form>
      <Button
        type="submit"
        form={formId}
        className="self-start"
        disabled={mutation.isPending}
      >
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        {m['content.createDraft']()}
      </Button>
    </div>
  )
}

export const NewKnowledgeCheckFormSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <FieldGroup>
      <Field>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </Field>
      <Field>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-16 w-full rounded-2xl" />
      </Field>
      <FieldSet>
        <Skeleton className="h-5 w-24" />
        {['first', 'second', 'third'].map(row => (
          <div
            key={row}
            className="flex items-start gap-3"
          >
            <Skeleton className="mt-2.5 size-4 shrink-0 rounded-full" />
            <Skeleton className="h-10 min-w-0 flex-1 rounded-2xl" />
          </div>
        ))}
      </FieldSet>
      <Field>
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </Field>
    </FieldGroup>
    <Skeleton className="h-9 w-40 rounded-4xl" />
  </div>
)
