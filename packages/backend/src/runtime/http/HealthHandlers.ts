import { Context, Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { developmentRelease } from '~backend/runtime/config/Environment.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { WorkerReleases } from '~backend/runtime/worker/WorkerReleases.js'

export const ServedRelease = Context.Reference<string>('backend/runtime/http/ServedRelease', {
  defaultValue: () => developmentRelease,
})

export const layer = HttpApiBuilder.group(ServerApi, 'HealthCheck', handlers =>
  Effect.map(ServedRelease, release =>
    handlers
      .handle('CheckHealth', () => Effect.succeed({ status: 'ok' } as const))
      .handle('CheckWorker', () =>
        WorkerReleases.use(workerReleases => workerReleases.isReported(release)).pipe(
          Effect.map(reported => ({ status: reported ? 'ok' : 'unavailable' }) as const),
        ),
      ),
  ),
)
