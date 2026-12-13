import type { ListOralCategoriesRes } from '@inzpro/api-client/modules/oral-content'
import { listOralCategoriesQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { ChoiceComboboxResults } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest } from '~admin/lib/choice-requests'

const toChoices = ({ data, meta }: ListOralCategoriesRes) => ({
  data: data.map(({ id, name }) => ({ value: id, label: name })),
  meta,
})

export const CategoryChoices: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <ChoiceComboboxResults
      options={request => ({
        ...listOralCategoriesQueryOptions(apiHttpClient, session.user.id, choicesRequest(request)),
        select: toChoices,
      })}
    >
      {children}
    </ChoiceComboboxResults>
  )
}
