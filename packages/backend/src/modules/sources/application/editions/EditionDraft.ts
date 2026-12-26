import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as EditionRules from '../../domain/editions/EditionRules.js'
import { SourceConflict } from '../../domain/SourceErrors.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

export const lockDraft = Effect.fnUntraced(function* (id: DocumentEditionId) {
  const editionRepository = yield* EditionRepository
  const referenceDocuments = yield* ReferenceDocuments

  yield* editionRepository.lockEdition(id)

  return yield* EditionRules.requireDraft(yield* referenceDocuments.requireEdition(id))
})

export const requireFileIn = Effect.fnUntraced(function* (
  storedFiles: typeof StoredFiles.Service,
  settings: EditionRules.FileSettings,
) {
  yield* EditionRules.requireConsistentFile(settings)

  if (
    Option.isSome(settings.pdfAssetId) &&
    Option.isNone(yield* storedFiles.pdf(settings.pdfAssetId.value))
  ) {
    return yield* new SourceConflict()
  }
})

export const requireFile = Effect.fnUntraced(function* (settings: EditionRules.FileSettings) {
  return yield* requireFileIn(yield* StoredFiles, settings)
})
