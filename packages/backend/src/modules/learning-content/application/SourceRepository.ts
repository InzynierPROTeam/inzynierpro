import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EliBuildReport } from '../domain/EliBuildModel.js'
import type { EditionSharing, EditionDetails, EditionOfficialFile } from '../domain/SourceModel.js'
import type { DocumentDetails } from '../domain/SourceModel.js'

export class SourceRepository extends Context.Service<
  SourceRepository,
  {
    readonly updateReport: (
      id: EliBuildId,
      report: EliBuildReport,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lockEdition: (id: DocumentEditionId) => Effect.Effect<void, InfrastructureError>
    readonly clearSections: (id: DocumentEditionId) => Effect.Effect<void, InfrastructureError>
    readonly lockEliIdentifier: (
      identifier: EliIdentifier,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordOfficialFiles: (
      editionId: DocumentEditionId,
      files: ReadonlyArray<EditionOfficialFile>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createEdition: (
      input: EditionDetails & { readonly documentId: ReferenceDocumentId },
    ) => Effect.Effect<{ readonly id: DocumentEditionId }, InfrastructureError>
    readonly editEdition: (
      input: EditionDetails & { readonly id: DocumentEditionId },
    ) => Effect.Effect<void, InfrastructureError>
    readonly share: (
      input: EditionSharing & { readonly id: DocumentEditionId },
    ) => Effect.Effect<void, InfrastructureError>
    readonly create: (
      input: DocumentDetails,
    ) => Effect.Effect<{ readonly id: ReferenceDocumentId }, InfrastructureError>
    readonly edit: (
      input: DocumentDetails & { readonly id: ReferenceDocumentId },
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-content/SourceRepository') {}
