import { fileURLToPath } from 'node:url'

import { Migrator } from 'effect/sql'
import { fromFileSystem } from 'effect/sql/MigratorFileSystem'

export const migrate = Migrator.make({})({
  loader: fromFileSystem(fileURLToPath(new URL('../migrations', import.meta.url))),
})
