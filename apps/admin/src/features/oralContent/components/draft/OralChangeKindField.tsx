import {
  cosmeticChange,
  type RevisionChangeKind,
  revisionChangeKindValues,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { FieldError, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { m } from '~admin/paraglide/messages.js'

const changeKinds = {
  [cosmeticChange]: {
    name: m['content.changeCosmetic'],
    effect: m['content.cosmeticEffect'],
  },
  [substantiveChange]: {
    name: m['content.changeSubstantive'],
    effect: m['oralContent.substantiveEffect'],
  },
} satisfies Record<RevisionChangeKind, { name: () => string; effect: () => string }>

type OralChangeKindFieldProps = {
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  suggestsSubstantive: boolean
  onChange: (value: string) => void
}

export const OralChangeKindField: React.FC<OralChangeKindFieldProps> = ({
  value,
  errors,
  invalid,
  disabled,
  suggestsSubstantive,
  onChange,
}) => (
  <FieldSet data-invalid={invalid}>
    <FieldLegend variant="label">{m['content.changeKind']()}</FieldLegend>
    {suggestsSubstantive && (
      <p className="text-sm font-medium">{m['oralContent.suggestSubstantive']()}</p>
    )}
    <RadioGroup
      aria-label={m['content.changeKind']()}
      value={value}
      onValueChange={next => onChange(String(next))}
      disabled={disabled}
    >
      {revisionChangeKindValues.map(changeKind => (
        <Label
          key={changeKind}
          className="items-start"
        >
          <RadioGroupItem value={changeKind} />
          <span className="flex flex-col gap-1">
            {changeKinds[changeKind].name()}
            <span className="text-muted-foreground font-normal">
              {changeKinds[changeKind].effect()}
            </span>
          </span>
        </Label>
      ))}
    </RadioGroup>
    {invalid && <FieldError errors={errors} />}
  </FieldSet>
)
