import { FieldError, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { m } from '~admin/paraglide/messages.js'

type AnswersFieldSetProps = {
  correctAnswerIndex: number
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onCorrectAnswerChange: (index: number) => void
  children: React.ReactNode
}

export const AnswersFieldSet: React.FC<AnswersFieldSetProps> = ({
  correctAnswerIndex,
  errors,
  invalid,
  disabled,
  onCorrectAnswerChange,
  children,
}) => (
  <FieldSet data-invalid={invalid}>
    <FieldLegend variant="label">{m['writtenContent.answers']()}</FieldLegend>
    <RadioGroup
      aria-label={m['writtenContent.correctAnswer']()}
      value={String(correctAnswerIndex)}
      onValueChange={value => onCorrectAnswerChange(Number(value))}
      disabled={disabled}
    >
      {children}
    </RadioGroup>
    <p className="text-muted-foreground text-sm">{m['writtenContent.correctHint']()}</p>
    {invalid && <FieldError errors={errors} />}
  </FieldSet>
)
