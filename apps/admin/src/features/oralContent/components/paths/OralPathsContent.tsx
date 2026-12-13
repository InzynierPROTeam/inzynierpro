import type { OralQuestionDetails } from '@inzpro/api-contracts/modules/oral-content/responses'
import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { oralQuestionRoute } from '../../utils/routes'
import { OralPathsForm } from './OralPathsForm'

const pathsOf = ({ paths }: OralQuestionDetails) => paths

export const OralPathsContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: pathsOf,
      }}
      isDataEmpty={() => false}
    >
      {paths => <OralPathsForm paths={paths} />}
    </SuspenseQuery>
  )
}
