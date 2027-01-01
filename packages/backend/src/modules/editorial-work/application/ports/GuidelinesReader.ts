import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { GuidelinesVersion, GuidelinesVersionSummary } from '../../domain/GuidelinesVersion.js'

export class GuidelinesReader extends Context.Service<
  GuidelinesReader,
  {
    readonly findPage: (
      kind: GuidelinesKind,
      page: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<GuidelinesVersionSummary>, InfrastructureError>
    readonly findLatest: (
      kind: GuidelinesKind,
    ) => Effect.Effect<Option.Option<GuidelinesVersion>, InfrastructureError>
    readonly find: (key: {
      readonly kind: GuidelinesKind
      readonly number: GuidelinesVersionNumber
    }) => Effect.Effect<Option.Option<GuidelinesVersion>, InfrastructureError>
  }
>()('backend/editorial-work/GuidelinesReader') {}
