import { GeneralChamberParams } from '@inzpro/api-contracts/modules/admin-process/requests'
import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { getChamberProcessQueryOptions } from '@inzpro/queries/modules/admin-process/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { ProcessPage } from '~admin/features/process/ProcessPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/chambers/process/$generalChamberId')({
  params: { parse: params => Schema.decodeSync(GeneralChamberParams)(params) },
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getChamberProcessQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
    void queryClient
      .query(getManagedChambersQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['process.title']() }) }),
  staticData: { backLabel: m['process.title'] },
  component: ProcessPage,
})
