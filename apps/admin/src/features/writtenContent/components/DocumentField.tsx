import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { useId } from 'react'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { DocumentChoices, DocumentLabel } from '~admin/features/content/components/DocumentChoices'
import { m } from '~admin/paraglide/messages.js'

type DocumentFieldProps = {
  value: string
  errors: Array<{ message?: string } | undefined>
  invalid: boolean
  disabled: boolean
  onChange: (documentId: string) => void
}

export const DocumentField: React.FC<DocumentFieldProps> = ({
  value,
  errors,
  invalid,
  disabled,
  onChange,
}) => {
  const id = useId()

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{m['content.document']()}</FieldLabel>
      <ChoiceCombobox
        value={value}
        onValueChange={onChange}
        disabled={disabled}
      >
        <ChoiceComboboxTrigger
          id={id}
          className="w-full"
          aria-invalid={invalid}
        >
          {value ? (
            <DocumentLabel documentId={ReferenceDocumentId.make(value)} />
          ) : (
            <span className="text-muted-foreground truncate">{m['content.chooseDocument']()}</span>
          )}
        </ChoiceComboboxTrigger>
        <ChoiceComboboxContent searchLabel={m['common.searchDocument']()}>
          <DocumentChoices />
        </ChoiceComboboxContent>
      </ChoiceCombobox>
      {invalid && <FieldError errors={errors} />}
    </Field>
  )
}
