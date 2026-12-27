import {
  GeneralChamberParams,
  StageParams,
} from '@inzpro/api-contracts/modules/admin-process/requests'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { StagePage } from '~admin/features/process/StagePage'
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
  head: () => ({ meta: seo({ title: m['process.editStage']() }) }),
  staticData: { backLabel: m['process.editStage'] },
  component: StagePage,
})
