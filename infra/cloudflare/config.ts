import { Config, ConfigProvider, Data, Effect } from 'effect'

export const stagingStage = 'staging'
export const productionStage = 'prod'

const httpsProtocol = 'https:'
const rootPath = '/'

class InvalidDeploymentConfig extends Data.TaggedError('InvalidDeploymentConfig')<{
  message: string
}> {}

export const readDeploymentConfig = (values: NodeJS.ProcessEnv) =>
  Effect.gen(function* () {
    const config = yield* Config.all({
      accountId: Config.NonEmptyString('CLOUDFLARE_ACCOUNT_ID'),
      platform: Config.URL('VITE_APP_BASE_URL'),
      admin: Config.URL('VITE_ADMIN_BASE_URL'),
      api: Config.URL('VITE_API_URL'),
      website: Config.URL('VITE_MAIN_PAGE_BASE_URL'),
      cookiesDomain: Config.NonEmptyString('COOKIES_DOMAIN'),
    }).parse(ConfigProvider.fromUnknown(values))

    if (!/^[a-f0-9]{32}$/.test(config.accountId)) {
      return yield* new InvalidDeploymentConfig({
        message: 'CLOUDFLARE_ACCOUNT_ID must be a 32-character account ID',
      })
    }

    for (const url of [config.platform, config.admin, config.api, config.website]) {
      if (
        url.protocol !== httpsProtocol ||
        url.username ||
        url.password ||
        url.port ||
        url.pathname !== rootPath ||
        url.search ||
        url.hash
      ) {
        return yield* new InvalidDeploymentConfig({
          message: 'Deployment URLs must be HTTPS origins',
        })
      }
    }

    const cookiesDomain = config.cookiesDomain.replace(/^\./, '')

    const sessionOrigins = [config.platform, config.admin, config.api]

    if (
      cookiesDomain.split('.').length < 2 ||
      sessionOrigins.some(url => url.hostname.split('.').slice(1).join('.') !== cookiesDomain) ||
      new Set(sessionOrigins.map(url => url.origin)).size !== sessionOrigins.length
    ) {
      return yield* new InvalidDeploymentConfig({
        message: 'API, platform and admin must be distinct siblings under COOKIES_DOMAIN',
      })
    }

    return config
  })
