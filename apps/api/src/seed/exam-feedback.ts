import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export const seedDemoWrittenExamFeedback = Effect.fn('Seed.seedDemoWrittenExamFeedback')(function* (
  userId: UserId,
  context: { readonly writtenPath: string; readonly examSession: string },
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO exam_feedback (user_id,qualification_path_id,exam_session_id,exam_part,declared_result,difficulty,usefulness)
 VALUES (${userId},${context.writtenPath},${context.examSession},'written','pending',4,5)
 ON CONFLICT (user_id,qualification_path_id,exam_session_id,exam_part) DO NOTHING`
})
