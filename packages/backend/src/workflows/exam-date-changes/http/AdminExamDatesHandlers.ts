import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ChamberRecordNotFound } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as EditExamSessionCommand from '../application/EditExamSessionCommand.js'
import * as ExamSessionRequestMapper from './ExamSessionRequestMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminExamDates', handlers =>
  handlers.handle('EditExamSession', ({ params, payload }) =>
    CurrentUser.pipe(
      Effect.flatMap(user =>
        EditExamSessionCommand.execute({
          actorId: user.id,
          sessionId: params.sessionId,
          entry: ExamSessionRequestMapper.examSessionEntry(payload),
        }),
      ),
      Effect.catchTags({
        StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
      }),
    ),
  ),
)
