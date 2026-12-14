import {
  allowsSeveralOptions,
  type KnowledgeCheckFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { FieldDescription, FieldError, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { m } from '~admin/paraglide/messages.js'

type KnowledgeCheckOptionsFieldsetProps = {
  format: KnowledgeCheckFormat
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  children: React.ReactNode
}

export const KnowledgeCheckOptionsFieldset: React.FC<KnowledgeCheckOptionsFieldsetProps> = ({
  format,
  errors,
  invalid,
  children,
}) => (
  <FieldSet data-invalid={invalid}>
    <FieldLegend variant="label">{m['knowledgeCheckContent.options']()}</FieldLegend>
    <FieldDescription>
      {allowsSeveralOptions(format)
        ? m['knowledgeCheckContent.severalCorrect']()
        : m['knowledgeCheckContent.oneCorrect']()}
    </FieldDescription>
    {children}
    {invalid && <FieldError errors={errors} />}
  </FieldSet>
)
