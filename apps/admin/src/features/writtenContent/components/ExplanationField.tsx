import type { RichContent } from '@inzpro/rich-content/rich-content'
import { Field } from '@inzpro/ui/components/field'
import type { RichTextEditorAsset } from '@inzpro/ui/components/rich-text-editor/context'
import { RichDraftEditor } from '~admin/features/content/components/RichDraftEditor'
import { m } from '~admin/paraglide/messages.js'

type ExplanationFieldProps = {
  value: RichContent
  assets?: ReadonlyArray<RichTextEditorAsset>
  disabled: boolean
  onChange: (explanation: RichContent) => void
}

export const ExplanationField: React.FC<ExplanationFieldProps> = ({
  value,
  assets,
  disabled,
  onChange,
}) => (
  <Field>
    <span className="text-sm font-medium">{m['content.explanation']()}</span>
    <RichDraftEditor
      label={m['content.explanation']()}
      value={value}
      onChange={onChange}
      assets={assets}
      disabled={disabled}
    />
  </Field>
)
