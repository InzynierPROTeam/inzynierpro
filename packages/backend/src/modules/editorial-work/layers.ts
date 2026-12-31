import { Layer } from 'effect'
import { McpServer } from 'effect/ai'

import { CandidateConversions } from './application/CandidateConversions.js'
import { CandidateEditingService } from './application/CandidateEditingService.js'
import { CandidateIntakeService } from './application/CandidateIntakeService.js'
import { CandidateSourcesService } from './application/CandidateSourcesService.js'
import { GuidelinesVersions } from './application/guidelines/GuidelinesVersions.js'
import { ReferenceCheckRecords } from './application/ReferenceCheckRecords.js'
import { ReferenceChecks } from './application/ReferenceChecks.js'
import { ChamberDataWork } from './application/work-items/ChamberDataWork.js'
import { ChamberProposalWork } from './application/work-items/ChamberProposalWork.js'
import { EditionReviewItems } from './application/work-items/EditionReviewItems.js'
import { EditionReviewWork } from './application/work-items/EditionReviewWork.js'
import { ProposalWork } from './application/work-items/ProposalWork.js'
import { SyllabusReviewItems } from './application/work-items/SyllabusReviewItems.js'
import { SyllabusReviewWork } from './application/work-items/SyllabusReviewWork.js'
import { WorkIntake } from './application/work-items/WorkIntake.js'
import { WorkItemDescriptions } from './application/work-items/WorkItemDescriptions.js'
import { WorkItemSources } from './application/work-items/WorkItemSources.js'
import { WorkItems } from './application/WorkItems.js'
import * as CandidateHandlers from './http/CandidateHandlers.js'
import * as GuidelinesHandlers from './http/GuidelinesHandlers.js'
import * as WorkItemHandlers from './http/WorkItemHandlers.js'
import * as CandidateExpiryQueue from './infrastructure/jobs/CandidateExpiryQueue.js'
import * as SqlCandidateReader from './infrastructure/persistence/SqlCandidateReader.js'
import * as SqlCandidateRepository from './infrastructure/persistence/SqlCandidateRepository.js'
import * as SqlChamberDataCheckReader from './infrastructure/persistence/SqlChamberDataCheckReader.js'
import * as SqlChamberDataCheckRepository from './infrastructure/persistence/SqlChamberDataCheckRepository.js'
import * as SqlGuidelinesReader from './infrastructure/persistence/SqlGuidelinesReader.js'
import * as SqlGuidelinesRepository from './infrastructure/persistence/SqlGuidelinesRepository.js'
import * as SqlReferenceCheckReader from './infrastructure/persistence/SqlReferenceCheckReader.js'
import * as SqlReferenceCheckRepository from './infrastructure/persistence/SqlReferenceCheckRepository.js'
import * as SqlWorkItemReader from './infrastructure/persistence/SqlWorkItemReader.js'
import * as SqlWorkItemRepository from './infrastructure/persistence/SqlWorkItemRepository.js'
import * as CandidateExpiryHandler from './jobs/CandidateExpiryHandler.js'
import { CandidateToolkit } from './mcp/CandidateToolkit.js'
import * as CandidateTools from './mcp/CandidateTools.js'
import { GuidelinesToolkit } from './mcp/GuidelinesToolkit.js'
import * as GuidelinesTools from './mcp/GuidelinesTools.js'
import { OralCategoryToolkit } from './mcp/OralCategoryToolkit.js'
import * as OralCategoryTools from './mcp/OralCategoryTools.js'

export const queues = CandidateExpiryQueue.layer
export const scheduleCandidateExpiries = CandidateExpiryQueue.scheduleExpiries

export const consumeCandidateExpiries = CandidateExpiryQueue.CandidateExpiryQueue.use(queue =>
  queue.process(CandidateExpiryHandler.handle),
)

export const adapters = Layer.mergeAll(
  SqlChamberDataCheckReader.layer,
  SqlChamberDataCheckRepository.layer,
  SqlGuidelinesReader.layer,
  SqlCandidateReader.layer,
  SqlCandidateRepository.layer,
  SqlGuidelinesRepository.layer,
  SqlReferenceCheckReader.layer,
  SqlReferenceCheckRepository.layer,
  SqlWorkItemReader.layer,
  SqlWorkItemRepository.layer,
)

export const services = Layer.mergeAll(
  CandidateSourcesService.layer,
  CandidateConversions.layer,
  CandidateEditingService.layer,
  CandidateIntakeService.layer,
  ChamberDataWork.layer,
  ChamberProposalWork.layer,
  EditionReviewItems.layer,
  EditionReviewWork.layer,
  SyllabusReviewItems.layer,
  SyllabusReviewWork.layer,
  ReferenceCheckRecords.layer,
  ReferenceChecks.layer,
  WorkIntake.layer,
  GuidelinesVersions.layer,
  ProposalWork.layer,
  WorkItemSources.layer,
  WorkItemDescriptions.layer,
).pipe(Layer.provideMerge(WorkItems.layer))

export const handlers = Layer.mergeAll(
  CandidateHandlers.layer,
  WorkItemHandlers.layer,
  GuidelinesHandlers.layer,
)

export const mcpTools = Layer.mergeAll(
  McpServer.toolkit(OralCategoryToolkit).pipe(Layer.provide(OralCategoryTools.layer)),
  McpServer.toolkit(CandidateToolkit).pipe(Layer.provide(CandidateTools.layer)),
  McpServer.toolkit(GuidelinesToolkit).pipe(Layer.provide(GuidelinesTools.layer)),
)
