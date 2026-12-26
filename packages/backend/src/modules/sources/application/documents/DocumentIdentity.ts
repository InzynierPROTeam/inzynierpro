import { readEliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'

import { SourceConflict } from '../../domain/SourceErrors.js'
import type { DocumentDetails } from '../../domain/SourceModel.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'

export const requireUniqueCode = Effect.fnUntraced(function* (
  code: ReferenceDocumentCode,
  current: Option.Option<ReferenceDocumentId>,
) {
  const sourceReader = yield* SourceReader
  const existing = yield* sourceReader.byCode(code)

  if (Option.exists(existing, document => !Option.contains(current, document.id))) {
    return yield* new SourceConflict()
  }
})

export const claimEliIdentity = Effect.fnUntraced(function* (
  input: DocumentDetails,
  current: Option.Option<ReferenceDocumentId>,
) {
  const canonical = Option.flatMap(input.eliIdentifier, readEliIdentifier)

  if (Option.isNone(canonical)) {
    return input
  }

  const referenceDocumentRepository = yield* ReferenceDocumentRepository
  const sourceReader = yield* SourceReader

  yield* referenceDocumentRepository.lockEliIdentifier(canonical.value)

  const existing = yield* sourceReader.byEliIdentifier(canonical.value)

  if (Option.exists(existing, document => !Option.contains(current, document.id))) {
    return yield* new SourceConflict()
  }

  return { ...input, eliIdentifier: canonical }
})
