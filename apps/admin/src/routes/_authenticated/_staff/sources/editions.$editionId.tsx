import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { getEditionQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { apiHttpClient } from '~admin/lib/api-client'

export const Route = createFileRoute('/_authenticated/_staff/sources/editions/$editionId')({
  params: {
    parse: params => ({ editionId: Schema.decodeSync(DocumentEditionId)(params.editionId) }),
  },
  loader: ({ context: { queryClient, session }, params }) => {
    void queryClient
      .query(getEditionQueryOptions(apiHttpClient, session.user.id, { params }))
      .catch(constVoid)
  },
})
