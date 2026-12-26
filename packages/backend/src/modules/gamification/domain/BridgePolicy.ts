import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { BridgeCount } from '@inzpro/domain/modules/streak/streak'
import { DateTime } from 'effect'
import { type LearningRoundNumber, studyDayOf } from '~backend/modules/learning/public.js'

import {
  completedRoundBridge,
  missedDayBridge,
  passedMockExamBridge,
  type StreakBridgeEvent,
  type StreakBridgeGrant,
  streakMilestoneBridge,
} from './Streak.js'

export const bridgeLimit = BridgeCount.make(5)

const oneBridge = BridgeCount.make(1)

export const grantedBridges = (bridgeCount: BridgeCount, requested: BridgeCount) =>
  BridgeCount.make(Math.max(0, Math.min(bridgeLimit - bridgeCount, requested)))

export const streakMilestoneBridgeOf = (day: DateTime.Utc): StreakBridgeGrant => ({
  key: `streak:${DateTime.formatIso(day)}`,
  reason: streakMilestoneBridge,
  studyDay: day,
  bridgeCount: oneBridge,
})

export const passedMockExamBridgeOf = (finishedAt: DateTime.Utc): StreakBridgeGrant => {
  const studyDay = studyDayOf(finishedAt).start

  return {
    key: `exam-pass:${DateTime.formatIso(studyDay)}`,
    reason: passedMockExamBridge,
    studyDay,
    bridgeCount: oneBridge,
  }
}

export const completedRoundBridgeOf = (
  pathId: QualificationPathId,
  part: ExamPart,
  round: LearningRoundNumber,
  completedAt: DateTime.Utc,
): StreakBridgeGrant => ({
  key: `round:${pathId}:${part}:${round}`,
  reason: completedRoundBridge,
  studyDay: studyDayOf(completedAt).start,
  bridgeCount: bridgeLimit,
})

export const missedDayBridgeOf = (day: DateTime.Utc): StreakBridgeEvent => ({
  key: `use:${DateTime.formatIso(day)}`,
  reason: missedDayBridge,
  studyDay: day,
  bridgeChange: -1,
})
