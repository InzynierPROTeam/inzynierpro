import { Config, ConfigProvider, Effect } from 'effect'

const defaultPort = 8002

export const serverConfig = Config.all({
  PORT: Config.Port('PORT').pipe(Config.withDefault(defaultPort)),
})

export const readServerEnv = (values: Record<string, string>) =>
  Effect.runSync(serverConfig.parse(ConfigProvider.fromUnknown(values)))
