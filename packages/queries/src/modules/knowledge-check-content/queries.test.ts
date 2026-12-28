import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { withHttpServer } from '@inzpro/testing/http'
import { SecureRandom } from 'effect/crypto'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { knowledgeCheckContentKeys } from './keys.js'
import {
  listKnowledgeCheckRevisionsQueryOptions,
  listOralKnowledgeChecksQueryOptions,
} from './queries.js'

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

test('invalidating a question refreshes the history of its checks', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/oral-questions/:questionId/knowledge-checks/:checkId/revisions',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { total: 0, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const userId = UserId.make(SecureRandom.uuidV7Unsafe())
        const questionId = OralQuestionId.make(SecureRandom.uuidV7Unsafe())

        const history = listKnowledgeCheckRevisionsQueryOptions(httpClient, userId, {
          params: { questionId, checkId: OralKnowledgeCheckId.make(SecureRandom.uuidV7Unsafe()) },
          query: {},
        })

        await client.query(history)
        await client.invalidateQueries({
          queryKey: knowledgeCheckContentKeys.question(userId, questionId),
        })

        expect(client.getQueryState(history.queryKey)?.isInvalidated).toBe(true)
      }),
  ))
