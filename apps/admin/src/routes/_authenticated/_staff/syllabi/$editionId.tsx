import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import {
  getSyllabusEditionQueryOptions,
  getSyllabusOptionsQueryOptions,
} from '@inzpro/queries/modules/admin-syllabi/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { SyllabusEditionPage } from '~admin/features/syllabi/SyllabusEditionPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/syllabi/$editionId')({
  params: {
    parse: params => ({ editionId: Schema.decodeSync(SyllabusEditionId)(params.editionId) }),
  },
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getSyllabusEditionQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
    void queryClient
      .query(getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['syllabi.title']() }) }),
  staticData: { backLabel: m['syllabi.title'] },
  component: SyllabusEditionPage,
})
