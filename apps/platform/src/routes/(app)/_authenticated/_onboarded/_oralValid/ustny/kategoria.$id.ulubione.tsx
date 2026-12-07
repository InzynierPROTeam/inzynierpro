import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  oralCategoryQueryOptions,
  oralFavoriteQuestionsInfiniteQueryOptions,
  oralFavoritesPreviewQueryOptions,
  oralFavoritesSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { OralCategoryFavoritesPage } from '~platform/features/oral/OralCategoryFavoritesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/ulubione',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(OralQuestionCategoryId)(params.id) }),
  },
  loader: ({ context: { queryClient, session, selectedPath }, params }) => {
    const req = {
      params: { qualificationPathId: selectedPath.id },
      query: { categoryId: params.id },
    }

    void Promise.all([
      queryClient.query(
        oralCategoryQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id, categoryId: params.id },
        }),
      ),
      queryClient.query(oralFavoritesSessionQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.query(oralFavoritesPreviewQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.infiniteQuery(
        oralFavoriteQuestionsInfiniteQueryOptions(apiHttpClient, session.user.id, req),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Ulubione z kategorii' },
  component: OralCategoryFavoritesPage,
  head: () => ({ meta: seo({ title: 'Ulubione z kategorii' }) }),
})
