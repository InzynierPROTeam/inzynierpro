import { CatalogueQuery } from '@inzpro/api-contracts/modules/work-items/requests'
import { useField, useForm, revalidateLogic } from '@tanstack/react-form'
import { Schema } from 'effect'
import { useState } from 'react'

export const useQuestionSearch = () => {
  const [waiting, setWaiting] = useState(false)

  const form = useForm({
    defaultValues: { search: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.Struct({ search: CatalogueQuery.fields.search })),
    },
  })

  const field = useField({
    form,
    name: 'search',
    listeners: {
      onChangeDebounceMs: 300,
      onChange: () => setWaiting(false),
    },
  })

  const onQueryChange = (query: string) => {
    setWaiting(query.length > 0)
    field.handleChange(query)
  }

  return { query: field.state.value, onQueryChange, waiting }
}
