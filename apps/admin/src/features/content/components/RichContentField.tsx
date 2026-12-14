import type { RichContent } from '@inzpro/rich-content/rich-content'
import { Field, FieldError } from '@inzpro/ui/components/field'
import type { RichTextEditorAsset } from '@inzpro/ui/components/rich-text-editor/context'
import { RichDraftEditor } from '~admin/features/content/components/RichDraftEditor'

type RichContentFieldProps = {
  label: string
  value: RichContent
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  assets?: ReadonlyArray<RichTextEditorAsset>
  onChange: (value: RichContent) => void
}

export const RichContentField: React.FC<RichContentFieldProps> = ({
  label,
  value,
  errors,
  invalid,
  disabled,
  assets,
  onChange,
}) => (
  <Field data-invalid={invalid}>
    <span className="text-sm font-medium">{label}</span>
    <RichDraftEditor
      label={label}
      value={value}
      onChange={onChange}
      assets={assets}
      disabled={disabled}
    />
    {invalid && <FieldError errors={errors} />}
  </Field>
)
