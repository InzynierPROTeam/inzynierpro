import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { useId } from 'react'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import { DocumentChoices } from './DocumentChoices'
import { DocumentLabel } from './DocumentLabel'

type DocumentFieldProps = {
  documentId: string
  onChange: (documentId: string) => void
}

export const DocumentField = ({ documentId, onChange }: DocumentFieldProps) => {
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>{m['syllabi.document']()}</FieldLabel>
      <ChoiceCombobox
        value={documentId}
        onValueChange={onChange}
      >
        <ChoiceComboboxTrigger
          id={id}
          className="w-full min-w-0"
        >
          {documentId ? (
            <DocumentLabel documentId={documentId} />
          ) : (
            <span className="truncate">{m['syllabi.chooseDocument']()}</span>
          )}
        </ChoiceComboboxTrigger>
        <ChoiceComboboxContent searchLabel={m['syllabi.searchDocument']()}>
          <DocumentChoices />
        </ChoiceComboboxContent>
      </ChoiceCombobox>
    </Field>
  )
}
