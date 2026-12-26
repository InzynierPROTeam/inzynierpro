import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ListExamSessionsQuery from '../application/ListExamSessionsQuery.js'
import { ExamCalendarReader } from '../application/ports/ExamCalendarReader.js'
import * as SharedExamSessionResponseMapper from './SharedExamSessionResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ExamCalendar', handlers =>
  handlers
    .handle('ListExamSessions', ({ query }) =>
      ListExamSessionsQuery.execute({
        specializationId: query.specializationId,
        accessScope: query.accessScope,
        page: query,
      }).pipe(
        Effect.map(page => mapCursorPage(page, SharedExamSessionResponseMapper.toResponse)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('ListDistrictChambers', ({ query }) =>
      ExamCalendarReader.use(reader => reader.districtChambers(query.generalChamberId, query)).pipe(
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    ),
)
