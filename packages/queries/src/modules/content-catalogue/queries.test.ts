import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { withHttpServer } from '@inzpro/testing/http'
import { SecureRandom } from 'effect/crypto'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { withQueryClient } from '~queries/test/query-client.js'

import { contentCatalogueKeys } from './keys.js'
import {
  getCatalogueDocumentFragmentQueryOptions,
  getCatalogueDocumentPdfQueryOptions,
  getCatalogueDocumentSectionsQueryOptions,
} from './queries.js'

test('invalidating the documents refreshes the fragment, sections and PDF address a reference reads', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/content/documents/:documentId/fragment',
        HttpServerResponse.jsonUnsafe({
          edition: { id: SecureRandom.uuidV7Unsafe(), label: 'Tekst jednolity' },
          sections: [],
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/content/documents/:documentId/sections',
        HttpServerResponse.jsonUnsafe({
          edition: { id: SecureRandom.uuidV7Unsafe(), label: 'Edition' },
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
        const userId = UserId.make(SecureRandom.uuidV7Unsafe())
        const params = { documentId: ReferenceDocumentId.make(SecureRandom.uuidV7Unsafe()) }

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
