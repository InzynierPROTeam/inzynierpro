import { maximumQuestionAnswerLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { Field, FieldError } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { Textarea } from '@inzpro/ui/components/textarea'
import { m } from '~admin/paraglide/messages.js'

type AnswerFieldProps = {
  index: number
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onChange: (answer: string) => void
}

export const AnswerField: React.FC<AnswerFieldProps> = ({
  index,
  value,
  errors,
  invalid,
  disabled,
  onChange,
}) => {
  const number = index + 1

  return (
    <Field data-invalid={invalid}>
      <div className="flex items-start gap-3">
        <Label className="mt-2.5 shrink-0">
          <RadioGroupItem value={String(index)} />
          <span className="sr-only">{m['writtenContent.markCorrect']({ number })}</span>
        </Label>
        <Textarea
          aria-label={m['writtenContent.answer']({ number })}
          className="min-h-10 min-w-0 flex-1"
          value={value}
          maxLength={maximumQuestionAnswerLength}
          onChange={event => onChange(event.target.value)}
          aria-invalid={invalid}
          disabled={disabled}
        />
      </div>
      {invalid && <FieldError errors={errors} />}
    </Field>
  )
}
