import type { ChoiceRequest } from '~admin/components/ChoiceCombobox'

export const choicesRequest = ({ search, page }: ChoiceRequest) => ({ query: { search, page } })

export const selectedChoiceRequest = <Id extends string>(id: Id) => ({ query: { id } })
