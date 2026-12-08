import {
  latestOralSessionQueryOptions,
  oralSessionPreviewQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { oralChamberFilterStore } from '~platform/features/oralChamber/stores'
import { getOralQuestionScope } from '~platform/features/oralChamber/utils'
import { StartOralSessionPage } from '~platform/features/oralSession/StartOralSessionPage'
import { OralPreviewSearch } from '~platform/features/oralSession/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_oralValid/ustny/start')({
  validateSearch: Schema.toStandardSchemaV1(OralPreviewSearch),
  loaderDeps: ({ search }) => ({
    categoryId: search.kategoria,
    fromCategoryId: search['obecna-kategoria'],
  }),
  loader: ({ context: { queryClient, session, selectedPath }, deps }) => {
    const params = { qualificationPathId: selectedPath.id }

    void queryClient
      .query(
        latestOralSessionQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: { categoryId: deps.categoryId },
        }),
      )
      .catch(constVoid)
    void queryClient
      .query(
        oralSessionPreviewQueryOptions(apiHttpClient, session.user.id, {
          params,
          query: {
            ...deps,
            questionScope: getOralQuestionScope(
              selectedPath,
              oralChamberFilterStore.get(selectedPath.id),
            ),
          },
        }),
      )
      .catch(constVoid)
  },
  staticData: { backLabel: 'Sesja nauki ustnej' },
  component: StartOralSessionPage,
  head: () => ({ meta: seo({ title: 'Zacznij sesję nauki ustnej' }) }),
})
