import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import type { DraftValues, draftForm } from '~admin/features/writtenContent/validation'

type DraftFormOptions = {
  values: DraftValues
  schema: ReturnType<typeof draftForm>
  onSubmit: (values: DraftValues) => void
}

export const useDraftForm = ({ values, schema, onSubmit }: DraftFormOptions) =>
  useForm({
    defaultValues: values,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(schema)) },
    onSubmit: ({ value }) => onSubmit(value),
  })

export type DraftForm = ReturnType<typeof useDraftForm>
