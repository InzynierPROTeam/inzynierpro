import { PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { pathsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { RecalledQuestionSetPage } from '~platform/features/submissions/RecalledQuestionSetPage'
import { RecalledQuestionSetSearch } from '~platform/features/submissions/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/pytania-z-egzaminu')({
  validateSearch: Schema.toStandardSchemaV1(RecalledQuestionSetSearch),
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(
        pathsQueryOptions(apiHttpClient, session.user.id, {
          query: { limit: PageLimit.make(maxUserQualificationPaths) },
        }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Pytania z egzaminu' },
  component: RecalledQuestionSetPage,
  head: () => ({
    meta: seo({ title: 'Pytania z egzaminu' }),
  }),
})
