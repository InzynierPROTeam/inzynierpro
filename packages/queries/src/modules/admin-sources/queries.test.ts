import { PageNumber, PageLimit } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { adminSourcesKeys } from './keys.js'
import {
  listDocumentsQueryOptions,
  listRelocationsQueryOptions,
  getEliBuildQueryOptions,
  getDocumentQueryOptions,
  getEditionQueryOptions,
  getEditionSectionsQueryOptions,
} from './queries.js'
import { listEditionsQueryOptions } from './queries.js'

const user = UserId.make('10000000-0000-7000-8000-000000000001')
const other = UserId.make('10000000-0000-7000-8000-000000000002')
const first = ReferenceDocumentId.make('20000000-0000-7000-8000-000000000001')
const second = ReferenceDocumentId.make('20000000-0000-7000-8000-000000000002')

test('edition pages are independent across documents and accounts', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/sources/documents/:documentId/editions',
        Effect.gen(function* () {
          const req = yield* HttpServerRequest.HttpServerRequest
          const page = Number(new URL(req.url, 'http://localhost').searchParams.get('page'))

          return HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { page, total: 2, limit: 1, offset: page - 1 },
          })
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const options = (id: UserId, documentId: ReferenceDocumentId, page: number) =>
          listEditionsQueryOptions(httpClient, id, {
            params: { documentId },
            query: { page: PageNumber.make(page), limit: PageLimit.make(1) },
          })

        const initial = options(user, first, 1)
        const next = options(user, first, 2)
        expect((await client.query(initial)).meta.page).toBe(1)
        expect((await client.query(next)).meta.page).toBe(2)
        expect(client.getQueryData(initial.queryKey)).toMatchObject({ meta: { page: 1 } })
        expect(client.getQueryData(options(user, second, 1).queryKey)).toBeUndefined()
        const independent = options(other, first, 1)
        expect(client.getQueryData(independent.queryKey)).toBeUndefined()
        await client.query(independent)
        await client.invalidateQueries({ queryKey: adminSourcesKeys.account(user) })
        expect(client.getQueryState(next.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(independent.queryKey)?.isInvalidated).toBe(false)
      }),
  ))

test('document lists, details and edition structure keep separate cache entries', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/sources/documents',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { page: 1, limit: 20, total: 0, offset: 0 },
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/sources/documents/:documentId',
        HttpServerResponse.jsonUnsafe({
          id: first,
          kind: 'statute',
          title: 'Prawo budowlane',
          code: 'pb',
          abbreviation: 'PB',
          description: null,
          eliIdentifier: null,
          currentEditionId: null,
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/sources/editions/:editionId',
        HttpServerResponse.jsonUnsafe({
          id: '21000000-0000-7000-8000-000000000001',
          documentId: first,
          label: 'Projekt',
          textKind: 'original',
          availability: 'metadata_only',
          downloadable: false,
          externalUrl: 'https://example.org/',
          effectiveFrom: '2025-01-01T00:00:00.000Z',
          baseText: null,
          stateDate: null,
          amendingProvisions: [],
          pdfAssetId: null,
          reviewBuildId: null,
          pdf: null,
          publishedAt: null,
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/sources/editions/:editionId/relocations',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { page: 1, total: 0, limit: 10, offset: 0 },
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/sources/editions/:editionId/sections',
        HttpServerResponse.jsonUnsafe({
          sections: [],
          previousEditionId: null,
          warnings: [],
          relocations: [],
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const params = { editionId: DocumentEditionId.make('21000000-0000-7000-8000-000000000001') }
        const list = listDocumentsQueryOptions(httpClient, user, { query: {} })

        const document = getDocumentQueryOptions(httpClient, user, {
          params: { documentId: first },
        })

        const edition = getEditionQueryOptions(httpClient, user, { params })
        const sections = getEditionSectionsQueryOptions(httpClient, user, { params })
        await client.query(list)
        await client.query(document)
        await client.query(edition)
        await client.query(sections)

        const moves = (id: UserId, page: number) =>
          listRelocationsQueryOptions(httpClient, id, {
            params,
            query: { page: PageNumber.make(page) },
          })

        await client.query(moves(user, 1))
        expect(client.getQueryData(moves(user, 1).queryKey)).toMatchObject({ data: [] })
        expect(client.getQueryData(moves(other, 1).queryKey)).toBeUndefined()
        expect(client.getQueryData(moves(user, 2).queryKey)).toBeUndefined()
        expect(client.getQueryData(list.queryKey)).toMatchObject({ data: [] })
        expect(client.getQueryData(document.queryKey)).toMatchObject({ id: first })
        expect(client.getQueryData(edition.queryKey)).toMatchObject({ id: params.editionId })
        expect(client.getQueryData(sections.queryKey)).toEqual({
          sections: [],
          previousEditionId: null,
          warnings: [],
          relocations: [],
        })
      }),
  ))

test('ELI build progress has a cache entry for the selected build and account', () => {
  const buildId = EliBuildId.make('21000000-0000-7000-8000-000000000001')
  const otherBuildId = EliBuildId.make('21000000-0000-7000-8000-000000000002')
  const result = { id: buildId, identifier: 'DU/2024/725', status: 'queued' }

  return withHttpServer(
    [
      HttpRouter.route(
        'GET',
        `/api/v1/admin/sources/eli-builds/${buildId}`,
        HttpServerResponse.jsonUnsafe(result),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const options = getEliBuildQueryOptions(httpClient, user, { params: { buildId } })
        const anotherAccount = getEliBuildQueryOptions(httpClient, other, { params: { buildId } })

        const anotherBuild = getEliBuildQueryOptions(httpClient, user, {
          params: { buildId: otherBuildId },
        })

        expect(await client.query(options)).toEqual(result)
        expect(client.getQueryData(anotherAccount.queryKey)).toBeUndefined()
        expect(client.getQueryData(anotherBuild.queryKey)).toBeUndefined()
      }),
  )
})
