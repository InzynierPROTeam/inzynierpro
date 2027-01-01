import { Layer } from 'effect'

import { ContentProposalLookup } from './application/ContentProposalLookup.js'
import { ContentProposals } from './application/ContentProposals.js'
import { DocumentQuestionPaths } from './application/DocumentQuestionPaths.js'
import { DraftReviewService } from './application/DraftReviewService.js'
import { EditorialQuestions } from './application/EditorialQuestions.js'
import { KnowledgeCheckDrafts } from './application/knowledge-check/KnowledgeCheckDrafts.js'
import { OralCategoryTree } from './application/oral/OralCategoryTree.js'
import { OralQuestionDrafts } from './application/oral/OralQuestionDrafts.js'
import { RegionalLinks } from './application/oral/RegionalLinks.js'
import { PublishedQuestionRevisions } from './application/PublishedQuestionRevisions.js'
import { QuestionReferencesService } from './application/QuestionReferencesService.js'
import { WrittenQuestionDrafts } from './application/written/WrittenQuestionDrafts.js'
import * as AdminOralCategoriesHandlers from './http/AdminOralCategoriesHandlers.js'
import * as ContentAssetsHandlers from './http/ContentAssetsHandlers.js'
import * as KnowledgeCheckDraftsHandlers from './http/KnowledgeCheckDraftsHandlers.js'
import * as LinkedQuestionsHandlers from './http/LinkedQuestionsHandlers.js'
import * as OralQuestionEditingHandlers from './http/OralQuestionEditingHandlers.js'
import * as WrittenQuestionEditingHandlers from './http/WrittenQuestionEditingHandlers.js'
import * as SqlOralCategoryReader from './infrastructure/persistence/oral/SqlOralCategoryReader.js'
import * as SqlOralCategoryRepository from './infrastructure/persistence/oral/SqlOralCategoryRepository.js'
import * as SqlOralQuestionRepository from './infrastructure/persistence/oral/SqlOralQuestionRepository.js'
import * as SqlOralQuestionStructureRepository from './infrastructure/persistence/oral/SqlOralQuestionStructureRepository.js'
import * as SqlContentProposalReader from './infrastructure/persistence/SqlContentProposalReader.js'
import * as SqlContentProposalRepository from './infrastructure/persistence/SqlContentProposalRepository.js'
import * as SqlDraftReviewRepository from './infrastructure/persistence/SqlDraftReviewRepository.js'
import * as SqlEditorialReader from './infrastructure/persistence/SqlEditorialReader.js'
import * as SqlKnowledgeCheckRepository from './infrastructure/persistence/SqlKnowledgeCheckRepository.js'
import * as SqlLinkedQuestionReader from './infrastructure/persistence/SqlLinkedQuestionReader.js'
import * as SqlQuestionReferenceReader from './infrastructure/persistence/SqlQuestionReferenceReader.js'
import * as SqlQuestionRevisionReader from './infrastructure/persistence/SqlQuestionRevisionReader.js'
import * as SqlWrittenQuestionRepository from './infrastructure/persistence/SqlWrittenQuestionRepository.js'

export const adapters = Layer.mergeAll(
  SqlDraftReviewRepository.layer,
  SqlContentProposalReader.layer,
  SqlContentProposalRepository.layer,
  SqlEditorialReader.layer,
  SqlKnowledgeCheckRepository.layer,
  SqlLinkedQuestionReader.layer,
  SqlOralCategoryReader.layer,
  SqlOralCategoryRepository.layer,
  SqlOralQuestionRepository.layer,
  SqlOralQuestionStructureRepository.layer,
  SqlQuestionReferenceReader.layer,
  SqlQuestionRevisionReader.layer,
  SqlWrittenQuestionRepository.layer,
)

export const services = Layer.mergeAll(
  DraftReviewService.layer,
  ContentProposalLookup.layer,
  ContentProposals.layer,
  KnowledgeCheckDrafts.layer,
  DocumentQuestionPaths.layer,
  EditorialQuestions.layer,
  OralCategoryTree.layer,
  RegionalLinks.layer,
  OralQuestionDrafts.layer,
  PublishedQuestionRevisions.layer,
  QuestionReferencesService.layer,
  WrittenQuestionDrafts.layer,
)

export const handlers = Layer.mergeAll(
  AdminOralCategoriesHandlers.layer,
  ContentAssetsHandlers.layer,
  KnowledgeCheckDraftsHandlers.layer,
  LinkedQuestionsHandlers.layer,
  OralQuestionEditingHandlers.layer,
  WrittenQuestionEditingHandlers.layer,
)
