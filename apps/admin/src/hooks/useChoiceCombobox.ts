import type { PageNumber } from '@inzpro/domain/common/pagination'
import { createContext, use } from 'react'

import type { useDebouncedSearch } from './useDebouncedSearch'

type ChoiceComboboxContextValue = ReturnType<typeof useDebouncedSearch> & {
  trigger: HTMLButtonElement | null
  setTrigger: (trigger: HTMLButtonElement | null) => void
  page: PageNumber
  setPage: (page: number) => void
}

export const ChoiceComboboxContext = createContext<ChoiceComboboxContextValue | null>(null)

export const useChoiceCombobox = () => {
  const context = use(ChoiceComboboxContext)

  if (!context) {
    throw new Error('ChoiceCombobox parts must be used inside <ChoiceCombobox>.')
  }

  return context
}
