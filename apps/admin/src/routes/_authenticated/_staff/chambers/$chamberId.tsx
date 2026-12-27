import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ChamberPage } from '~admin/features/chambers/ChamberPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/chambers/$chamberId')({
  params: {
    parse: params => ({ chamberId: Schema.decodeSync(DistrictChamberId)(params.chamberId) }),
  },
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['chambers.title']() }) }),
  staticData: { backLabel: m['chambers.title'] },
  component: ChamberPage,
})
