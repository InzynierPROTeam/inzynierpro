import {
  maximumQuestionAnswerLength,
  maximumQuestionBodyLength,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import type { RichTextEditorAsset } from '@inzpro/ui/components/rich-text-editor/context'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Textarea } from '@inzpro/ui/components/textarea'
import { ReferenceFields } from '~admin/features/content/components/ReferenceFields'
import { RichDraftEditor } from '~admin/features/content/components/RichDraftEditor'
import { m } from '~admin/paraglide/messages.js'

import type { DraftForm } from '../hooks/useDraftForm'

type DraftFieldsProps = {
  form: DraftForm
  assets?: ReadonlyArray<RichTextEditorAsset>
  disabled: boolean
}

export const DraftFields: React.FC<DraftFieldsProps> = ({ form, assets, disabled }) => (
  <>
    <form.Field name="body">
      {field => {
        const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

        return (
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={field.name}>{m['content.body']()}</FieldLabel>
            <Textarea
              id={field.name}
              name={field.name}
              value={field.state.value}
              maxLength={maximumQuestionBodyLength}
              onBlur={field.handleBlur}
              onChange={event => field.handleChange(event.target.value)}
              aria-invalid={isInvalid}
              disabled={disabled}
            />
            {isInvalid && <FieldError errors={field.state.meta.errors} />}
          </Field>
        )
      }}
    </form.Field>
    <form.Field
      name="answers"
      mode="array"
    >
      {answers => (
        <FieldSet data-invalid={!answers.state.meta.isValid}>
          <FieldLegend variant="label">{m['writtenContent.answers']()}</FieldLegend>
          <form.Field name="correctAnswerIndex">
            {correct => (
              <RadioGroup
                aria-label={m['writtenContent.correctAnswer']()}
                value={String(correct.state.value)}
                onValueChange={value => correct.handleChange(Number(value))}
                disabled={disabled}
              >
                {answers.state.value.map((_, index) => (
                  <form.Field
                    key={index}
                    name={`answers[${index}]`}
                  >
                    {field => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                      const number = index + 1

                      return (
                        <Field data-invalid={isInvalid}>
                          <div className="flex items-start gap-3">
                            <Label className="mt-2.5 shrink-0">
                              <RadioGroupItem value={String(index)} />
                              <span className="sr-only">
                                {m['writtenContent.markCorrect']({ number })}
                              </span>
                            </Label>
                            <Textarea
                              aria-label={m['writtenContent.answer']({ number })}
                              className="min-h-10 min-w-0 flex-1"
                              value={field.state.value}
                              maxLength={maximumQuestionAnswerLength}
                              onBlur={field.handleBlur}
                              onChange={event => field.handleChange(event.target.value)}
                              aria-invalid={isInvalid}
                              disabled={disabled}
                            />
                          </div>
                          {isInvalid && <FieldError errors={field.state.meta.errors} />}
                        </Field>
                      )
                    }}
                  </form.Field>
                ))}
              </RadioGroup>
            )}
          </form.Field>
          <p className="text-muted-foreground text-sm">{m['writtenContent.correctHint']()}</p>
          {!answers.state.meta.isValid && <FieldError errors={answers.state.meta.errors} />}
        </FieldSet>
      )}
    </form.Field>
    <form.Field name="explanation">
      {field => (
        <Field>
          <span className="text-sm font-medium">{m['content.explanation']()}</span>
          <RichDraftEditor
            label={m['content.explanation']()}
            value={field.state.value}
            onChange={field.handleChange}
            assets={assets}
            disabled={disabled}
          />
        </Field>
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
          disabled={disabled}
          errors={field.state.meta.errors}
          invalid={!field.state.meta.isValid}
          onChange={field.replaceValue}
          onMove={field.moveValue}
          onRemove={field.removeValue}
          onAdd={field.pushValue}
        />
      )}
    </form.Field>
  </>
)

export const DraftFieldsSkeleton = () => (
  <>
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
  </>
)
