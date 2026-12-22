import * as ProfileReaderPostgres from './infrastructure/SqlProfileReader.js'
import * as ProfileRepositoryAuth from './infrastructure/AuthProfileRepository.js'

export const adapters = ProfileReaderPostgres.layer
export const auth = ProfileRepositoryAuth.layer
