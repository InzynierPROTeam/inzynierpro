import type { NoReferenceImpactPayload } from '@inzpro/api-contracts/modules/work-items/requests'
import { Option } from 'effect'

export const toFragmentVersionPair = (
  fragment: (typeof NoReferenceImpactPayload.Type)['fragment'],
) => ({
  beforeAddress: Option.fromNullishOr(fragment.beforeAddress),
  afterAddress: Option.fromNullishOr(fragment.afterAddress),
})
