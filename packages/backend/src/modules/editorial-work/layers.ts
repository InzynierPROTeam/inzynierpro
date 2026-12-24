import { Layer } from 'effect'

import { EditionReviewItems } from './application/EditionReviewItems.js'
import { EditionReviewWork } from './application/EditionReviewWork.js'
import { ReferenceCheckRecords } from './application/ReferenceCheckRecords.js'
import { ReferenceChecks } from './application/ReferenceChecks.js'
import { WorkIntake } from './application/WorkIntake.js'
import { WorkItems } from './application/WorkItems.js'
import { WorkItemSources } from './application/WorkItemSources.js'
import * as WorkItemHandlers from './http/WorkItemHandlers.js'
import * as SqlReferenceCheckReader from './infrastructure/persistence/SqlReferenceCheckReader.js'
import * as SqlReferenceCheckRepository from './infrastructure/persistence/SqlReferenceCheckRepository.js'
import * as SqlWorkItemReader from './infrastructure/persistence/SqlWorkItemReader.js'
import * as SqlWorkItemRepository from './infrastructure/persistence/SqlWorkItemRepository.js'

export const adapters = Layer.mergeAll(
  SqlReferenceCheckReader.layer,
  SqlReferenceCheckRepository.layer,
  SqlWorkItemReader.layer,
  SqlWorkItemRepository.layer,
)

export const services = Layer.mergeAll(
  EditionReviewItems.layer,
  EditionReviewWork.layer,
  ReferenceCheckRecords.layer,
  ReferenceChecks.layer,
  WorkIntake.layer,
  WorkItemSources.layer,
).pipe(Layer.provideMerge(WorkItems.layer))

export const handlers = WorkItemHandlers.layer
