import { Layer } from 'effect'

import { ContentEditingService } from './application/ContentEditingService.js'
import { DraftVerificationService } from './application/DraftVerificationService.js'
import { EditorialChangeService } from './application/EditorialChangeService.js'
import { KnowledgeCheckEditingService } from './application/KnowledgeCheckEditingService.js'
import { OralAssignmentService } from './application/OralAssignmentService.js'
import { OralDraftService } from './application/OralDraftService.js'
import { OralEditingService } from './application/OralEditingService.js'
import { QuestionReferencesService } from './application/QuestionReferencesService.js'
import { WrittenDraftService } from './application/WrittenDraftService.js'
import { WrittenEditingService } from './application/WrittenEditingService.js'
import * as EditorialReaderPostgres from './infrastructure/SqlEditorialReader.js'
import * as KnowledgeCheckDraftRepositoryPostgres from './infrastructure/SqlKnowledgeCheckDraftRepository.js'
import * as LearningContentRepositoryPostgres from './infrastructure/SqlLearningContentRepository.js'
import * as LinkedQuestionReaderPostgres from './infrastructure/SqlLinkedQuestionReader.js'
import * as OralDraftRepositoryPostgres from './infrastructure/SqlOralDraftRepository.js'
import * as QuestionContentRevisionReaderPostgres from './infrastructure/SqlQuestionContentRevisionReader.js'
import * as QuestionReferenceReaderPostgres from './infrastructure/SqlQuestionReferenceReader.js'
import * as WrittenDraftRepositoryPostgres from './infrastructure/SqlWrittenDraftRepository.js'

export const adapters = Layer.mergeAll(
  EditorialReaderPostgres.layer,
  KnowledgeCheckDraftRepositoryPostgres.layer,
  LearningContentRepositoryPostgres.layer,
  LinkedQuestionReaderPostgres.layer,
  OralDraftRepositoryPostgres.layer,
  QuestionContentRevisionReaderPostgres.layer,
  QuestionReferenceReaderPostgres.layer,
  WrittenDraftRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(
  QuestionReferencesService.layer,
  ContentEditingService.layer,
  DraftVerificationService.layer,
  KnowledgeCheckEditingService.layer,
  OralAssignmentService.layer,
  OralEditingService.layer,
  WrittenEditingService.layer,
)

export const workflows = Layer.mergeAll(
  OralDraftService.layer,
  WrittenDraftService.layer,
  EditorialChangeService.layer,
)
