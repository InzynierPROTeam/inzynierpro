import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  type quizCheckXpReason,
  writtenAnswerXpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { LearningRewardsService } from '~backend/modules/learning-xp/application/AwardXpService.js'
import { fixedWallClockLayer } from '~backend/testing/Clock.js'
import { technicalPathA } from '~backend/testing/legacy/Preparation.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import { addExamSession } from '~backend/testing/QualificationFixtures.js'

export const createFixtureExamSession = () =>
  runFixture(
    addExamSession({
      generalChamberId: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
      name: 'Test-only ranking session',
      writtenAt: DateTime.makeUnsafe('2026-01-10T08:00:00.000Z'),
      oralPlanningAt: DateTime.makeUnsafe('2026-01-20T08:00:00.000Z'),
      selectionClosesAt: DateTime.makeUnsafe('2026-01-20T08:00:00.000Z'),
      isConfirmed: true,
    }),
  )

export type FixtureXpAward = {
  readonly reason?: typeof writtenAnswerXpReason | typeof quizCheckXpReason
  readonly userId: UserId
  readonly examSessionId: string
  readonly amount: number
  readonly awardedAt: string
}

const fixtureAward = ({
  reason = writtenAnswerXpReason,
  userId,
  examSessionId,
  amount,
  awardedAt,
}: FixtureXpAward) =>
  Effect.gen(function* () {
    const learningRewardsService = yield* LearningRewardsService

    return yield* learningRewardsService.awardXp({
      reason,
      userId,
      pathId: yield* Schema.decodeEffect(QualificationPathId)(technicalPathA),
      examSessionId: yield* Schema.decodeEffect(ExamSessionId)(examSessionId),
      amount: LearningXp.make(amount),
      awardKey: `fixture:${SecureRandom.uuidV7Unsafe()}`,
      awardedAt: DateTime.makeUnsafe(awardedAt),
    })
  }).pipe(Effect.provide(fixedWallClockLayer(DateTime.makeUnsafe(awardedAt))))

export const awardFixtureXp = (awards: ReadonlyArray<FixtureXpAward>) =>
  runFixture(Effect.forEach(awards, fixtureAward))
