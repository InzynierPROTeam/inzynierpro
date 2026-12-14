import { maximumQuestionAnswerLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { Field, FieldError } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { Textarea } from '@inzpro/ui/components/textarea'
import { m } from '~admin/paraglide/messages.js'

type KnowledgeCheckOptionFieldProps = {
  number: number
  control: React.ReactElement
  text: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onTextChange: (text: string) => void
}

export const KnowledgeCheckOptionField: React.FC<KnowledgeCheckOptionFieldProps> = ({
  number,
  control,
  text,
  errors,
  invalid,
  disabled,
  onTextChange,
}) => (
  <Field data-invalid={invalid}>
    <div className="flex items-start gap-3">
      <Label className="mt-2.5 shrink-0">
        {control}
        <span className="sr-only">{m['knowledgeCheckContent.optionIsCorrect']({ number })}</span>
      </Label>
      <Textarea
        aria-label={m['knowledgeCheckContent.option']({ number })}
        aria-invalid={invalid}
        className="min-h-10 min-w-0 flex-1"
        value={text}
        maxLength={maximumQuestionAnswerLength}
        disabled={disabled}
        onChange={event => onTextChange(event.target.value)}
      />
    </div>
    {invalid && <FieldError errors={errors} />}
  </Field>
)
