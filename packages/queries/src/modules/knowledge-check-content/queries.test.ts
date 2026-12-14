import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { withHttpServer } from '@inzpro/testing/http'
import { SecureRandom } from 'effect/crypto'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { knowledgeCheckContentKeys } from './keys.js'
import { listOralKnowledgeChecksQueryOptions } from './queries.js'

test('invalidating a question refreshes its checks and leaves other questions', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/oral-questions/:questionId/knowledge-checks',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { total: 0, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const userId = UserId.make(SecureRandom.uuidV7Unsafe())

        const checks = (questionId: OralQuestionId) =>
          listOralKnowledgeChecksQueryOptions(httpClient, userId, {
            params: { questionId },
            query: {},
          })

        const editedQuestionId = OralQuestionId.make(SecureRandom.uuidV7Unsafe())
        const edited = checks(editedQuestionId)
        const other = checks(OralQuestionId.make(SecureRandom.uuidV7Unsafe()))

        await client.query(edited)
        await client.query(other)
        await client.invalidateQueries({
          queryKey: knowledgeCheckContentKeys.question(userId, editedQuestionId),
        })

        expect(client.getQueryState(edited.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
