import {
  latestOralSessionQueryOptions,
  oralMaterialsInfiniteQueryOptions,
  oralReviewPreviewQueryOptions,
  oralReviewSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { OralStudyPage } from '~platform/features/oral/OralStudyPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_oralValid/ustny/')({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const params = { qualificationPathId: selectedPath.id }

    void Promise.all([
      queryClient.query(
        latestOralSessionQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
      ),
      queryClient.query(
        oralReviewSessionQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
      ),
      queryClient.query(
        oralReviewPreviewQueryOptions(apiHttpClient, session.user.id, { params, query: {} }),
      ),
      queryClient.infiniteQuery(
        oralMaterialsInfiniteQueryOptions(apiHttpClient, session.user.id, { query: {}, params }),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Egzamin ustny' },
  component: OralStudyPage,
  head: () => ({
    meta: seo({ title: 'Przygotowanie do egzaminu ustnego' }),
  }),
})
