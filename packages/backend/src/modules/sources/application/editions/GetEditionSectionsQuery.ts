import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { inDocumentOrder } from '../../domain/DocumentSectionRules.js'
import { openWarnings } from '../../domain/editions/BuildWarningRules.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
}

export const execute = Effect.fn('Sources.GetEditionSectionsQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const referenceDocuments = yield* ReferenceDocuments
  const edition = yield* referenceDocuments.requireEdition(input.editionId)
  const sourceReader = yield* SourceReader
  const referenceDocumentReader = yield* ReferenceDocumentReader
  const eliBuildReader = yield* EliBuildReader

  const [sections, previous, warnings, relocations] = yield* Effect.all(
    [
      referenceDocumentReader.siblingOrderedEditionSections(input.editionId),
      sourceReader.previousStructuredEdition(
        edition.documentId,
        edition.effectiveFrom,
        Option.some(input.editionId),
      ),
      eliBuildReader.editionWarnings(input.editionId),
      sourceReader.comparisonRelocations(input.editionId),
    ],
    { concurrency: 'unbounded' },
  )

  return {
    sections: inDocumentOrder(sections),
    previousEditionId: Option.map(previous, row => row.id),
    relocations,
    warnings: openWarnings(warnings),
  }
})
