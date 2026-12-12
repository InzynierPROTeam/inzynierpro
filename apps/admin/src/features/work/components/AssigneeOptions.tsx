import { PageNumber } from '@inzpro/domain/common/pagination'
import { listWorkAssigneesQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { SelectItem } from '@inzpro/ui/components/select'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type AssigneeOptionsProps = { page?: number }

export const AssigneeOptions: React.FC<AssigneeOptionsProps> = ({ page = 1 }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={listWorkAssigneesQueryOptions(apiHttpClient, session.user.id, {
        query: page === 1 ? {} : { page: PageNumber.make(page) },
      })}
      isDataEmpty={() => false}
    >
      {({ data, meta }) => (
        <>
          {data.map(option => (
            <SelectItem
              key={option.id}
              value={option.id}
            >
              {option.name}
            </SelectItem>
          ))}
          {meta.offset + meta.limit < meta.total && <AssigneeOptions page={page + 1} />}
        </>
      )}
    </SuspenseQuery>
  )
}
