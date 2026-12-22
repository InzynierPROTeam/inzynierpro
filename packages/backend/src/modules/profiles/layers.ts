import * as ProfileReaderPostgres from './infrastructure/profile.reader.postgres.js'
import * as ProfileRepositoryAuth from './infrastructure/profile.repository.auth.js'

export const adapters = ProfileReaderPostgres.layer
export const auth = ProfileRepositoryAuth.layer
