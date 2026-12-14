import {
  type KnowledgeCheckFormat,
  knowledgeCheckFormatValues,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Field, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@inzpro/ui/components/radio-group'
import { m } from '~admin/paraglide/messages.js'

import { knowledgeCheckFormatNames } from '../utils/labels'

type KnowledgeCheckFormatFieldProps = {
  value: KnowledgeCheckFormat
  disabled: boolean
  onChange: (value: KnowledgeCheckFormat) => void
}

export const KnowledgeCheckFormatField: React.FC<KnowledgeCheckFormatFieldProps> = ({
  value,
  disabled,
  onChange,
}) => (
  <FieldSet>
    <FieldLegend variant="label">{m['knowledgeCheckContent.format']()}</FieldLegend>
    <RadioGroup<KnowledgeCheckFormat>
      value={value}
      disabled={disabled}
      onValueChange={onChange}
    >
      {knowledgeCheckFormatValues.map(format => (
        <Field
          key={format}
          orientation="horizontal"
        >
          <Label>
            <RadioGroupItem value={format} />
            {knowledgeCheckFormatNames[format]()}
          </Label>
        </Field>
      ))}
    </RadioGroup>
  </FieldSet>
)
