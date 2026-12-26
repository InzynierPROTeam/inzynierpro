import type { DraftReference } from '@inzpro/api-contracts/modules/learning-content/requests'
import { Option } from 'effect'

export const toDraftReferences = (references: ReadonlyArray<DraftReference>) =>
  references.map(reference => ({
    ...reference,
    address: Option.fromNullOr(reference.address),
    page: Option.fromNullOr(reference.page),
  }))
