import { PageNumber } from '@inzpro/domain/common/pagination'
import { listWrittenRevisionsQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { SelectItem } from '@inzpro/ui/components/select'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { revisionLabel } from '~admin/features/content/utils/labels'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { revisionsRequest } from '../utils/requests'
import { questionRouteApi } from '../utils/routes'

type RevisionOptionsProps = { page?: number }

export const RevisionOptions: React.FC<RevisionOptionsProps> = ({ page = 1 }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={listWrittenRevisionsQueryOptions(
        apiHttpClient,
        session.user.id,
        revisionsRequest(questionId, { revisionsPage: PageNumber.make(page) }),
      )}
      isDataEmpty={() => false}
    >
      {({ data, meta }) => (
        <>
          {data.map(revision => (
            <SelectItem
              key={revision.revisionId}
              value={revision.revisionId}
            >
              {revisionLabel(revision)}
            </SelectItem>
          ))}
          {meta.offset + meta.limit < meta.total && <RevisionOptions page={page + 1} />}
        </>
      )}
    </SuspenseQuery>
  )
}
