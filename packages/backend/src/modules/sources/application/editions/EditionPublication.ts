import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  publishEditionOperation,
  publishReviewedEditionOperation,
  setCurrentEditionOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Context, Effect, Layer, Option } from 'effect'
import { StaffChanges, type StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as EditionRules from '../../domain/EditionRules.js'
import { ReferenceDocumentNotFound, SourceConflict } from '../../domain/SourceErrors.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

type PublicationError =
  | InfrastructureError
  | ReferenceDocumentNotFound
  | SourceConflict
  | StaffPermissionMissing

export class EditionPublication extends Context.Service<
  EditionPublication,
  {
    readonly publish: (
      actorId: UserId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<{ readonly id: DocumentEditionId }, PublicationError>
    readonly publishReviewed: (
      actorId: UserId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<{ readonly id: DocumentEditionId }, PublicationError>
    readonly makeCurrent: (
      actorId: UserId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<Option.Option<DocumentEditionId>, PublicationError>
  }
>()('backend/sources/EditionPublication') {
  static readonly layer = Layer.effect(
    EditionPublication,
    Effect.gen(function* () {
      const staffChanges = yield* StaffChanges
      const editionRepository = yield* EditionRepository
      const eliBuildReader = yield* EliBuildReader
      const sourceReader = yield* SourceReader
      const storedFiles = yield* StoredFiles
      const referenceDocuments = yield* ReferenceDocuments

      const publishAs = Effect.fnUntraced(function* (
        actorId: UserId,
        id: DocumentEditionId,
        fromReview: boolean,
      ) {
        return yield* staffChanges.perform(
          actorId,
          sourcesManagePermission,
          Effect.gen(function* () {
            yield* editionRepository.lockEdition(id)

            const edition = yield* EditionRules.requireDraft(
              yield* referenceDocuments.requireEdition(id),
            )

            yield* EditionRules.requirePublishable(edition, {
              fromReview,
              builtFromEli: Option.isSome(yield* eliBuildReader.firstEditionBuild(id)),
              hasOpenWarning: yield* eliBuildReader.hasOpenWarning(id, Option.none()),
              structured: yield* sourceReader.hasSections(id),
            })
            yield* EditionRules.requireConsistentFile(edition)

            if (
              Option.isSome(edition.pdfAssetId) &&
              Option.isNone(yield* storedFiles.pdf(edition.pdfAssetId.value))
            ) {
              return yield* new SourceConflict()
            }

            yield* editionRepository.publish(id)

            return { id }
          }),
          ({ id: resourceId }) => ({
            operation: fromReview ? publishReviewedEditionOperation : publishEditionOperation,
            resourceId,
          }),
        )
      })

      return EditionPublication.of({
        publish: Effect.fn('EditionPublication.publish')(function* (actorId, id) {
          return yield* publishAs(actorId, id, false)
        }),
        publishReviewed: Effect.fn('EditionPublication.publishReviewed')(function* (actorId, id) {
          return yield* publishAs(actorId, id, true)
        }),
        makeCurrent: Effect.fn('EditionPublication.makeCurrent')(function* (actorId, id) {
          return yield* staffChanges.perform(
            actorId,
            sourcesManagePermission,
            Effect.gen(function* () {
              const edition = yield* referenceDocuments.requireEdition(id)

              if (Option.isNone(edition.publishedAt)) {
                return yield* new SourceConflict()
              }

              const document = yield* sourceReader.find(edition.documentId)

              if (Option.isNone(document)) {
                return yield* new ReferenceDocumentNotFound()
              }

              const previous = Option.filter(
                document.value.currentEditionId,
                current => current !== id,
              )

              yield* editionRepository.makeCurrent(edition.documentId, id)

              return previous
            }),
            () => ({ operation: setCurrentEditionOperation, resourceId: id }),
          )
        }),
      })
    }),
  )
}
