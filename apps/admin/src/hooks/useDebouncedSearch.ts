import { useField, useForm } from '@tanstack/react-form'
import { useState } from 'react'

const searchDelayMilliseconds = 300

export const useDebouncedSearch = () => {
  const [waiting, setWaiting] = useState(false)

  const form = useForm({ defaultValues: { search: '' } })

  const field = useField({
    form,
    name: 'search',
    listeners: {
      onChangeDebounceMs: searchDelayMilliseconds,
      onChange: () => setWaiting(false),
    },
  })

  const onQueryChange = (query: string) => {
    setWaiting(query.length > 0)
    field.handleChange(query)
  }

  return { query: field.state.value, onQueryChange, waiting }
}
