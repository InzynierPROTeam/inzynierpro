import { hasContentAccess } from '@inzpro/domain/common/permission'
import { currentGuidelinesQueryOptions } from '@inzpro/queries/modules/editorial-guidelines/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { GuidelinesPage } from '~admin/features/guidelines/GuidelinesPage'
import { GuidelinesSearch } from '~admin/features/guidelines/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/editorial-guidelines')({
  validateSearch: Schema.toStandardSchemaV1(GuidelinesSearch),
  beforeLoad: ({ context: { session } }) => {
    if (!hasContentAccess(session)) {
      throw redirect({ to: '/', replace: true })
    }
  },
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(currentGuidelinesQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['guidelines.title']() }) }),
  staticData: { backLabel: m['guidelines.title'] },
  component: GuidelinesPage,
})
