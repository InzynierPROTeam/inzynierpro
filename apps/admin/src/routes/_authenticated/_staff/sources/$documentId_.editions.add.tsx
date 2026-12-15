import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { seo } from '~admin/config/app'
import { NewEditionPage } from '~admin/features/sources/NewEditionPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/sources/$documentId_/editions/add')({
  params: {
    parse: params => ({ documentId: Schema.decodeSync(ReferenceDocumentId)(params.documentId) }),
  },
  head: () => ({ meta: seo({ title: m['sources.addEdition']() }) }),
  component: NewEditionPage,
})
