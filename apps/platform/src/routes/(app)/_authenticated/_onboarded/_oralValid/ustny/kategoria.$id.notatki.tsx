import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  oralCategoryQueryOptions,
  oralQuestionNotesInfiniteQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { OralCategoryQuestionNotesPage } from '~platform/features/oral/OralCategoryQuestionNotesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/notatki',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(OralQuestionCategoryId)(params.id) }),
  },
  loader: ({ context: { queryClient, session, selectedPath }, params }) => {
    void Promise.all([
      queryClient.query(
        oralCategoryQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id, categoryId: params.id },
        }),
      ),
      queryClient.infiniteQuery(
        oralQuestionNotesInfiniteQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { categoryId: params.id },
        }),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Notatki z kategorii' },
  component: OralCategoryQuestionNotesPage,
  head: () => ({ meta: seo({ title: 'Notatki z kategorii' }) }),
})
