import { parseArgs } from 'node:util'

import { Email } from '@inzpro/domain/common/email'
import { Effect, Schema } from 'effect'

const SeedArguments = Schema.Struct({
  admin: Schema.optional(Schema.Trim.pipe(Schema.decodeTo(Email))),
  demo: Schema.optional(Schema.Trim.pipe(Schema.decodeTo(Email))),
  reset: Schema.optional(Schema.Boolean),
})

export type SeedArguments = typeof SeedArguments.Type

export class InvalidSeedArguments extends Schema.TaggedError<
  InvalidSeedArguments,
  { readonly brand: unique symbol }
>()('InvalidSeedArguments', { message: Schema.String, cause: Schema.Defect() }) {}

const usage = 'Usage: db:seed [--reset] [--admin <email>] [--demo <email>]'

export const readSeedArguments = (args: ReadonlyArray<string>) =>
  Effect.try({
    try: () =>
      parseArgs({
        args: args.filter(argument => argument !== '--'),
        options: {
          admin: { type: 'string' },
          demo: { type: 'string' },
          reset: { type: 'boolean' },
        },
      }).values,
    catch: cause => new InvalidSeedArguments({ message: usage, cause }),
  }).pipe(
    Effect.flatMap(values =>
      Schema.decodeEffect(SeedArguments)(values).pipe(
        Effect.mapError(cause => new InvalidSeedArguments({ message: usage, cause })),
      ),
    ),
  )
