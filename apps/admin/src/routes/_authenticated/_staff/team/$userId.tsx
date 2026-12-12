import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  accessHistoryQueryOptions,
  teamMemberQueryOptions,
} from '@inzpro/queries/modules/staff/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { TeamMemberPage } from '~admin/features/team/TeamMemberPage'
import { accessHistoryRequest } from '~admin/features/team/utils'
import { TeamMemberSearch } from '~admin/features/team/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/team/$userId')({
  params: {
    parse: params => ({ userId: Schema.decodeSync(UserId)(params.userId) }),
  },
  validateSearch: Schema.toStandardSchemaV1(TeamMemberSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, params: { userId }, deps }) => {
    void queryClient
      .query(teamMemberQueryOptions(apiHttpClient, session.user.id, { params: { userId } }))
      .catch(constVoid)

    void queryClient
      .query(
        accessHistoryQueryOptions(
          apiHttpClient,
          session.user.id,
          accessHistoryRequest(userId, deps),
        ),
      )
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['team.memberTitle']() }) }),
  component: TeamMemberPage,
})
