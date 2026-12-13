import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { DocumentChoices, DocumentLabel } from '~admin/features/content/components/DocumentChoices'
import { m } from '~admin/paraglide/messages.js'

import type { DraftForm } from '../hooks/useDraftForm'

type DocumentSelectProps = {
  form: DraftForm
  disabled: boolean
}

export const DocumentSelect: React.FC<DocumentSelectProps> = ({ form, disabled }) => (
  <form.Field name="documentId">
    {field => {
      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

      const changeDocument = (documentId: string) => {
        field.handleChange(documentId)
        form.setFieldValue('pathIds', undefined)
      }

      return (
        <Field data-invalid={isInvalid}>
          <FieldLabel htmlFor={field.name}>{m['content.document']()}</FieldLabel>
          <ChoiceCombobox
            value={field.state.value}
            onValueChange={changeDocument}
            disabled={disabled}
          >
            <ChoiceComboboxTrigger
              id={field.name}
              className="w-full"
              aria-invalid={isInvalid}
            >
              {field.state.value ? (
                <DocumentLabel documentId={ReferenceDocumentId.make(field.state.value)} />
              ) : (
                <span className="text-muted-foreground truncate">
                  {m['content.chooseDocument']()}
                </span>
              )}
            </ChoiceComboboxTrigger>
            <ChoiceComboboxContent searchLabel={m['common.searchDocument']()}>
              <DocumentChoices />
            </ChoiceComboboxContent>
          </ChoiceCombobox>
          {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
      )
    }}
  </form.Field>
)
