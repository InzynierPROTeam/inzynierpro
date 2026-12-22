import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { toSpecializationDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'QualificationPaths', handlers =>
  handlers
    .handle('ListSpecializations', ({ query }) =>
      QualificationPathsReader.use(reader => reader.specializations(query)).pipe(
        Effect.map(page => mapCursorPage(page, toSpecializationDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('ListQualificationKinds', ({ query }) =>
      QualificationPathsReader.use(reader => reader.kinds(query.specializationId, query)).pipe(
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('ListQualificationScopes', ({ query }) =>
      QualificationPathsReader.use(reader =>
        reader.scopes(query.specializationId, query.qualificationKindId, query),
      ).pipe(Effect.catchTags({ InvalidCursor: () => invalidCursor })),
    )
    .handle('ResolveQualificationPath', ({ query }) =>
      QualificationPathsReader.use(reader => reader.resolve(query)).pipe(
        Effect.map(path => ({ path: Option.getOrNull(path) })),
      ),
    ),
)
