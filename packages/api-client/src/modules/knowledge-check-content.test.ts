import { KnowledgeCheckNotReapprovable } from '@inzpro/api-contracts/modules/knowledge-check-content/errors'
import {
  KnowledgeCheckCatalogueQuery,
  KnowledgeCheckRevisionParams,
  ReapproveKnowledgeCheckPayload,
} from '@inzpro/api-contracts/modules/knowledge-check-content/requests'
import { OffsetPagination } from '@inzpro/api-contracts/utils/pagination'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  listKnowledgeCheckRevisions,
  listKnowledgeChecks,
  reapproveKnowledgeCheck,
} from '~api-client/modules/knowledge-check-content.js'

const params = Schema.decodeSync(KnowledgeCheckRevisionParams)({
  questionId: '20000000-0000-7000-8000-000000000001',
  checkId: '60000000-0000-7000-8000-000000000001',
  revisionId: '70000000-0000-7000-8000-000000000001',
})

const payload = Schema.decodeSync(ReapproveKnowledgeCheckPayload)({
  oralRevisionId: '30000000-0000-7000-8000-000000000001',
})

test('the knowledge check catalogue sends its filters', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/knowledge-checks',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest

          expect(Object.fromEntries(new URL(request.url, 'http://localhost').searchParams)).toEqual(
            { reapproval: 'required', page: '2' },
          )

          return HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { total: 0, page: 2, limit: 20, offset: 20 },
          })
        }),
      ),
    ],
    async ({ httpClient }) => {
      const query = Schema.decodeSync(KnowledgeCheckCatalogueQuery)({
        reapproval: 'required',
        page: '2',
      })

      const result = await runApi(listKnowledgeChecks({ query }), httpClient)

      expect(result.meta.page).toBe(2)
    },
  ))

test('the history of a check asks for one page of it', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/oral-questions/:questionId/knowledge-checks/:checkId/revisions',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const url = new URL(request.url, 'http://localhost')

          expect(url.pathname).toContain(`${params.questionId}/knowledge-checks/${params.checkId}`)
          expect(Object.fromEntries(url.searchParams)).toEqual({ page: '2' })

          return HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { total: 0, page: 2, limit: 20, offset: 20 },
          })
        }),
      ),
    ],
    async ({ httpClient }) => {
      const query = Schema.decodeSync(OffsetPagination)({ page: '2' })

      const result = await runApi(
        listKnowledgeCheckRevisions({
          params: { questionId: params.questionId, checkId: params.checkId },
          query,
        }),
        httpClient,
      )

      expect(result.meta.page).toBe(2)
    },
  ))

const refusal = new KnowledgeCheckNotReapprovable({
  type: 'knowledge_check_not_reapprovable',
  message: 'Not reapprovable.',
})

test('a check that cannot be re-approved fails with its own error', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/oral-questions/:questionId/knowledge-checks/:checkId/revisions/:revisionId/reapproval',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest

          expect(yield* Effect.orDie(request.json)).toEqual(payload)

          return HttpServerResponse.jsonUnsafe(
            yield* Effect.orDie(Schema.encodeEffect(KnowledgeCheckNotReapprovable)(refusal)),
            { status: 409 },
          )
        }),
      ),
    ],
    async ({ httpClient }) => {
      await expect(
        runApi(reapproveKnowledgeCheck({ params, payload }), httpClient),
      ).rejects.toBeInstanceOf(KnowledgeCheckNotReapprovable)
    },
  ))
