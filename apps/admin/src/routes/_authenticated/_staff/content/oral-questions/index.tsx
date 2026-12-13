import { listContentPathsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import {
  listOralCategoriesQueryOptions,
  listOralQuestionsQueryOptions,
} from '@inzpro/queries/modules/oral-content/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { OralQuestionsPage } from '~admin/features/oralContent/OralQuestionsPage'
import { oralQuestionsRequest } from '~admin/features/oralContent/utils/requests'
import { OralQuestionsSearch } from '~admin/features/oralContent/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/oral-questions/')({
  validateSearch: Schema.toStandardSchemaV1(OralQuestionsSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    const userId = session.user.id
    void queryClient
      .query(listOralQuestionsQueryOptions(apiHttpClient, userId, oralQuestionsRequest(deps)))
      .catch(constVoid)

    if (deps.categoryId) {
      void queryClient
        .query(
          listOralCategoriesQueryOptions(
            apiHttpClient,
            userId,
            selectedChoiceRequest(deps.categoryId),
          ),
        )
        .catch(constVoid)
    }

    if (deps.pathId) {
      void queryClient
        .query(
          listContentPathsQueryOptions(apiHttpClient, userId, selectedChoiceRequest(deps.pathId)),
        )
        .catch(constVoid)
    }
  },
  head: () => ({ meta: seo({ title: m['oralContent.questions']() }) }),
  component: OralQuestionsPage,
  staticData: { backLabel: m['oralContent.questions'] },
})
