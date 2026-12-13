import {
  maximumQuestionAnswerLength,
  maximumQuestionBodyLength,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import type { RichTextEditorAsset } from '@inzpro/ui/components/rich-text-editor/context'
import {
  RichTextEditor,
  RichTextEditorContent,
  RichTextEditorPreview,
} from '@inzpro/ui/components/rich-text-editor/editor'
import { RichTextEditorImageButton } from '@inzpro/ui/components/rich-text-editor/image'
import {
  RichTextEditorBlocks,
  RichTextEditorHistory,
  RichTextEditorMarks,
  RichTextEditorTableControls,
  RichTextEditorToolbar,
} from '@inzpro/ui/components/rich-text-editor/toolbar'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Textarea } from '@inzpro/ui/components/textarea'
import { m } from '~admin/paraglide/messages.js'

import type { DraftForm } from '../hooks/useDraftForm'
import { uploadContentImage } from '../lib/upload-image'
import { editorLabels } from '../utils/editor-labels'
import { ReferenceFields } from './ReferenceFields'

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
          <FieldLegend variant="label">{m['content.answers']()}</FieldLegend>
          <form.Field name="correctAnswerIndex">
            {correct => (
              <RadioGroup
                aria-label={m['content.correctAnswer']()}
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
                                {m['content.markCorrect']({ number })}
                              </span>
                            </Label>
                            <Textarea
                              aria-label={m['content.answer']({ number })}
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
          <p className="text-muted-foreground text-sm">{m['content.correctHint']()}</p>
          {!answers.state.meta.isValid && <FieldError errors={answers.state.meta.errors} />}
        </FieldSet>
      )}
    </form.Field>
    <form.Field name="explanation">
      {field => (
        <Field>
          <span className="text-sm font-medium">{m['content.explanation']()}</span>
          <RichTextEditor
            className="gap-2"
            value={field.state.value}
            onValueChange={field.handleChange}
            labels={editorLabels()}
            assets={assets}
            disabled={disabled}
          >
            <RichTextEditorToolbar>
              <RichTextEditorHistory />
              <RichTextEditorMarks />
              <RichTextEditorBlocks />
              <RichTextEditorTableControls />
              <RichTextEditorImageButton onUpload={uploadContentImage} />
            </RichTextEditorToolbar>
            <RichTextEditorContent />
            <span className="text-muted-foreground text-xs font-medium">
              {m['content.preview']()}
            </span>
            <div className="min-w-0 rounded-2xl border p-4 [overflow-wrap:anywhere]">
              <RichTextEditorPreview />
            </div>
          </RichTextEditor>
        </Field>
      )}
    </form.Field>
    <ReferenceFields
      form={form}
      disabled={disabled}
    />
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
