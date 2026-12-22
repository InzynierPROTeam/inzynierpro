import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { ExamCalendarReader } from '~backend/modules/exam-calendar/application/ExamCalendarReader.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { limitByClient, publicReadLimit } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { toExamSessionOptionDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ExamCalendar', handlers =>
  handlers
    .handle('ListExamSessions', ({ query }) =>
      limitByClient(publicReadLimit).pipe(
        Effect.andThen(
          ExamCalendarReader.use(reader =>
            reader.sessions(query.specializationId, query.accessScope, query),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toExamSessionOptionDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('ListDistrictChambers', ({ query }) =>
      limitByClient(publicReadLimit).pipe(
        Effect.andThen(
          ExamCalendarReader.use(reader => reader.districtChambers(query.generalChamberId, query)),
        ),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    ),
)
