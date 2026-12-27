import { GeneralChamberParams } from '@inzpro/api-contracts/modules/admin-process/requests'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { NewChecklistItemPage } from '~admin/features/process/NewChecklistItemPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/chambers/process/$generalChamberId_/add-item',
)({
  params: { parse: params => Schema.decodeSync(GeneralChamberParams)(params) },
  head: () => ({ meta: seo({ title: m['process.addItem']() }) }),
  staticData: { backLabel: m['process.addItem'] },
  component: NewChecklistItemPage,
})
