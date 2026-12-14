import * as Cloudflare from '@alchemy.run/cloudflare'
import * as Alchemy from 'alchemy'
import { Effect } from 'effect'

import { productionStage, readDeploymentConfig, stagingStage } from './config.ts'
import { existingStateOnly } from './state.ts'

const config = Effect.runSync(readDeploymentConfig(process.env))
const stage = process.env.ALCHEMY_STAGE

if (stage !== stagingStage && stage !== productionStage) {
  throw new Error('An explicit staging or prod stage is required')
}

export default Alchemy.Stack(
  'inzpro-platform',
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state({ accountId: config.accountId, workerName: 'inzpro-state' }).pipe(
      existingStateOnly,
    ),
  },
  Effect.gen(function* () {
    if ((yield* Alchemy.Stage) !== stage) {
      return yield* Effect.die(new Error('CLI stage must match ALCHEMY_STAGE'))
    }

    const platform = yield* Cloudflare.Worker('Platform', {
      name: `inzpro-platform-${stage}`,
      main: './apps/platform/dist/server/index.js',
      bundle: false,
      assets: { directory: './apps/platform/dist/client', notFoundHandling: 'none' },
      compatibility: { date: '2025-09-25', flags: ['nodejs_compat'] },
      domain: config.platform.hostname,
      workersDev: { enabled: false, previewsEnabled: false },
      observability: { enabled: true },
    })

    const admin = yield* Cloudflare.Worker('Admin', {
      name: `inzpro-admin-${stage}`,
      assets: {
        directory: './apps/admin/dist/client',
        notFoundHandling: 'single-page-application',
      },
      compatibility: { date: '2025-09-25' },
      domain: config.admin.hostname,
      workersDev: { enabled: false, previewsEnabled: false },
    })

    return { url: platform.url, adminUrl: admin.url }
  }),
)
