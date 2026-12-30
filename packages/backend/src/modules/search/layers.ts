import { Layer } from 'effect'

import { SearchIndex } from './application/SearchIndex.js'
import * as SqlSearchIndexRepository from './infrastructure/persistence/SqlSearchIndexRepository.js'

export const adapters = SearchIndex.layer.pipe(Layer.provide(SqlSearchIndexRepository.layer))
