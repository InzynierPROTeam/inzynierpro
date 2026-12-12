import { teamQueryOptions } from '@inzpro/queries/modules/staff/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { TeamPage } from '~admin/features/team/TeamPage'
import { teamRequest } from '~admin/features/team/utils'
import { TeamSearch } from '~admin/features/team/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/team/')({
  validateSearch: Schema.toStandardSchemaV1(TeamSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(teamQueryOptions(apiHttpClient, session.user.id, teamRequest(deps)))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['team.title']() }) }),
  component: TeamPage,
  staticData: { backLabel: m['team.title'] },
})
