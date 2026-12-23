import type { DailyPlanSettingsVersion } from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DailyPlanRecord, DailyPlanSettings, NewDailyPlan } from '../../domain/DailyPlan.js'
import type { LearningRoundNumber } from '../../domain/LearningRound.js'

export type DailyPlanKey = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly part: ExamPart
}

export class DailyPlanRepository extends Context.Service<
  DailyPlanRepository,
  {
    readonly findPlan: (
      key: DailyPlanKey,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, InfrastructureError>
    readonly findFirstPlanOfPace: (
      key: DailyPlanKey,
      round: LearningRoundNumber,
      settingsVersion: DailyPlanSettingsVersion,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, InfrastructureError>
    readonly findSettings: (
      key: DailyPlanKey,
    ) => Effect.Effect<Option.Option<DailyPlanSettings>, InfrastructureError>
    readonly createPlan: (
      key: DailyPlanKey,
      plan: NewDailyPlan,
    ) => Effect.Effect<void, InfrastructureError>
    readonly replan: (
      key: DailyPlanKey,
      plan: NewDailyPlan,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addSettings: (
      key: DailyPlanKey,
      settings: DailyPlanSettings,
    ) => Effect.Effect<void, InfrastructureError>
    readonly countAnswer: (
      key: DailyPlanKey,
      studyDay: DateTime.Utc,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, InfrastructureError>
    readonly completeRound: (
      key: DailyPlanKey,
      studyDay: DateTime.Utc,
      completedAt: DateTime.Utc,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, InfrastructureError>
    readonly deletePath: (key: DailyPlanKey) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning/DailyPlanRepository') {}
