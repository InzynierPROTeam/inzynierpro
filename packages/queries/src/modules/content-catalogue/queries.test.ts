import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { withHttpServer } from '@inzpro/testing/http'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { contentCatalogueKeys } from './keys.js'
import {
  getCatalogueDocumentFragmentQueryOptions,
  getCatalogueDocumentPdfQueryOptions,
  getCatalogueDocumentSectionsQueryOptions,
  listQuestionPathChangesQueryOptions,
} from './queries.js'

test('invalidating a question refreshes its reads and leaves other questions', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/written-questions/:questionId/path-changes',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { total: 0, page: 1, limit: 20, offset: 0 },
        }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const userId = UserId.make(crypto.randomUUID())

        const changes = () =>
          listQuestionPathChangesQueryOptions(httpClient, userId, {
            params: { questionId: WrittenQuestionId.make(crypto.randomUUID()) },
            query: {},
          })

        const edited = changes()
        const other = changes()

        await client.query(edited)
        await client.query(other)
        await client.invalidateQueries({
          queryKey: contentCatalogueKeys.question(userId, edited.queryKey[4]),
        })

        expect(client.getQueryState(edited.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(other.queryKey)?.isInvalidated).toBe(false)
      }),
  ))

test('invalidating the documents refreshes the fragment, sections and PDF address a reference reads', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/content/documents/:documentId/fragment',
        HttpServerResponse.jsonUnsafe({
          edition: { id: crypto.randomUUID(), label: 'Tekst jednolity' },
          sections: [],
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/content/documents/:documentId/sections',
        HttpServerResponse.jsonUnsafe({
          edition: { id: crypto.randomUUID(), label: 'Edition' },
          sections: [],
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/content/documents/:documentId/pdf',
        HttpServerResponse.jsonUnsafe({ url: 'https://files.example.com/document.pdf' }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const userId = UserId.make(crypto.randomUUID())
        const params = { documentId: ReferenceDocumentId.make(crypto.randomUUID()) }

        const fragment = getCatalogueDocumentFragmentQueryOptions(httpClient, userId, {
          params,
          query: { address: DocumentSectionAddress.make('art:18') },
        })

        const sections = getCatalogueDocumentSectionsQueryOptions(httpClient, userId, { params })
        const pdf = getCatalogueDocumentPdfQueryOptions(httpClient, userId, { params })

        await client.query(fragment)
        await client.query(sections)
        await client.query(pdf)
        await client.invalidateQueries({ queryKey: contentCatalogueKeys.documents(userId) })

        expect(client.getQueryState(fragment.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(sections.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(pdf.queryKey)?.isInvalidated).toBe(true)
      }),
  ))
