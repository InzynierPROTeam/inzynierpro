import { listContentPathsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { listKnowledgeChecksQueryOptions } from '@inzpro/queries/modules/knowledge-check-content/queries'
import { listOralCategoriesQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { KnowledgeCheckCataloguePage } from '~admin/features/oralKnowledgeCheck/KnowledgeCheckCataloguePage'
import { knowledgeCheckCatalogueRequest } from '~admin/features/oralKnowledgeCheck/utils/requests'
import { KnowledgeChecksSearch } from '~admin/features/oralKnowledgeCheck/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/content/knowledge-checks/')({
  validateSearch: Schema.toStandardSchemaV1(KnowledgeChecksSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    const userId = session.user.id
    void queryClient
      .query(
        listKnowledgeChecksQueryOptions(
          apiHttpClient,
          userId,
          knowledgeCheckCatalogueRequest(deps),
        ),
      )
      .catch(constVoid)

    if (deps.categoryId) {
      void queryClient
        .query(
          listOralCategoriesQueryOptions(
            apiHttpClient,
            userId,
            selectedChoiceRequest(deps.categoryId),
          ),
        )
        .catch(constVoid)
    }

    if (deps.pathId) {
      void queryClient
        .query(
          listContentPathsQueryOptions(apiHttpClient, userId, selectedChoiceRequest(deps.pathId)),
        )
        .catch(constVoid)
    }
  },
  head: () => ({ meta: seo({ title: m['knowledgeCheckContent.title']() }) }),
  component: KnowledgeCheckCataloguePage,
  staticData: { backLabel: m['knowledgeCheckContent.title'] },
})
