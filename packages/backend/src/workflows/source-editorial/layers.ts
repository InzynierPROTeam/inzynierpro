import { Layer } from 'effect'
import { SyllabusReviewWork } from '~backend/modules/editorial-work/public.js'

import * as SourceEditorialHandlers from './http/SourceEditorialHandlers.js'
import * as WorkReviewHandlers from './http/WorkReviewHandlers.js'
import * as SqlSyllabusImpactReader from './infrastructure/persistence/SqlSyllabusImpactReader.js'
import * as EliBuildHandler from './jobs/EliBuildHandler.js'

export const adapters = SqlSyllabusImpactReader.layer

export const handlers = Layer.mergeAll(SourceEditorialHandlers.layer, WorkReviewHandlers.layer)

export const handleEliBuild = EliBuildHandler.handle

export const syllabusReviewOpening = SyllabusReviewWork.useSync(
  syllabusReviewWork => syllabusReviewWork.register,
)
