import type { Uuid } from '@inzpro/domain/common/id'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import {
  type QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  getCatalogueDocumentFragmentQueryOptions,
  listContentDocumentsQueryOptions,
} from '@inzpro/queries/modules/content-catalogue/queries'
import { contentProposalQueryOptions } from '@inzpro/queries/modules/content-proposals/queries'
import {
  getWrittenQuestionQueryOptions,
  getWrittenRevisionQueryOptions,
  listWrittenPathChangesQueryOptions,
  listWrittenWorkItemsQueryOptions,
  listWrittenRevisionsQueryOptions,
} from '@inzpro/queries/modules/written-content/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { QuestionPage } from '~admin/features/writtenContent/QuestionPage'
import {
  pathChangesRequest,
  revisionsRequest,
  workItemsRequest,
} from '~admin/features/writtenContent/utils/requests'
import { WrittenQuestionSearch } from '~admin/features/writtenContent/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/content/written-questions/$questionId',
)({
  params: {
    parse: params => ({ questionId: Schema.decodeSync(WrittenQuestionId)(params.questionId) }),
  },
  validateSearch: Schema.toStandardSchemaV1(WrittenQuestionSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, params: { questionId }, deps }) => {
    const userId = session.user.id

    const revisionOptions = (revisionId: QuestionRevisionId) =>
      getWrittenRevisionQueryOptions(apiHttpClient, userId, {
        params: { questionId, revisionId },
      })

    const prefetchRevision = (revisionId: QuestionRevisionId | null | undefined) => {
      if (revisionId) {
        void queryClient.query(revisionOptions(revisionId)).catch(constVoid)
      }
    }

    const prefetchProposal = (revisionId: Uuid) =>
      void queryClient
        .query(contentProposalQueryOptions(apiHttpClient, userId, { params: { revisionId } }))
        .catch(constVoid)

    const prefetchDraftEditor = (revisionId: QuestionRevisionId) =>
      void queryClient
        .query(revisionOptions(revisionId))
        .then(revision => {
          if (!hasPermission(session, contentEditPermission)) {
            return
          }

          for (const { document, address } of revision.references) {
            if (address !== null) {
              void queryClient
                .query(
                  getCatalogueDocumentFragmentQueryOptions(apiHttpClient, userId, {
                    params: { documentId: document.id },
                    query: { address },
                  }),
                )
                .catch(constVoid)
            }

            void queryClient
              .query(
                listContentDocumentsQueryOptions(
                  apiHttpClient,
                  userId,
                  selectedChoiceRequest(document.id),
                ),
              )
              .catch(constVoid)
          }
        })
        .catch(constVoid)

    void queryClient
      .query(getWrittenQuestionQueryOptions(apiHttpClient, userId, { params: { questionId } }))
      .then(question => {
        if (question.draft) {
          prefetchDraftEditor(question.draft.revisionId)
          prefetchProposal(question.draft.revisionId)
        }

        prefetchRevision(question.publishedRevisionId)
      })
      .catch(constVoid)

    prefetchRevision(deps.left)
    prefetchRevision(deps.right)

    const revisions = revisionsRequest(questionId, deps)
    const pathChanges = pathChangesRequest(questionId, deps)
    const workItems = workItemsRequest(questionId, deps)

    void queryClient
      .query(listWrittenRevisionsQueryOptions(apiHttpClient, userId, revisions))
      .catch(constVoid)
    void queryClient
      .query(listWrittenPathChangesQueryOptions(apiHttpClient, userId, pathChanges))
      .catch(constVoid)
    void queryClient
      .query(listWrittenWorkItemsQueryOptions(apiHttpClient, userId, workItems))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['writtenContent.questionTitle']() }) }),
  staticData: { backLabel: m['writtenContent.questionTitle'] },
  component: QuestionPage,
})
