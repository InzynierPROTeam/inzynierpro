import { maximumPageLimit, PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { districtChambersQueryOptions } from '@inzpro/queries/modules/exam-calendar/queries'
import { pathsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { resolveSelectedPath } from '~platform/features/examPaths/stores'
import { RecalledQuestionSetPage } from '~platform/features/submissions/RecalledQuestionSetPage'
import { recalledExamSessionsQueryOptions } from '~platform/features/submissions/utils'
import { RecalledQuestionSetSearch } from '~platform/features/submissions/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/pytania-z-egzaminu')({
  validateSearch: Schema.toStandardSchemaV1(RecalledQuestionSetSearch),
  loader: ({ context: { queryClient, session, selectedPathId } }) => {
    void queryClient
      .query(
        pathsQueryOptions(apiHttpClient, session.user.id, {
          query: { limit: PageLimit.make(maxUserQualificationPaths) },
        }),
      )
      .then(paths => {
        const path = resolveSelectedPath(paths.data, selectedPathId)

        return path === undefined
          ? undefined
          : Promise.all([
              queryClient.infiniteQuery(recalledExamSessionsQueryOptions(session.user.id, path.id)),
              queryClient.query(
                districtChambersQueryOptions(apiHttpClient, {
                  query: {
                    generalChamberId: path.generalChamberId,
                    limit: PageLimit.make(maximumPageLimit),
                  },
                }),
              ),
            ])
      })
      .catch(constVoid)
  },
  staticData: { backLabel: 'Pytania z egzaminu' },
  component: RecalledQuestionSetPage,
  head: () => ({
    meta: seo({ title: 'Pytania z egzaminu' }),
  }),
})
