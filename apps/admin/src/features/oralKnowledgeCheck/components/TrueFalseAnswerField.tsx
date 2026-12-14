import { trueFalseCheckOptions } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Field } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { m } from '~admin/paraglide/messages.js'

type TrueFalseAnswerFieldProps = {
  value: string
  disabled: boolean
  onChange: (value: string) => void
}

export const TrueFalseAnswerField: React.FC<TrueFalseAnswerFieldProps> = ({
  value,
  disabled,
  onChange,
}) => (
  <RadioGroup
    aria-label={m['knowledgeCheckContent.options']()}
    value={value}
    disabled={disabled}
    onValueChange={onChange}
  >
    {trueFalseCheckOptions(true).map(({ text, isCorrect }) => (
      <Field
        key={text}
        orientation="horizontal"
      >
        <Label>
          <RadioGroupItem value={String(isCorrect)} />
          {text}
        </Label>
      </Field>
    ))}
  </RadioGroup>
)
