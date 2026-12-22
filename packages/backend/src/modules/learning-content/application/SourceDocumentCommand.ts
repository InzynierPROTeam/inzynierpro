import type { UserId } from '@inzpro/domain/modules/identity/user'
import { readEliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  createDocumentOperation,
  editDocumentOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { SourceConflict, UnknownReferenceDocument } from '../domain/Errors.js'
import type { DocumentDetails } from '../domain/SourceModel.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { SourceReader } from './SourceReader.js'
import { SourceRepository } from './SourceRepository.js'

const normalizeEliIdentifier = (identifier: DocumentDetails['eliIdentifier']) =>
  Option.map(identifier, value => Option.getOrElse(readEliIdentifier(value), () => value))

const checkEliIdentity = Effect.fn('LearningContent.checkEliIdentity')(function* (
  identifier: DocumentDetails['eliIdentifier'],
  current: Option.Option<ReferenceDocumentId>,
) {
  const canonical = Option.flatMap(identifier, readEliIdentifier)

  if (Option.isNone(canonical)) {
    return
  }

  yield* (yield* SourceRepository).lockEliIdentifier(canonical.value)
  const existing = yield* (yield* SourceReader).byEliIdentifier(canonical.value)

  if (Option.exists(existing, document => !Option.contains(current, document.id))) {
    return yield* new SourceConflict()
  }
})

export const createDocument = Effect.fn('LearningContent.createDocument')(function* (
  userId: UserId,
  input: DocumentDetails,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: createDocumentOperation, resourceId }),
      Effect.gen(function* () {
        if (Option.isSome(yield* (yield* SourceReader).byCode(input.code))) {
          return yield* new SourceConflict()
        }

        yield* checkEliIdentity(input.eliIdentifier, Option.none())

        return yield* (yield* SourceRepository).create({
          ...input,
          eliIdentifier: normalizeEliIdentifier(input.eliIdentifier),
        })
      }),
    ),
  )
})

export const editDocument = Effect.fn('LearningContent.editDocument')(function* (
  userId: UserId,
  id: ReferenceDocumentId,
  input: DocumentDetails,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: editDocumentOperation, resourceId }),
      Effect.gen(function* () {
        const sourceReader = yield* SourceReader

        if (Option.isNone(yield* sourceReader.find(id))) {
          return yield* new UnknownReferenceDocument()
        }

        const existing = yield* sourceReader.byCode(input.code)

        if (Option.isSome(existing) && existing.value.id !== id) {
          return yield* new SourceConflict()
        }

        yield* checkEliIdentity(input.eliIdentifier, Option.some(id))
        yield* (yield* SourceRepository).edit({
          ...input,
          id,
          eliIdentifier: normalizeEliIdentifier(input.eliIdentifier),
        })

        return { id }
      }),
    ),
  )
})
