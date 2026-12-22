import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import type { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeNoteStatements } from './NotesStatements.js'

type NotesReader = Pick<OralStudyReader['Service'], 'questionNotes'>

export const oralNotesReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeNoteStatements(sql)

  return {
    questionNotes: Effect.fn('OralStudyReader.questionNotes')(function* (
      userId,
      pathId,
      categoryId,
      request,
    ) {
      const page = yield* statements.paginateNotes({ userId, pathId, categoryId }, request)

      return mapCursorPage(page, row => ({
        questionId: row.questionId,
        isWithdrawn: row.isWithdrawn,
        body: row.body,
        category: { id: row.categoryId, name: row.categoryName },
        isFavorite: row.isFavorite,
        note: {
          text: row.noteText,
          updatedAt: row.noteUpdatedAt,
          refersToEarlierWording: row.noteRefersToEarlierWording,
        },
      }))
    }, InfrastructureError.wrap('OralStudyReader')),
  } satisfies NotesReader
})
