import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { Schema } from 'effect'
import {
  contractError,
  ForbiddenAnnotations,
  ConflictAnnotations,
  BadRequestAnnotations,
} from '~api-contracts/utils/api-error.js'

export class PathAccessDenied extends Schema.TaggedError<
  PathAccessDenied,
  { readonly brand: unique symbol }
>()(
  'PathAccessDenied',
  contractError('path_access_denied', 'Your active path does not include this material.'),
  ForbiddenAnnotations(),
) {}

export class InvalidPathConfiguration extends Schema.TaggedError<
  InvalidPathConfiguration,
  { readonly brand: unique symbol }
>()(
  'InvalidPathConfiguration',
  contractError(
    'invalid_path_configuration',
    'This configuration is unavailable. Review your choices.',
  ),
  BadRequestAnnotations(),
) {}

export class GoalConflict extends Schema.TaggedError<
  GoalConflict,
  { readonly brand: unique symbol }
>()(
  'GoalConflict',
  contractError('goal_conflict', 'Your goal changed elsewhere. Reload before saving.'),
  ConflictAnnotations(),
) {}

export class PathLimitReached extends Schema.TaggedError<
  PathLimitReached,
  { readonly brand: unique symbol }
>()(
  'PathLimitReached',
  contractError(
    'path_limit_reached',
    `You can have at most ${maxUserQualificationPaths} qualification paths, including archived paths.`,
  ),
  ConflictAnnotations(),
) {}
