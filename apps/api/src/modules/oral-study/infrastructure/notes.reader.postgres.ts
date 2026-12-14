import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { toStudyReadError } from '~api/modules/oral-study/application/errors.js'
import type { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'

import { makeNoteStatements } from './notes.statements.postgres.js'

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
    }, toStudyReadError),
  } satisfies NotesReader
})
