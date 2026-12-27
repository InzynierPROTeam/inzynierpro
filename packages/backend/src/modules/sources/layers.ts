import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { type Effect, Layer } from 'effect'

import { EditionComparisons } from './application/editions/EditionComparisons.js'
import { EditionDiscarding } from './application/editions/EditionDiscarding.js'
import { EditionPublication } from './application/editions/EditionPublication.js'
import { EditionReviews } from './application/editions/EditionReviews.js'
import { EliAmendmentsService } from './application/eli-import/EliAmendmentsService.js'
import { EliBaseTextService } from './application/eli-import/EliBaseTextService.js'
import { EliImportLoading } from './application/eli-import/EliImportLoading.js'
import { EliImportStoring } from './application/eli-import/EliImportStoring.js'
import { ReferenceDocuments } from './application/ReferenceDocuments.js'
import type * as SaveSyllabusInterpretationCommand from './application/syllabi/SaveSyllabusInterpretationCommand.js'
import { SyllabusConfirmation } from './application/syllabi/SyllabusConfirmation.js'
import { SyllabusReviews } from './application/syllabi/SyllabusReviews.js'
import * as AdminSourcesHandlers from './http/AdminSourcesHandlers.js'
import * as SourcePdfHandlers from './http/SourcePdfHandlers.js'
import * as SourcesHandlers from './http/SourcesHandlers.js'
import * as SyllabusHandlers from './http/SyllabusHandlers.js'
import * as FileEliDocumentClient from './infrastructure/integrations/FileEliDocumentClient.js'
import * as FileSyllabusPdfReader from './infrastructure/integrations/FileSyllabusPdfReader.js'
import * as HttpEliClient from './infrastructure/integrations/HttpEliClient.js'
import * as EliBuildQueue from './infrastructure/jobs/EliBuildQueue.js'
import * as SqlEditionRepository from './infrastructure/persistence/SqlEditionRepository.js'
import * as SqlEliBuildReader from './infrastructure/persistence/SqlEliBuildReader.js'
import * as SqlEliBuildRepository from './infrastructure/persistence/SqlEliBuildRepository.js'
import * as SqlPathScopeReader from './infrastructure/persistence/SqlPathScopeReader.js'
import * as SqlPathScopeRepository from './infrastructure/persistence/SqlPathScopeRepository.js'
import * as SqlReferenceDocumentReader from './infrastructure/persistence/SqlReferenceDocumentReader.js'
import * as SqlReferenceDocumentRepository from './infrastructure/persistence/SqlReferenceDocumentRepository.js'
import * as SqlSourceReader from './infrastructure/persistence/SqlSourceReader.js'
import * as SqlSyllabusReader from './infrastructure/persistence/SqlSyllabusReader.js'
import * as SqlSyllabusRepository from './infrastructure/persistence/SqlSyllabusRepository.js'

export const adapters = Layer.mergeAll(
  FileSyllabusPdfReader.layer,
  SqlEditionRepository.layer,
  SqlEliBuildReader.layer,
  SqlEliBuildRepository.layer,
  SqlPathScopeReader.layer,
  SqlPathScopeRepository.layer,
  SqlReferenceDocumentReader.layer,
  SqlReferenceDocumentRepository.layer,
  SqlSourceReader.layer,
  SqlSyllabusReader.layer,
  SqlSyllabusRepository.layer,
)

export const eliClient = HttpEliClient.layer

export const eliDocumentClient = FileEliDocumentClient.layer

export const eliBaseText = Layer.mergeAll(EliBaseTextService.layer, EliAmendmentsService.layer)

export const services = Layer.mergeAll(
  EditionComparisons.layer,
  EditionDiscarding.layer,
  EditionPublication.layer,
  EditionReviews.layer,
  SyllabusConfirmation.layer,
).pipe(Layer.provideMerge(Layer.mergeAll(ReferenceDocuments.layer, SyllabusReviews.layer)))

export const eliBuild = Layer.mergeAll(EliImportLoading.layer, EliImportStoring.layer)

export const queues = EliBuildQueue.layer

export const consumeEliBuilds = <E, R>(
  handle: (build: { readonly id: EliBuildId }) => Effect.Effect<unknown, E, R>,
) => EliBuildQueue.EliBuildQueue.use(queue => queue.process(handle))

export const handlers = <R>(
  syllabusReviewOpening: Effect.Effect<
    SaveSyllabusInterpretationCommand.OpenSyllabusReview,
    never,
    R
  >,
) =>
  Layer.mergeAll(
    AdminSourcesHandlers.layer,
    SourcePdfHandlers.layer,
    SourcesHandlers.layer,
    SyllabusHandlers.layer(syllabusReviewOpening),
  )
