import { DateTime, Option } from 'effect'

import type { StageDateValues } from './ManagedProcess.js'

const sameInstant = Option.makeEquivalence(DateTime.Equivalence)

export const changesStageDate = (before: StageDateValues, after: StageDateValues) =>
  !DateTime.Equivalence(before.startsAt, after.startsAt) ||
  !sameInstant(before.endsAt, after.endsAt) ||
  before.isConfirmed !== after.isConfirmed
