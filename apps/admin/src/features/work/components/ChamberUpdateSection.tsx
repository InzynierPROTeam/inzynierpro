import { workKindChamberUpdateProposal } from '@inzpro/domain/modules/work-items/work-item'
import { chamberUpdateProposalQueryOptions } from '@inzpro/queries/modules/chamber-updates/queries'
import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { detailRoute } from '../utils'
import { ChamberUpdateProposal } from './ChamberUpdateProposal'

export const ChamberUpdateSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQueryWrapper fallback={null}>
      <SuspenseQuery
        options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
        isDataEmpty={() => false}
      >
        {item =>
          item.kind === workKindChamberUpdateProposal && (
            <SuspenseQueryWrapper fallback={<Skeleton className="h-40 w-full" />}>
              <SuspenseQuery
                options={chamberUpdateProposalQueryOptions(apiHttpClient, session.user.id, {
                  params: { itemId: params.id },
                })}
                isDataEmpty={Predicate.isNull}
                noDataFallback={null}
              >
                {proposal => (
                  <ChamberUpdateProposal
                    item={item}
                    proposal={proposal}
                  />
                )}
              </SuspenseQuery>
            </SuspenseQueryWrapper>
          )
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
