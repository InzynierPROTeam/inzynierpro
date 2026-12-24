import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { Option, Schema } from 'effect'

export type RoundReward = { readonly part: ExamPart; readonly xp: LearningXp }

export type GrantedBadge = { readonly code: BadgeCode; readonly xp: LearningXp }

export type GrantedRewards = {
  readonly roundReward: Option.Option<RoundReward>
  readonly badges: ReadonlyArray<GrantedBadge>
}

export const noRewards: GrantedRewards = { roundReward: Option.none(), badges: [] }

export type ActivityReward = {
  readonly earnedXp: LearningXp
  readonly rewards: GrantedRewards
}

export const EarnedBadge = Schema.Struct({ code: BadgeCode, earnedAt: DateTimeUtc })

export type EarnedBadge = typeof EarnedBadge.Type
