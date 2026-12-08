import {
  oralReviewPreviewQueryOptions,
  oralReviewSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { oralChamberFilterStore } from '~platform/features/oralChamber/stores'
import { getOralQuestionScope } from '~platform/features/oralChamber/utils'
import { OralReviewStartPage } from '~platform/features/oralReviews/OralReviewStartPage'
import { OralReviewPreviewSearch } from '~platform/features/oralReviews/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_oralValid/ustny/powtorka')({
  validateSearch: Schema.toStandardSchemaV1(OralReviewPreviewSearch),
  loaderDeps: ({ search }) => ({ categoryId: search.kategoria }),
  loader: ({ context: { queryClient, session, selectedPath }, deps }) => {
    const req = { params: { qualificationPathId: selectedPath.id }, query: deps }

    void Promise.all([
      queryClient.query(oralReviewSessionQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.query(
        oralReviewPreviewQueryOptions(apiHttpClient, session.user.id, {
          ...req,
          query: {
            ...deps,
            questionScope: getOralQuestionScope(
              selectedPath,
              oralChamberFilterStore.get(selectedPath.id),
            ),
          },
        }),
      ),
    ]).catch(constVoid)
  },
  component: OralReviewStartPage,
  staticData: { backLabel: 'Powtórka ustna' },
  head: () => ({ meta: seo({ title: 'Powtórka ustna' }) }),
})
