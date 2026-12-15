import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  createDocumentOperation,
  editDocumentOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'

import { SourceConflict, UnknownReferenceDocument } from '../domain/errors.js'
import type { DocumentDetails } from '../domain/source.model.js'
import { changeSource } from './content-editing.transaction.js'
import { SourceReader } from './source.reader.js'
import { SourceRepository } from './source.repository.js'

export const createDocument = Effect.fn('LearningContent.createDocument')(function* (
  userId: UserId,
  input: DocumentDetails,
) {
  return yield* changeSource(
    userId,
    ({ id: resourceId }) => ({ operation: createDocumentOperation, resourceId }),
    Effect.gen(function* () {
      if (Option.isSome(yield* (yield* SourceReader).byCode(input.code))) {
        return yield* new SourceConflict()
      }

      return yield* (yield* SourceRepository).create(input)
    }),
  )
})

export const editDocument = Effect.fn('LearningContent.editDocument')(function* (
  userId: UserId,
  id: ReferenceDocumentId,
  input: DocumentDetails,
) {
  return yield* changeSource(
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

      yield* (yield* SourceRepository).edit({ ...input, id })

      return { id }
    }),
  )
})
