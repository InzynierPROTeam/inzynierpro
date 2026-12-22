import { config } from 'dotenv'
import { ConfigProvider, Effect } from 'effect'

const testEnvironment = 'test'

if (process.env.NODE_ENV !== testEnvironment) {
  config({ quiet: true })
}

// EXTERNAL: ConfigProvider.fromEnv() snapshots process.env; defer it until dotenv loading has completed.
export const layer = ConfigProvider.layer(Effect.sync(() => ConfigProvider.fromEnv()))
