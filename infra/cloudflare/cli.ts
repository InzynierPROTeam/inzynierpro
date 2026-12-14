import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

import { Effect } from 'effect'

import { productionStage, readDeploymentConfig, stagingStage } from './config.ts'

const [command, stage, ...extra] = process.argv.slice(2)

const validateCommand = 'validate'
const validateArtifactCommand = 'validate-artifact'
const buildCommand = 'build'
const buildAdminCommand = 'build-admin'
const deployCommand = 'deploy'
const bootstrapCommand = 'bootstrap'

const commands = [
  validateCommand,
  validateArtifactCommand,
  buildCommand,
  buildAdminCommand,
  deployCommand,
  bootstrapCommand,
]

if (
  !commands.includes(command ?? '') ||
  (stage !== stagingStage && stage !== productionStage) ||
  extra.length > 0
) {
  console.error(`Usage: pnpm cloudflare <${commands.join('|')}> <staging|prod>`)
  process.exit(1)
}

const config = Effect.runSync(
  readDeploymentConfig(process.env).pipe(
    Effect.match({
      onFailure: () => {
        console.error('Invalid deployment configuration. See infra/cloudflare/README.md.')
        process.exit(1)
      },
      onSuccess: value => value,
    }),
  ),
)

const run = (args: string[], env: NodeJS.ProcessEnv = {}) => {
  const result = spawnSync('pnpm', args, {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      VITE_IS_DEV: 'false',
      VITE_GOOGLE_TAG_MANAGER_ID: process.env.VITE_GOOGLE_TAG_MANAGER_ID ?? '',
      VITE_META_PIXEL_ID: process.env.VITE_META_PIXEL_ID ?? '',
      ALCHEMY_STAGE: stage,
      CI: command === bootstrapCommand ? 'false' : 'true',
      ...env,
    },
  })

  if (result.error || result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

if (command === validateCommand) {
  console.log(`Configuration valid for ${stage}`)
} else if (command === bootstrapCommand) {
  if (process.env.CI) {
    console.error('State bootstrap must run separately from CI.')
    process.exit(1)
  }

  run([
    'exec',
    'alchemy',
    'state',
    'bootstrap',
    '--backend',
    'cloudflare',
    '--name',
    'inzpro-state',
  ])
} else {
  const revision =
    process.env.GITHUB_SHA ??
    spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim()

  if (!/^[a-f0-9]{40}$/.test(revision)) {
    console.error('A full commit SHA is required for the frontend artifacts.')
    process.exit(1)
  }

  const release = { revision, stage, accountId: config.accountId }

  const platform = {
    name: 'Platform',
    manifestPath: 'apps/platform/dist/release.json',
    requiredPaths: ['apps/platform/dist/server/index.js', 'apps/platform/dist/client'],
    manifest: JSON.stringify({
      ...release,
      platform: config.platform.origin,
      api: config.api.origin,
      website: config.website.origin,
      cookiesDomain: config.cookiesDomain,
      gtm: process.env.VITE_GOOGLE_TAG_MANAGER_ID ?? '',
      pixel: process.env.VITE_META_PIXEL_ID ?? '',
    }),
  }

  const admin = {
    name: 'Admin',
    manifestPath: 'apps/admin/dist/release.json',
    requiredPaths: ['apps/admin/dist/client/index.html', 'apps/admin/dist/client/assets'],
    manifest: JSON.stringify({ ...release, admin: config.admin.origin, api: config.api.origin }),
  }

  if (command === buildCommand) {
    run(['exec', 'turbo', 'build', '--filter=@inzpro/platform...'])
    writeFileSync(platform.manifestPath, platform.manifest)
  } else if (command === buildAdminCommand) {
    run(['exec', 'turbo', 'build', '--filter=@inzpro/admin...'], {
      VITE_APP_BASE_URL: config.admin.origin,
    })
    writeFileSync(admin.manifestPath, admin.manifest)
  } else {
    for (const { name, manifestPath, requiredPaths, manifest } of [platform, admin]) {
      const matches = Effect.runSync(
        Effect.try(() => readFileSync(manifestPath, 'utf8')).pipe(
          Effect.match({ onFailure: () => false, onSuccess: contents => contents === manifest }),
        ),
      )

      if (!matches || !requiredPaths.every(path => existsSync(path))) {
        console.error(
          `${name} artifact missing or does not match this revision, stage and configuration; build it first.`,
        )
        process.exit(1)
      }
    }
  }

  if (command === deployCommand) {
    run([
      'exec',
      'alchemy',
      'deploy',
      '--config',
      'infra/cloudflare/alchemy.run.ts',
      '--stage',
      stage,
      '--yes',
    ])
  }
}
