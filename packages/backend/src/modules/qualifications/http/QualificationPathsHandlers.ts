import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { QualificationCatalogueReader } from '../application/ports/QualificationCatalogueReader.js'
import * as SharedSpecializationResponseMapper from './SharedSpecializationResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'QualificationPaths', handlers =>
  handlers
    .handle('ListSpecializations', ({ query }) =>
      QualificationCatalogueReader.use(reader => reader.specializations(query)).pipe(
        Effect.map(page => mapCursorPage(page, SharedSpecializationResponseMapper.toResponse)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('ListQualificationKinds', ({ query }) =>
      QualificationCatalogueReader.use(reader => reader.kinds(query.specializationId, query)).pipe(
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('ListQualificationScopes', ({ query }) =>
      QualificationCatalogueReader.use(reader =>
        reader.scopes(query.specializationId, query.qualificationKindId, query),
      ).pipe(Effect.catchTags({ InvalidCursor: () => invalidCursor })),
    )
    .handle('ResolveQualificationPath', ({ query }) =>
      QualificationCatalogueReader.use(reader => reader.resolve(query)).pipe(
        Effect.map(path => ({ path: Option.getOrNull(path) })),
      ),
    ),
)
