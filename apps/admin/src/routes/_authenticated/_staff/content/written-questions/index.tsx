import {
  listContentDocumentsQueryOptions,
  listContentPathsQueryOptions,
} from '@inzpro/queries/modules/content-catalogue/queries'
import { listWrittenQuestionsQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { QuestionsPage } from '~admin/features/writtenContent/QuestionsPage'
import { questionsRequest } from '~admin/features/writtenContent/utils/requests'
import { WrittenQuestionsSearch } from '~admin/features/writtenContent/validation'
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
  head: () => ({ meta: seo({ title: m['writtenContent.questions']() }) }),
  component: QuestionsPage,
  staticData: { backLabel: m['writtenContent.questions'] },
})
