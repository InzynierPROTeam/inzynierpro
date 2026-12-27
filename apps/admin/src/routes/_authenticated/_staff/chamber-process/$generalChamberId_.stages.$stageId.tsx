import {
  GeneralChamberParams,
  StageParams,
} from '@inzpro/api-contracts/modules/admin-process/requests'
import { getChamberProcessQueryOptions } from '@inzpro/queries/modules/admin-process/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { StagePage } from '~admin/features/process/StagePage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/chamber-process/$generalChamberId_/stages/$stageId',
)({
  params: {
    parse: params =>
      Schema.decodeSync(Schema.Struct({ ...GeneralChamberParams.fields, ...StageParams.fields }))(
        params,
      ),
  },
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getChamberProcessQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['process.editStage']() }) }),
  staticData: { backLabel: m['process.editStage'] },
  component: StagePage,
})
