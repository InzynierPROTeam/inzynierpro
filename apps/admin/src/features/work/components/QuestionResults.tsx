import { PageNumber } from '@inzpro/domain/common/pagination'
import { searchCatalogueQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { ComboboxList, ComboboxItem } from '@inzpro/ui/components/combobox'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { useState } from 'react'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { label } from '../utils'

type QuestionResultsProps = { search: string }

export const QuestionResults: React.FC<QuestionResultsProps> = ({ search }) => {
  const { session } = staffRouteApi.useRouteContext()
  const [page, setPage] = useState(1)

  return (
    <SuspenseQuery
      options={searchCatalogueQueryOptions(apiHttpClient, session.user.id, {
        query: { search, page: PageNumber.make(page) },
      })}
      isDataEmpty={result => !result.data.length}
    >
      {({ data, meta }) => (
        <>
          <ComboboxList>
            {data.map(question => (
              <ComboboxItem
                className="[overflow-wrap:anywhere]"
                key={question.id}
                value={question}
              >
                {joinWithDivider([label(question.type), question.name], ' · ')}
              </ComboboxItem>
            ))}
          </ComboboxList>
          <PageControls
            meta={meta}
            onPageChange={setPage}
          />
        </>
      )}
    </SuspenseQuery>
  )
}

export const QuestionResultsSkeleton = () => <Skeleton className="h-28 w-full" />
