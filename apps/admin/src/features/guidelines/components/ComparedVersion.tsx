import {
  generalGuidelines,
  type GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { guidelinesVersionQueryOptions } from '@inzpro/queries/modules/editorial-guidelines/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { constFalse } from 'effect/Function'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { guidelinesRouteApi } from '../utils'
import { GuidelinesVersionView } from './GuidelinesVersionView'

type ComparedVersionProps = {
  number: GuidelinesVersionNumber
}

export const ComparedVersion: React.FC<ComparedVersionProps> = ({ number }) => {
  const kind = guidelinesRouteApi.useSearch().kind ?? generalGuidelines
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
      <SuspenseQuery
        options={guidelinesVersionQueryOptions(apiHttpClient, session.user.id, {
          params: { kind, number },
        })}
        isDataEmpty={constFalse}
      >
        {version => <GuidelinesVersionView version={version} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
