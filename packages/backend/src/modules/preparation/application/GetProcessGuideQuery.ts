import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'

import type { ProcessGuide } from '../domain/ProcessGuide.js'
import * as ProcessGuidePolicy from '../domain/ProcessGuidePolicy.js'
import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Preparation.GetProcessGuideQuery.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  const officialProcess = yield* OfficialProcess

  const { goal, districtChamber, generalChamberId } = yield* preparationAccess.require(
    userId,
    pathId,
  )

  const districtChamberId = Option.map(districtChamber, chamber => chamber.id)

  const schedule = yield* officialProcess.scheduleFor(
    generalChamberId,
    goal.examSessionId,
    districtChamberId,
  )

  return {
    ...ProcessGuidePolicy.buildProcessGuide({
      schedule,
      writtenExam: { writtenAt: goal.writtenAt, isConfirmed: goal.sessionIsConfirmed },
      oralExamDate: goal.oralExamDate,
      districtChamberId,
      now: yield* DateTime.now,
    }),
    examSession: {
      id: goal.examSessionId,
      name: goal.sessionName,
      writtenAt: goal.writtenAt,
      isConfirmed: goal.sessionIsConfirmed,
    },
    districtChamber,
  } satisfies ProcessGuide
})
