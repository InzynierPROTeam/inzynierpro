import {
  oralFavoritesPreviewQueryOptions,
  oralFavoritesSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { OralFavoritesStartPage } from '~platform/features/oralFavorites/OralFavoritesStartPage'
import { OralFavoritesPreviewSearch } from '~platform/features/oralFavorites/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/ulubione/start',
)({
  validateSearch: Schema.toStandardSchemaV1(OralFavoritesPreviewSearch),
  loaderDeps: ({ search }) => ({ categoryId: search.kategoria }),
  loader: ({ context: { queryClient, session, selectedPath }, deps }) => {
    const req = { params: { qualificationPathId: selectedPath.id }, query: deps }

    void Promise.all([
      queryClient.query(oralFavoritesSessionQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.query(oralFavoritesPreviewQueryOptions(apiHttpClient, session.user.id, req)),
    ]).catch(constVoid)
  },
  component: OralFavoritesStartPage,
  staticData: { backLabel: 'Ulubione pytania ustne' },
  head: () => ({ meta: seo({ title: 'Ulubione pytania ustne' }) }),
})
