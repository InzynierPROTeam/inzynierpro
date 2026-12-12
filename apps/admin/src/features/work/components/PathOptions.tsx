import { PageNumber } from '@inzpro/domain/common/pagination'
import { listWorkPathsQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { SelectItem } from '@inzpro/ui/components/select'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type PathOptionsProps = { page?: number }

export const PathOptions: React.FC<PathOptionsProps> = ({ page = 1 }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={listWorkPathsQueryOptions(apiHttpClient, session.user.id, {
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
          {meta.offset + meta.limit < meta.total && <PathOptions page={page + 1} />}
        </>
      )}
    </SuspenseQuery>
  )
}
