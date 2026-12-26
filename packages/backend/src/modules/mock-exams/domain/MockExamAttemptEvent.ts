import type { MockExamEndReason } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Data, type DateTime } from 'effect'

export type AttemptEvent = Data.TaggedEnum<{
  AttemptPaused: { readonly pausedAt: DateTime.Utc }
  AttemptResumed: { readonly resumedAt: DateTime.Utc }
  AttemptFinished: { readonly finishedAt: DateTime.Utc; readonly endReason: MockExamEndReason }
  AttemptAbandoned: { readonly abandonedAt: DateTime.Utc }
}>

export const AttemptEvent = Data.taggedEnum<AttemptEvent>()

export type TransitionEvent = Exclude<AttemptEvent, { readonly _tag: 'AttemptFinished' }>
