import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Effect, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as EditionRules from '../../domain/editions/EditionRules.js'
import { SourceConflict, UnitRelocationRecorded } from '../../domain/SourceErrors.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'

export const lockDraft = Effect.fnUntraced(function* (id: DocumentEditionId) {
  const editionRepository = yield* EditionRepository
  const referenceDocuments = yield* ReferenceDocuments

  yield* editionRepository.lockEdition(id)

  return yield* EditionRules.requireDraft(yield* referenceDocuments.requireEdition(id))
})

export const requireRelocationSources = Effect.fnUntraced(function* (
  id: DocumentEditionId,
  kept: ReadonlyArray<{ readonly address: DocumentSectionAddress }>,
) {
  const sourceReader = yield* SourceReader
  const addresses = new Set(kept.map(row => row.address))

  if ((yield* sourceReader.relocationSources(id)).some(source => !addresses.has(source))) {
    return yield* new UnitRelocationRecorded()
  }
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
