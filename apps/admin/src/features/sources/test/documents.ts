import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'

import { sourcePage } from '../utils'

export const documentId = ReferenceDocumentId.make('20000000-0000-7000-8000-000000000001')

export const doc = {
  id: documentId,
  title: 'Prawo budowlane',
  abbreviation: 'PB',
  code: 'prawo-budowlane',
  kind: 'statute',
  description: null,
  eliIdentifier: 'DU/1994/414',
  currentEditionId: null,
}

export const query = sourcePage({})
export const meta = { page: 1, total: 1, limit: query.limit, offset: 0 }
