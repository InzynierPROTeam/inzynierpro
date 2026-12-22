import * as ProfileRepositoryAuth from './infrastructure/AuthProfileRepository.js'
import * as ProfileReaderPostgres from './infrastructure/SqlProfileReader.js'

export const adapters = ProfileReaderPostgres.layer
export const auth = ProfileRepositoryAuth.layer
