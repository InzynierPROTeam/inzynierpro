import type { Uuid } from '@inzpro/domain/common/id'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import {
  OralQuestionId,
  type OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  getCatalogueDocumentFragmentQueryOptions,
  listContentDocumentsQueryOptions,
} from '@inzpro/queries/modules/content-catalogue/queries'
import { contentProposalQueryOptions } from '@inzpro/queries/modules/content-proposals/queries'
import { listOralKnowledgeChecksQueryOptions } from '@inzpro/queries/modules/knowledge-check-content/queries'
import {
  getOralQuestionQueryOptions,
  getOralRevisionQueryOptions,
  listOralRegionalLinksQueryOptions,
  listOralRevisionsQueryOptions,
  listOralStructureChangesQueryOptions,
  listOralWorkItemsQueryOptions,
} from '@inzpro/queries/modules/oral-content/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { OralQuestionPage } from '~admin/features/oralContent/OralQuestionPage'
import {
  regionalLinksRequest,
  revisionsRequest,
  structureChangesRequest,
  workItemsRequest,
} from '~admin/features/oralContent/utils/requests'
import { OralQuestionSearch } from '~admin/features/oralContent/validation'
import { knowledgeChecksRequest } from '~admin/features/oralKnowledgeCheck/utils/requests'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/oral-questions/$questionId')({
  params: {
    parse: params => ({ questionId: Schema.decodeSync(OralQuestionId)(params.questionId) }),
  },
  validateSearch: Schema.toStandardSchemaV1(OralQuestionSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, params: { questionId }, deps }) => {
    const userId = session.user.id

    const revisionOptions = (revisionId: OralRevisionId) =>
      getOralRevisionQueryOptions(apiHttpClient, userId, {
        params: { questionId, revisionId },
      })

    const prefetchRevision = (revisionId: OralRevisionId | null | undefined) => {
      if (revisionId) {
        void queryClient.query(revisionOptions(revisionId)).catch(constVoid)
      }
    }

    const prefetchProposal = (revisionId: Uuid) =>
      void queryClient
        .query(contentProposalQueryOptions(apiHttpClient, userId, { params: { revisionId } }))
        .catch(constVoid)

    const prefetchDraftEditor = (revisionId: OralRevisionId) =>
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
      .query(getOralQuestionQueryOptions(apiHttpClient, userId, { params: { questionId } }))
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

    const knowledgeChecks = knowledgeChecksRequest(questionId, deps)
    const revisions = revisionsRequest(questionId, deps)
    const structureChanges = structureChangesRequest(questionId, deps)
    const regionalLinks = regionalLinksRequest(questionId, deps)
    const workItems = workItemsRequest(questionId, deps)

    void queryClient
      .query(listOralKnowledgeChecksQueryOptions(apiHttpClient, userId, knowledgeChecks))
      .then(checks => {
        for (const { draft } of checks.data) {
          if (draft) {
            prefetchProposal(draft.revisionId)
          }
        }
      })
      .catch(constVoid)
    void queryClient
      .query(listOralRevisionsQueryOptions(apiHttpClient, userId, revisions))
      .catch(constVoid)
    void queryClient
      .query(listOralStructureChangesQueryOptions(apiHttpClient, userId, structureChanges))
      .catch(constVoid)
    void queryClient
      .query(listOralRegionalLinksQueryOptions(apiHttpClient, userId, regionalLinks))
      .catch(constVoid)
    void queryClient
      .query(listOralWorkItemsQueryOptions(apiHttpClient, userId, workItems))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['oralContent.question']() }) }),
  component: OralQuestionPage,
  staticData: { backLabel: m['oralContent.question'] },
})
