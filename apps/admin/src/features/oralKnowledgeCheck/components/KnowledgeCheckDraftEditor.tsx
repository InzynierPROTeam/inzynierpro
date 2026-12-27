import type { SaveKnowledgeCheckDraftError } from '@inzpro/api-client/modules/knowledge-check-content'
import type { KnowledgeCheckDraftRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import {
  KnowledgeCheckFormat,
  type OralKnowledgeCheckId,
  allowsSeveralOptions,
  hasValidCorrectOptionCount,
  knowledgeCheckOptionCounts,
  multipleChoiceFormat,
  singleChoiceFormat,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  hasDistinctAnswers,
  QuestionDraftVersion,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { FieldGroup } from '@inzpro/ui/components/field'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useId } from 'react'
import { OutdatedOralDraftAlert } from '~admin/features/content/components/OutdatedOralDraftAlert'
import { RichContentField } from '~admin/features/content/components/RichContentField'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { useSaveKnowledgeCheckDraftMutation } from '../hooks/useSaveKnowledgeCheckDraftMutation'
import { toKnowledgeCheckContent, toKnowledgeCheckValues } from '../utils/knowledge-check'
import { oralQuestionRoute } from '../utils/routes'
import { DiscardKnowledgeCheckDraft } from './DiscardKnowledgeCheckDraft'
import { KnowledgeCheckFormatField } from './KnowledgeCheckFormatField'
import { KnowledgeCheckOptionField } from './KnowledgeCheckOptionField'
import { KnowledgeCheckOptionsFieldset } from './KnowledgeCheckOptionsFieldset'
import { KnowledgeCheckPromptField } from './KnowledgeCheckPromptField'
import { PublishKnowledgeCheckDraft } from './PublishKnowledgeCheckDraft'
import { TrueFalseAnswerField } from './TrueFalseAnswerField'

const knowledgeCheckDraftForm = () =>
  Schema.Struct({
    version: QuestionDraftVersion,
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

type KnowledgeCheckDraftEditorProps = {
  checkId: OralKnowledgeCheckId
  draft: KnowledgeCheckDraftRevision
  published: boolean
}

export const KnowledgeCheckDraftEditor: React.FC<KnowledgeCheckDraftEditorProps> = ({
  checkId,
  draft,
  published,
}) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()
  const formId = useId()
  const mutation = useSaveKnowledgeCheckDraftMutation()

  const form = useForm({
    defaultValues: toKnowledgeCheckValues(draft),
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.toType(knowledgeCheckDraftForm())),
    },
    onSubmit: ({ value }) => {
      const request = {
        params: { questionId, checkId, revisionId: draft.revisionId },
        payload: { version: value.version, ...toKnowledgeCheckContent(value) },
      }

      const saved = mutation.mutateAsync(request, {
        onSuccess: ({ version }) => {
          const prompt = value.prompt.trim()
          const options = value.options.map(option => ({ ...option, text: option.text.trim() }))

          form.reset({ ...value, prompt, options, version }, { keepDefaultValues: true })
        },
      })

      void toast.promise(saved, {
        loading: { title: m['content.saving']() },
        success: { title: m['content.saved']() },
        error: (error: SaveKnowledgeCheckDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('KnowledgeCheckDraftConflict', 'KnowledgeCheckNotFound', () =>
              m['content.conflict'](),
            ),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.orElse(() => m['content.saveFailed']()),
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

  const loadLatest = () => form.reset(toKnowledgeCheckValues(draft))

  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <form.Subscribe
        selector={state => !mutation.isPending && draft.version > state.values.version}
      >
        {isOutdated => isOutdated && <OutdatedOralDraftAlert onLoadLatest={loadLatest} />}
      </form.Subscribe>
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
                assets={draft.explanation.assets}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
        </FieldGroup>
      </form>
      <form.Subscribe selector={state => state.values.version}>
        {version => {
          const locked = mutation.isPending || draft.version > version

          return (
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                form={formId}
                variant="outline"
                disabled={locked}
              >
                {mutation.isPending && <LoaderCircle className="animate-spin" />}
                {m['content.save']()}
              </Button>
              {hasPermission(session, contentPublishPermission) && (
                <form.Subscribe selector={state => state.isDefaultValue}>
                  {isSaved => (
                    <PublishKnowledgeCheckDraft
                      checkId={checkId}
                      draft={draft}
                      disabled={locked || !isSaved}
                    />
                  )}
                </form.Subscribe>
              )}
              <DiscardKnowledgeCheckDraft
                checkId={checkId}
                revisionId={draft.revisionId}
                version={version}
                published={published}
                disabled={locked}
              />
            </div>
          )
        }}
      </form.Subscribe>
    </div>
  )
}
