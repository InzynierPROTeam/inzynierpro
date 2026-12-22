import { Api } from '@inzpro/api-contracts/api'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { limitByClient, publicReadLimit } from '~backend/runtime/http/RateLimit.js'

import { failQualificationPathsRead } from './Errors.js'
import { toSpecializationDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(Api, 'QualificationPaths', handlers =>
  handlers
    .handle('ListSpecializations', ({ query }) =>
      limitByClient(publicReadLimit).pipe(
        Effect.andThen(QualificationPathsReader.use(reader => reader.specializations(query))),
        Effect.map(page => mapCursorPage(page, toSpecializationDto)),
        Effect.catchTags({
          QualificationPathsReadError: failQualificationPathsRead,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('ListQualificationKinds', ({ query }) =>
      limitByClient(publicReadLimit).pipe(
        Effect.andThen(
          QualificationPathsReader.use(reader => reader.kinds(query.specializationId, query)),
        ),
        Effect.catchTags({
          QualificationPathsReadError: failQualificationPathsRead,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('ListQualificationScopes', ({ query }) =>
      limitByClient(publicReadLimit).pipe(
        Effect.andThen(
          QualificationPathsReader.use(reader =>
            reader.scopes(query.specializationId, query.qualificationKindId, query),
          ),
        ),
        Effect.catchTags({
          QualificationPathsReadError: failQualificationPathsRead,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('ResolveQualificationPath', ({ query }) =>
      limitByClient(publicReadLimit).pipe(
        Effect.andThen(QualificationPathsReader.use(reader => reader.resolve(query))),
        Effect.map(path => ({ path: Option.getOrNull(path) })),
        Effect.catchTags({ QualificationPathsReadError: failQualificationPathsRead }),
      ),
    ),
)
