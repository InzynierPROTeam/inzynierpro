import { TeamMemberNotFound } from '@inzpro/api-contracts/modules/staff/errors'
import { teamMemberQueryOptions } from '@inzpro/queries/modules/staff/queries'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

import { teamMemberRouteApi } from '../utils'
import {
  TeamMemberMissing,
  TeamMemberProfile,
  TeamMemberProfileSkeleton,
} from './TeamMemberProfile'

export const TeamMemberSection = () => (
  <section className="app-layout-section gap-4">
    <BackLink fallback={{ to: '/team' }} />
    <SuspenseQueryWrapper
      fallback={<TeamMemberProfileSkeleton />}
      errorFallback={props =>
        Schema.is(TeamMemberNotFound)(props.error) ? (
          <TeamMemberMissing />
        ) : (
          <DefaultErrorFallback {...props} />
        )
      }
    >
      <TeamMemberContent />
    </SuspenseQueryWrapper>
  </section>
)

const TeamMemberContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { userId } = teamMemberRouteApi.useParams()

  return (
    <SuspenseQuery
      options={teamMemberQueryOptions(apiHttpClient, session.user.id, { params: { userId } })}
      isDataEmpty={() => false}
    >
      {member => <TeamMemberProfile member={member} />}
    </SuspenseQuery>
  )
}
