import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { type CursorPageRequest, mapCursorPage } from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeNoteStatements } from './NotesStatements.js'

export const writtenNotesReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeNoteStatements(sql)

  return {
    questionNotes: Effect.fn('StudyReader.questionNotes')(function* (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      request: CursorPageRequest,
    ) {
      const page = yield* statements.paginateNotes({ userId, pathId, documentId }, request)

      return mapCursorPage(page, row => ({
        questionId: row.questionId,
        isWithdrawn: row.isWithdrawn,
        body: row.body,
        document: {
          id: row.documentId,
          abbreviation: row.documentAbbreviation,
          title: row.documentTitle,
        },
        isFavorite: row.isFavorite,
        note: {
          text: row.noteText,
          updatedAt: row.noteUpdatedAt,
          refersToEarlierWording: row.noteRefersToEarlierWording,
        },
      }))
    }, InfrastructureError.wrap('StudyReader')),
  }
})
