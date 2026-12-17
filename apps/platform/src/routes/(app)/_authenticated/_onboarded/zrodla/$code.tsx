import {
  fullContentAvailability,
  editorialConsolidationText,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  documentPdfQueryOptions,
  documentQuestionCountsQueryOptions,
  documentSectionsQueryOptions,
  referenceDocumentQueryOptions,
} from '@inzpro/queries/modules/learning-content/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { ReferenceDocumentPage } from '~platform/features/sources/ReferenceDocumentPage'
import { ReferenceDocumentSearch } from '~platform/features/sources/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/zrodla/$code')({
  params: {
    parse: params => ({ code: Schema.decodeSync(ReferenceDocumentCode)(params.code) }),
  },
  validateSearch: Schema.toStandardSchemaV1(ReferenceDocumentSearch),
  loaderDeps: ({ search }) => ({ editionId: search.wydanie }),
  loader: ({ context: { queryClient, session, selectedPath }, params, deps }) => {
    const req = { params: { qualificationPathId: selectedPath.id, code: params.code } }
    const editionReq = { ...req, query: deps.editionId ? { editionId: deps.editionId } : {} }

    void queryClient
      .query(referenceDocumentQueryOptions(apiHttpClient, session.user.id, editionReq))
      .then(({ document }) => {
        if (document.edition.availability === fullContentAvailability) {
          return Promise.all([
            queryClient.query(
              documentSectionsQueryOptions(apiHttpClient, session.user.id, editionReq),
            ),
            queryClient.query(
              documentQuestionCountsQueryOptions(apiHttpClient, session.user.id, editionReq),
            ),
          ]).then(constVoid)
        }

        if (
          document.edition.availability === pdfOnlyAvailability &&
          document.edition.textKind !== editorialConsolidationText
        ) {
          return queryClient
            .query(documentPdfQueryOptions(apiHttpClient, session.user.id, editionReq))
            .then(constVoid)
        }

        return undefined
      })
      .catch(constVoid)
  },
  staticData: { backLabel: 'Dokument' },
  component: ReferenceDocumentPage,
  head: () => ({ meta: seo({ title: 'Dokument źródłowy' }) }),
})
