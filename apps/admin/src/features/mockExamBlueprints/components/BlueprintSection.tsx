import { getManagedExamBlueprintQueryOptions } from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Predicate } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { blueprintRouteApi } from '../utils'
import { BlueprintDetails } from './BlueprintDetails'
import { BlueprintOptions } from './BlueprintOptions'

const BlueprintSkeleton = () => (
  <div className="flex w-full flex-col gap-6">
    <Skeleton className="h-9 w-64" />
    <Skeleton className="h-32 w-full max-w-2xl" />
    <Skeleton className="h-96 w-full max-w-2xl" />
  </div>
)

export const BlueprintSection = () => {
  const { blueprintId } = blueprintRouteApi.useParams()
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/mock-exam-blueprints' }} />
      <SuspenseQueryWrapper
        key={blueprintId}
        fallback={<BlueprintSkeleton />}
        errorFallback={props =>
          Predicate.isTagged(props.error, 'ManagedExamBlueprintNotFound') ? (
            <EmptyMessage title={m['mockExamBlueprints.notFound']()} />
          ) : (
            <DefaultErrorFallback {...props} />
          )
        }
      >
        <SuspenseQuery
          options={getManagedExamBlueprintQueryOptions(apiHttpClient, session.user.id, {
            params: { blueprintId },
          })}
          isDataEmpty={() => false}
        >
          {blueprint => (
            <BlueprintOptions>
              {options => (
                <BlueprintDetails
                  key={blueprint.id}
                  blueprint={blueprint}
                  options={options}
                />
              )}
            </BlueprintOptions>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
