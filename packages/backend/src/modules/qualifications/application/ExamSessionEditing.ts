import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ExamSessionEntry } from '../domain/ManagedChambers.js'
import * as WrittenDatePolicy from '../domain/WrittenDatePolicy.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

export class ExamSessionEditing extends Context.Service<
  ExamSessionEditing,
  {
    readonly edit: (
      sessionId: ExamSessionId,
      entry: ExamSessionEntry,
    ) => Effect.Effect<
      { readonly announcesWrittenDate: boolean },
      ChamberRecordNotFound | InfrastructureError
    >
  }
>()('backend/qualifications/ExamSessionEditing') {
  static readonly layer = Layer.effect(
    ExamSessionEditing,
    Effect.gen(function* () {
      const chamberDirectoryRepository = yield* ChamberDirectoryRepository

      return ExamSessionEditing.of({
        edit: Effect.fn('Qualifications.ExamSessionEditing.edit')(function* (sessionId, entry) {
          const current = yield* chamberDirectoryRepository.lockSession(sessionId)

          if (Option.isNone(current)) {
            return yield* new ChamberRecordNotFound()
          }

          yield* chamberDirectoryRepository.saveSession(sessionId, entry, yield* DateTime.now)

          return {
            announcesWrittenDate: WrittenDatePolicy.announcesWrittenDate(current.value, entry),
          }
        }),
      })
    }),
  )
}
