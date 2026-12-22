import {
  GoalConflict,
  InvalidPathConfiguration,
  PathAccessDenied,
  PathLimitReached,
} from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect } from 'effect'

export const pathAccessDenied = Effect.fail(new PathAccessDenied())

export const pathLimitReached = Effect.fail(new PathLimitReached())

export const invalidPathConfiguration = Effect.fail(new InvalidPathConfiguration())

export const goalConflict = Effect.fail(new GoalConflict())

export const districtChamberUnavailable = Effect.fail(
  new InvalidPathConfiguration({ message: 'This district chamber is unavailable for the path.' }),
)
