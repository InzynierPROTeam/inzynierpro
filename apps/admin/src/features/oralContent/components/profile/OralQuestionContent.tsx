import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { oralQuestionRoute } from '../../utils/routes'
import { OralQuestionProfile } from './OralQuestionProfile'

export const OralQuestionContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params })}
      isDataEmpty={() => false}
    >
      {question => <OralQuestionProfile question={question} />}
    </SuspenseQuery>
  )
}
