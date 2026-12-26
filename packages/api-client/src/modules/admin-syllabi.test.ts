import {
  PathDocumentOrderPayload,
  ScopedPathParams,
  SyllabusEditionParams,
} from '@inzpro/api-contracts/modules/syllabi/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import {
  lookupCitation,
  readSyllabusEdition,
  reorderPathDocuments,
  saveSyllabusInterpretation,
} from './admin-syllabi.js'

const { editionId } = Schema.decodeSync(SyllabusEditionParams)({
  editionId: '21000000-0000-7000-8000-000000000001',
})

const { pathId } = Schema.decodeSync(ScopedPathParams)({
  pathId: '10000000-0000-7000-8000-000000000001',
})

const {
  documentIds: [documentId],
} = Schema.decodeSync(PathDocumentOrderPayload)({
  documentIds: ['20000000-0000-7000-8000-000000000001'],
})

test('saves an interpretation of an edition', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/syllabi/editions/:editionId/interpretations',
        Effect.gen(function* () {
          const req = yield* HttpServerRequest.HttpServerRequest

          expect(yield* Effect.orDie(req.json)).toEqual({ items: [] })

          return HttpServerResponse.jsonUnsafe({
            id: '22000000-0000-7000-8000-000000000001',
            version: 1,
          })
        }),
      ),
    ],
    async ({ httpClient }) => {
      const saved = await runApi(
        saveSyllabusInterpretation({ params: { editionId }, payload: { items: [] } }),
        httpClient,
      )

      expect(saved.version).toBe(1)
    },
  ))

test('looks a citation up', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/syllabi/citations',
        Effect.succeed(
          HttpServerResponse.jsonUnsafe({
            identifier: 'DU/2025/418',
            title: 'Building law',
            document: null,
          }),
        ),
      ),
    ],
    async ({ httpClient }) => {
      const citation = await runApi(
        lookupCitation({ query: { citation: 'Dz.U.25.418' } }),
        httpClient,
      )

      expect(citation.title).toBe('Building law')
    },
  ))

test('asks for an edition to be read', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/syllabi/editions/:editionId/reading',
        Effect.succeed(HttpServerResponse.jsonUnsafe({ stateDate: null, items: [] })),
      ),
    ],
    async ({ httpClient }) => {
      const reading = await runApi(readSyllabusEdition({ params: { editionId } }), httpClient)

      expect(reading.items).toEqual([])
    },
  ))

test('sends the new order of the documents of a path', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'PUT',
        '/api/v1/admin/syllabi/paths/:pathId/order',
        Effect.gen(function* () {
          const req = yield* HttpServerRequest.HttpServerRequest

          expect(yield* Effect.orDie(req.json)).toEqual({ documentIds: [documentId] })

          return HttpServerResponse.empty()
        }),
      ),
    ],
    async ({ httpClient }) => {
      await runApi(
        reorderPathDocuments({ params: { pathId }, payload: { documentIds: [documentId] } }),
        httpClient,
      )
    },
  ))
