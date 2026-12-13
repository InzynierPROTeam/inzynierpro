import {
  listContentDocumentsQueryOptions,
  listContentPathsQueryOptions,
  listWrittenQuestionsQueryOptions,
} from '@inzpro/queries/modules/content-catalogue/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { QuestionsPage } from '~admin/features/content/QuestionsPage'
import { questionsRequest } from '~admin/features/content/utils/requests'
import { WrittenQuestionsSearch } from '~admin/features/content/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/written-questions/')({
  validateSearch: Schema.toStandardSchemaV1(WrittenQuestionsSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(
        listWrittenQuestionsQueryOptions(apiHttpClient, session.user.id, questionsRequest(deps)),
      )
      .catch(constVoid)

    if (deps.documentId) {
      void queryClient
        .query(
          listContentDocumentsQueryOptions(
            apiHttpClient,
            session.user.id,
            selectedChoiceRequest(deps.documentId),
          ),
        )
        .catch(constVoid)
    }

    if (deps.pathId) {
      void queryClient
        .query(
          listContentPathsQueryOptions(
            apiHttpClient,
            session.user.id,
            selectedChoiceRequest(deps.pathId),
          ),
        )
        .catch(constVoid)
    }
  },
  head: () => ({ meta: seo({ title: m['content.questions']() }) }),
  component: QuestionsPage,
  staticData: { backLabel: m['content.questions'] },
})
