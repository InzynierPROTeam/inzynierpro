import { UserQualificationChecklistId } from '@inzpro/domain/modules/qualification-process/checklist'
import { DateTime, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { QualificationProcessWriteError } from '~api/modules/qualification-process/application/errors.js'
import { QualificationChecklistRepository } from '~api/modules/qualification-process/application/qualification-checklist.repository.js'

export const QualificationChecklistRepositoryLive = Layer.effect(
  QualificationChecklistRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return QualificationChecklistRepository.of({
      createChecklist: Effect.fn('QualificationChecklistRepository.createChecklist')(
        function* (userId, pathId, checklist) {
          const id = UserQualificationChecklistId.make(crypto.randomUUID())
          const createdAt = DateTime.formatIso(checklist.createdAt)
          yield* sql`INSERT INTO user_qualification_checklists (id,user_id,qualification_path_id,sequence,exam_session_id,created_at) VALUES (${id},${userId},${pathId},${checklist.sequence},${checklist.examSessionId},${createdAt})`

          return { id, ...checklist }
        },
        Effect.mapError(cause => new QualificationProcessWriteError({ cause })),
      ),
      recordMark: Effect.fn('QualificationChecklistRepository.recordMark')(
        function* (userId, pathId, mark) {
          const changedAt = DateTime.formatIso(mark.changedAt)
          yield* sql`INSERT INTO user_qualification_checklist_marks (checklist_id,user_id,qualification_path_id,item_id,is_ticked,changed_at) VALUES (${mark.checklistId},${userId},${pathId},${mark.itemId},${mark.isTicked},${changedAt})`
        },
        Effect.mapError(cause => new QualificationProcessWriteError({ cause })),
      ),
      resetPath: Effect.fn('QualificationChecklistRepository.resetPath')(
        function* (userId, pathId) {
          yield* sql`DELETE FROM user_qualification_checklist_marks WHERE user_id=${userId} AND qualification_path_id=${pathId}`
          yield* sql`DELETE FROM user_qualification_checklists WHERE user_id=${userId} AND qualification_path_id=${pathId}`
        },
        Effect.mapError(cause => new QualificationProcessWriteError({ cause })),
      ),
    })
  }),
)
