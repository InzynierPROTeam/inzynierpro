import { maximumTeamSearchLength } from '@inzpro/domain/modules/staff/team'
import { DataTableSearch } from '@inzpro/ui/components/data-table/search'
import { useForm } from '@tanstack/react-form'
import { useIsCurrentPage } from '~admin/hooks/useIsCurrentPage'

import { teamRouteApi } from '../utils'

const searchDelayMilliseconds = 300

export const TeamSearchInput = () => {
  const { search = '' } = teamRouteApi.useSearch()
  const navigate = teamRouteApi.useNavigate()
  const isCurrentPage = useIsCurrentPage()

  const form = useForm({
    defaultValues: { search },
    listeners: {
      onChange: ({ formApi }) => {
        if (!isCurrentPage()) {
          return
        }

        const { search: value } = formApi.state.values

        formApi.reset({ search: value }, { keepDefaultValues: true })
        void navigate({
          search: previous => ({ ...previous, search: value || undefined, page: undefined }),
          replace: true,
        })
      },
      onChangeDebounceMs: searchDelayMilliseconds,
    },
  })

  return (
    <form.Field name="search">
      {field => (
        <DataTableSearch
          value={field.state.value}
          onValueChange={field.handleChange}
          maxLength={maximumTeamSearchLength}
        />
      )}
    </form.Field>
  )
}
