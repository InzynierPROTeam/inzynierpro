import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  getOralQuestionQueryOptions,
  getOralRevisionQueryOptions,
} from '@inzpro/queries/modules/oral-content/queries'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { NewKnowledgeCheckPage } from '~admin/features/oralKnowledgeCheck/NewKnowledgeCheckPage'
import { offeredRevisionOf } from '~admin/features/oralKnowledgeCheck/utils/knowledge-check'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute(
  '/_authenticated/_staff/content/oral-questions/$questionId_/knowledge-checks/add',
)({
  params: {
    parse: params => ({ questionId: Schema.decodeSync(OralQuestionId)(params.questionId) }),
  },
  beforeLoad: ({ context: { session }, params }) => {
    if (!hasPermission(session, contentEditPermission)) {
      throw redirect({ to: '/content/oral-questions/$questionId', params, replace: true })
    }
  },
  loader: ({ context: { queryClient, session }, params: { questionId } }) => {
    const userId = session.user.id

    void queryClient
      .query(getOralQuestionQueryOptions(apiHttpClient, userId, { params: { questionId } }))
      .then(question => {
        const revisionId = offeredRevisionOf(question)

        if (revisionId) {
          void queryClient
            .query(
              getOralRevisionQueryOptions(apiHttpClient, userId, {
                params: { questionId, revisionId },
              }),
            )
            .catch(constVoid)
        }
      })
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['knowledgeCheckContent.add']() }) }),
  component: NewKnowledgeCheckPage,
})
