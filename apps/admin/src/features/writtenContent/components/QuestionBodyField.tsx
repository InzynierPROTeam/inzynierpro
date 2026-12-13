import { maximumQuestionBodyLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { useId } from 'react'
import { m } from '~admin/paraglide/messages.js'

type QuestionBodyFieldProps = {
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onChange: (body: string) => void
}

export const QuestionBodyField: React.FC<QuestionBodyFieldProps> = ({
  value,
  errors,
  invalid,
  disabled,
  onChange,
}) => {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{m['content.body']()}</FieldLabel>
      <Textarea
        id={id}
        name="body"
        value={value}
        maxLength={maximumQuestionBodyLength}
        onChange={event => onChange(event.target.value)}
        aria-invalid={invalid}
        disabled={disabled}
      />
      {invalid && <FieldError errors={errors} />}
    </Field>
  )
}
