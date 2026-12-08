import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  latestOralSessionQueryOptions,
  oralCategoryQueryOptions,
  oralCategoryQuestionsInfiniteQueryOptions,
  oralReviewPreviewQueryOptions,
  oralReviewSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { OralCategoryPage } from '~platform/features/oral/OralCategoryPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(OralQuestionCategoryId)(params.id) }),
  },
  loader: ({ context: { queryClient, session, selectedPath }, params }) => {
    const reviewReq = {
      params: { qualificationPathId: selectedPath.id },
      query: { categoryId: params.id },
    }

    void Promise.all([
      queryClient.query(
        oralCategoryQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id, categoryId: params.id },
        }),
      ),
      queryClient.query(
        latestOralSessionQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { categoryId: params.id },
        }),
      ),
      queryClient.query(oralReviewSessionQueryOptions(apiHttpClient, session.user.id, reviewReq)),
      queryClient.query(oralReviewPreviewQueryOptions(apiHttpClient, session.user.id, reviewReq)),
      queryClient.infiniteQuery(
        oralCategoryQuestionsInfiniteQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id, categoryId: params.id },
          query: {},
        }),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Kategoria' },
  component: OralCategoryPage,
  head: () => ({ meta: seo({ title: 'Kategoria egzaminu ustnego' }) }),
})
