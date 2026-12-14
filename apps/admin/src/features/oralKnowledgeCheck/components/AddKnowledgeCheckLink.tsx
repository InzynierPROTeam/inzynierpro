import { getOralQuestionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { Predicate } from 'effect'
import { Plus } from 'lucide-react'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { offeredRevisionOf } from '../utils/knowledge-check'
import { oralQuestionRoute } from '../utils/routes'

export const AddKnowledgeCheckLink = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = oralQuestionRoute.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getOralQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: offeredRevisionOf,
      }}
      isDataEmpty={Predicate.isNull}
      noDataFallback={null}
    >
      {() => (
        <Button
          variant="outline"
          render={
            <Link
              to="/content/oral-questions/$questionId/knowledge-checks/add"
              params={params}
            />
          }
        >
          <Plus />
          {m['knowledgeCheckContent.add']()}
        </Button>
      )}
    </SuspenseQuery>
  )
}
