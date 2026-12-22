import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { buildProcessGuide } from '~backend/modules/qualification-process/domain/ProcessGuideRules.js'
import type { ProcessGuide } from '~backend/modules/qualification-process/domain/ProcessStageModel.js'

import { ProcessScheduleReader } from './ProcessScheduleReader.js'

export const getProcessGuide = Effect.fn('QualificationProcess.getProcessGuide')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const assignment = yield* requirePathAccess(userId, pathId)
  const processScheduleReader = yield* ProcessScheduleReader
  const districtChamberId = Option.map(assignment.districtChamber, chamber => chamber.id)

  const schedule = yield* processScheduleReader.schedule(
    assignment.generalChamberId,
    assignment.goal.examSessionId,
    districtChamberId,
  )

  const now = yield* DateTime.now

  const guide = buildProcessGuide({
    schedule,
    writtenExam: {
      writtenAt: assignment.goal.writtenAt,
      isConfirmed: assignment.goal.sessionIsConfirmed,
    },
    oralExamDate: assignment.goal.oralExamDate,
    districtChamberId,
    now,
  })

  const processGuide: ProcessGuide = {
    ...guide,
    examSession: {
      id: assignment.goal.examSessionId,
      name: assignment.goal.sessionName,
      writtenAt: assignment.goal.writtenAt,
      isConfirmed: assignment.goal.sessionIsConfirmed,
    },
    districtChamber: assignment.districtChamber,
  }

  return processGuide
})
