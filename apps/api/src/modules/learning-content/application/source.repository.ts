import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, type Effect } from 'effect'

import type { EditionSharing, EditionDetails, EditionOfficialFile } from '../domain/source.model.js'
import type { DocumentDetails } from '../domain/source.model.js'
import type { LearningContentWriteError } from './errors.js'

export class SourceRepository extends Context.Service<
  SourceRepository,
  {
    readonly lockEliIdentifier: (
      identifier: EliIdentifier,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly recordOfficialFiles: (
      editionId: DocumentEditionId,
      files: ReadonlyArray<EditionOfficialFile>,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly createEdition: (
      input: EditionDetails & { readonly documentId: ReferenceDocumentId },
    ) => Effect.Effect<{ readonly id: DocumentEditionId }, LearningContentWriteError>
    readonly editEdition: (
      input: EditionDetails & { readonly id: DocumentEditionId },
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly share: (
      input: EditionSharing & { readonly id: DocumentEditionId },
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly create: (
      input: DocumentDetails,
    ) => Effect.Effect<{ readonly id: ReferenceDocumentId }, LearningContentWriteError>
    readonly edit: (
      input: DocumentDetails & { readonly id: ReferenceDocumentId },
    ) => Effect.Effect<void, LearningContentWriteError>
  }
>()('api/modules/learning-content/SourceRepository') {}
