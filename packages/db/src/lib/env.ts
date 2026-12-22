import { config } from 'dotenv'
import { Config, Schema } from 'effect'

const testEnvironment = 'test'

if (process.env.NODE_ENV !== testEnvironment) {
  config({ quiet: true })
}

export const env = Config.all({
  DATABASE_URL: Config.schema(Schema.RedactedFromValue(Schema.NonEmptyString), 'DATABASE_URL'),
})
