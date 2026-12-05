import {
  oralFavoriteQuestionsInfiniteQueryOptions,
  oralFavoritesPreviewQueryOptions,
  oralFavoritesSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { OralFavoritesPage } from '~platform/features/oralFavorites/OralFavoritesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_oralValid/ustny/ulubione/')(
  {
    loader: ({ context: { queryClient, session, selectedPath } }) => {
      const req = { params: { qualificationPathId: selectedPath.id } }

      void Promise.all([
        queryClient.query(oralFavoritesSessionQueryOptions(apiHttpClient, session.user.id, req)),
        queryClient.query(oralFavoritesPreviewQueryOptions(apiHttpClient, session.user.id, req)),
        queryClient.infiniteQuery(
          oralFavoriteQuestionsInfiniteQueryOptions(apiHttpClient, session.user.id, {
            ...req,
            query: {},
          }),
        ),
      ]).catch(constVoid)
    },
    staticData: { backLabel: 'Ulubione pytania ustne' },
    component: OralFavoritesPage,
    head: () => ({ meta: seo({ title: 'Ulubione pytania ustne' }) }),
  },
)
