import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DocumentSection } from '../../domain/ReferenceDocumentModel.js'
import type {
  EditionDetails,
  EditionOfficialFile,
  EditionRelocation,
  EditionSharing,
} from '../../domain/SourceModel.js'

export type PositionedSection = DocumentSection & { readonly position: SectionPosition }

type Write = Effect.Effect<void, InfrastructureError>

export class EditionRepository extends Context.Service<
  EditionRepository,
  {
    readonly lockEdition: (id: DocumentEditionId) => Write
    readonly create: (
      input: EditionDetails & { readonly documentId: ReferenceDocumentId },
    ) => Effect.Effect<{ readonly id: DocumentEditionId }, InfrastructureError>
    readonly edit: (input: EditionDetails & { readonly id: DocumentEditionId }) => Write
    readonly share: (input: EditionSharing & { readonly id: DocumentEditionId }) => Write
    readonly publish: (id: DocumentEditionId) => Write
    readonly remove: (id: DocumentEditionId) => Write
    readonly makeCurrent: (documentId: ReferenceDocumentId, id: DocumentEditionId) => Write
    readonly replaceSections: (
      id: DocumentEditionId,
      sections: ReadonlyArray<PositionedSection>,
    ) => Write
    readonly recordOfficialFiles: (
      id: DocumentEditionId,
      files: ReadonlyArray<EditionOfficialFile>,
    ) => Write
    readonly addRelocation: (
      id: DocumentEditionId,
      fromEditionId: DocumentEditionId,
      relocation: EditionRelocation,
    ) => Write
    readonly retargetRelocation: (id: DocumentEditionId, relocation: EditionRelocation) => Write
    readonly removeRelocation: (id: DocumentEditionId, fromAddress: DocumentSectionAddress) => Write
  }
>()('backend/sources/EditionRepository') {}
