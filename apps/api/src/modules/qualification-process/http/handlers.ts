import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'
import { PreparationReaderLive } from '~api/modules/preparation/infrastructure/preparation.reader.postgres.js'
import { getProcessGuide } from '~api/modules/qualification-process/application/process-guide.query.js'
import { ProcessScheduleReaderLive } from '~api/modules/qualification-process/infrastructure/process-schedule.reader.postgres.js'

import { failQualificationProcessRead } from './errors.js'
import { processGuideContents, toProcessGuideDto } from './mappers.js'

const signedProcessGuideDto = withContentAssetAddresses(processGuideContents, toProcessGuideDto)

export const QualificationProcessLive = HttpApiBuilder.group(
  Api,
  'QualificationProcess',
  handlers =>
    handlers.handle('GetProcessGuide', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => getProcessGuide(user.id, params.qualificationPathId)),
        ),
        Effect.flatMap(signedProcessGuideDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          QualificationProcessReadError: failQualificationProcessRead,
          PathPermissionDenied: () => pathAccessDenied,
        }),
      ),
    ),
)

export const QualificationProcessRequestServices = Layer.mergeAll(
  ContentAssetReaderLive,
  PreparationReaderLive,
  ProcessScheduleReaderLive,
)
