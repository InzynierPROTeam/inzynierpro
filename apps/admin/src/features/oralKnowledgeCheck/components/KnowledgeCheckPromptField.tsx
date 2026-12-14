import { maximumQuestionBodyLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { useId } from 'react'
import { m } from '~admin/paraglide/messages.js'

type KnowledgeCheckPromptFieldProps = {
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onBlur: VoidFunction
  onChange: (prompt: string) => void
}

export const KnowledgeCheckPromptField: React.FC<KnowledgeCheckPromptFieldProps> = ({
  value,
  errors,
  invalid,
  disabled,
  onBlur,
  onChange,
}) => {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{m['knowledgeCheckContent.prompt']()}</FieldLabel>
      <Textarea
        id={id}
        name="prompt"
        value={value}
        maxLength={maximumQuestionBodyLength}
        onBlur={onBlur}
        onChange={event => onChange(event.target.value)}
        aria-invalid={invalid}
        disabled={disabled}
      />
      {invalid && <FieldError errors={errors} />}
    </Field>
  )
}
