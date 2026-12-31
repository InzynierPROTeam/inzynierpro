import { Schema } from 'effect'
import { ConflictAnnotations, contractError } from '~api-contracts/utils/api-error.js'

export class CompatibilityFlagNotFound extends Schema.TaggedError<
  CompatibilityFlagNotFound,
  { readonly brand: unique symbol }
>()(
  'CompatibilityFlagNotFound',
  contractError('compatibility_flag_not_found', 'This draft no longer awaits a check.'),
  ConflictAnnotations(),
) {}

export class CompatibilityCheckRequired extends Schema.TaggedError<
  CompatibilityCheckRequired,
  { readonly brand: unique symbol }
>()(
  'CompatibilityCheckRequired',
  contractError(
    'compatibility_check_required',
    'A source changed while this draft was proposed. Check what changed first.',
  ),
  ConflictAnnotations(),
) {}

export class ImageDecisionRefused extends Schema.TaggedError<
  ImageDecisionRefused,
  { readonly brand: unique symbol }
>()(
  'ImageDecisionRefused',
  contractError('image_decision_refused', 'Request closed or independent review required.'),
  ConflictAnnotations(),
) {}
