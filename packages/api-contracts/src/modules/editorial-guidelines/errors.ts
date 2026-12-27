import { Schema } from 'effect'
import {
  ConflictAnnotations,
  contractError,
  NotFoundAnnotations,
} from '~api-contracts/utils/api-error.js'

export class GuidelinesVersionNotFound extends Schema.TaggedError<
  GuidelinesVersionNotFound,
  { readonly brand: unique symbol }
>()(
  'GuidelinesVersionNotFound',
  contractError('guidelines_version_not_found', 'This version of the guidelines does not exist.'),
  NotFoundAnnotations(),
) {}

export class GuidelinesChanged extends Schema.TaggedError<
  GuidelinesChanged,
  { readonly brand: unique symbol }
>()(
  'GuidelinesChanged',
  contractError('guidelines_changed', 'A newer version of the guidelines has been saved.'),
  ConflictAnnotations(),
) {}
