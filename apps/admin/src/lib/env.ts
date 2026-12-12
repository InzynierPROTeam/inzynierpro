import { Config, ConfigProvider, Effect } from 'effect'

export const clientConfig = Config.all({
  VITE_API_URL: Config.URL('VITE_API_URL'),
  VITE_APP_BASE_URL: Config.URL('VITE_APP_BASE_URL'),
})

export const readClientEnv = (values: Record<string, string | undefined>) =>
  Effect.runSync(clientConfig.parse(ConfigProvider.fromUnknown(values)))

export const env = readClientEnv(import.meta.env)
