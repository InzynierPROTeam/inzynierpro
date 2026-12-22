import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type DocumentEditionId,
  editorialConsolidationText,
  fullContentAvailability,
  metadataOnlyAvailability,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  setCurrentEditionOperation,
  publishEditionOperation,
  publishReviewedEditionOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Context, Effect, Layer, Option } from 'effect'
import type { StaffReadError, StaffWriteError } from '~backend/modules/staff/application/Errors.js'
import type { StaffPermissionMissing } from '~backend/modules/staff/domain/Errors.js'

import { SourceConflict, UnknownReferenceDocument } from '../domain/Errors.js'
import type { EditionDetails, EditionSharing, SourceEdition } from '../domain/SourceModel.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import type { LearningContentReadError, LearningContentWriteError } from './Errors.js'
import { LearningContentRepository } from './LearningContentRepository.js'
import { SourceReader } from './SourceReader.js'
import { SourceRepository } from './SourceRepository.js'

type FileSettings = Pick<EditionDetails, 'availability' | 'pdfAssetId' | 'downloadable'>

type SourceRuleError = SourceConflict | LearningContentReadError

type DraftError = SourceRuleError | LearningContentWriteError | UnknownReferenceDocument

type PublicationError = DraftError | StaffPermissionMissing | StaffReadError | StaffWriteError

type SavedEdition = { readonly id: DocumentEditionId }

export class EditionWriteService extends Context.Service<
  EditionWriteService,
  {
    readonly makeCurrent: (
      actor: UserId,
      id: DocumentEditionId,
    ) => Effect.Effect<Option.Option<DocumentEditionId>, PublicationError>
    readonly requireDraft: (id: DocumentEditionId) => Effect.Effect<SourceEdition, DraftError>
    readonly checkStructure: (
      id: DocumentEditionId,
      availability: EditionSharing['availability'],
    ) => Effect.Effect<void, SourceRuleError>
    readonly checkFile: (settings: FileSettings) => Effect.Effect<void, SourceRuleError>
    readonly publishManual: (
      userId: UserId,
      id: DocumentEditionId,
    ) => Effect.Effect<SavedEdition, PublicationError>
    readonly publishReviewed: (
      userId: UserId,
      id: DocumentEditionId,
    ) => Effect.Effect<SavedEdition, PublicationError>
  }
>()('api/modules/learning-content/EditionWriteService') {
  static readonly layer = Layer.effect(
    EditionWriteService,
    Effect.gen(function* () {
      const sourceRepository = yield* SourceRepository
      const sourceReader = yield* SourceReader
      const learningContentRepository = yield* LearningContentRepository
      const editorialChangeService = yield* EditorialChangeService

      const requireDraft = Effect.fn('EditionWriteService.requireDraft')(function* (
        id: DocumentEditionId,
      ) {
        yield* sourceRepository.lockEdition(id)
        const edition = yield* sourceReader.edition(id)

        if (Option.isNone(edition)) {
          return yield* new UnknownReferenceDocument()
        }

        if (Option.isSome(edition.value.publishedAt)) {
          return yield* new SourceConflict()
        }

        return edition.value
      })

      const checkStructure = Effect.fn('EditionWriteService.checkStructure')(function* (
        id: DocumentEditionId,
        availability: EditionSharing['availability'],
      ) {
        if (availability === fullContentAvailability && !(yield* sourceReader.hasSections(id))) {
          return yield* new SourceConflict()
        }
      })

      const checkFile = Effect.fn('EditionWriteService.checkFile')(function* ({
        availability,
        pdfAssetId,
        downloadable,
      }: FileSettings) {
        if (
          downloadable &&
          (availability === metadataOnlyAvailability || Option.isNone(pdfAssetId))
        ) {
          return yield* new SourceConflict()
        }

        if (Option.isNone(pdfAssetId)) {
          if (availability === pdfOnlyAvailability) {
            return yield* new SourceConflict()
          }

          return
        }

        if (Option.isNone(yield* sourceReader.pdf(pdfAssetId.value))) {
          return yield* new SourceConflict()
        }
      })

      const publish = Effect.fn('EditionWriteService.publish')(function* (
        userId: UserId,
        id: DocumentEditionId,
        fromReview: boolean,
      ) {
        return yield* editorialChangeService.changeSource(
          userId,
          ({ id: resourceId }) => ({
            operation: fromReview ? publishReviewedEditionOperation : publishEditionOperation,
            resourceId,
          }),
          Effect.gen(function* () {
            const edition = yield* requireDraft(id)
            const build = yield* sourceReader.firstEditionBuild(id)

            if (
              Option.isSome(build) !== fromReview ||
              edition.amendingProvisions.length > 0 !==
                (edition.textKind === editorialConsolidationText)
            ) {
              return yield* new SourceConflict()
            }

            yield* checkFile(edition)

            if (yield* sourceReader.hasBuildWarning(id, Option.none())) {
              return yield* new SourceConflict()
            }

            yield* checkStructure(id, edition.availability)
            yield* learningContentRepository.publishEdition(id)

            return { id }
          }),
        )
      })

      return EditionWriteService.of({
        makeCurrent: Effect.fn('EditionWriteService.makeCurrent')(function* (actor, id) {
          return yield* editorialChangeService.changeSource(
            actor,
            () => ({ operation: setCurrentEditionOperation, resourceId: id }),
            Effect.gen(function* () {
              const edition = yield* sourceReader.edition(id)

              if (Option.isNone(edition)) {
                return yield* new UnknownReferenceDocument()
              }

              if (Option.isNone(edition.value.publishedAt)) {
                return yield* new SourceConflict()
              }

              const document = yield* sourceReader.find(edition.value.documentId)

              if (Option.isNone(document)) {
                return yield* new UnknownReferenceDocument()
              }

              const previous = Option.filter(
                document.value.currentEditionId,
                current => current !== id,
              )

              yield* learningContentRepository.makeCurrentEdition(edition.value.documentId, id)

              return previous
            }),
          )
        }),
        requireDraft,
        checkStructure,
        checkFile,
        publishManual: Effect.fn('EditionWriteService.publishManual')((userId, id) =>
          publish(userId, id, false),
        ),
        publishReviewed: Effect.fn('EditionWriteService.publishReviewed')((userId, id) =>
          publish(userId, id, true),
        ),
      })
    }),
  )
}
