import { Layer } from 'effect'

import { ContentAssetService } from './application/ContentAssetService.js'
import { ContentEditingService } from './application/ContentEditingService.js'
import { ContentUploadPurgeQueue } from './application/ContentUploadPurgeQueue.js'
import { DraftVerificationService } from './application/DraftVerificationService.js'
import { EditionComparisonService } from './application/EditionComparisonService.js'
import { EditionWriteService } from './application/EditionWriteService.js'
import { EditorialChangeService } from './application/EditorialChangeService.js'
import { EliAmendmentsService } from './application/EliAmendmentsService.js'
import { EliBaseTextService } from './application/EliBaseTextService.js'
import { EliBuildProgressService } from './application/EliBuildProgressService.js'
import { EliBuildQueue } from './application/EliBuildQueue.js'
import { EliBuildService } from './application/EliBuildService.js'
import { KnowledgeCheckEditingService } from './application/KnowledgeCheckEditingService.js'
import { OralAssignmentService } from './application/OralAssignmentService.js'
import { OralDraftService } from './application/OralDraftService.js'
import { OralEditingService } from './application/OralEditingService.js'
import { QuestionReferencesService } from './application/QuestionReferencesService.js'
import { WrittenDraftService } from './application/WrittenDraftService.js'
import { WrittenEditingService } from './application/WrittenEditingService.js'
import * as ContentAssetReaderPostgres from './infrastructure/SqlContentAssetReader.js'
import * as ContentUploadReaderPostgres from './infrastructure/SqlContentUploadReader.js'
import * as ContentUploadRepositoryPostgres from './infrastructure/SqlContentUploadRepository.js'
import * as EditorialReaderPostgres from './infrastructure/SqlEditorialReader.js'
import * as EliBuildReaderPostgres from './infrastructure/SqlEliBuildReader.js'
import * as EliBuildRepositoryPostgres from './infrastructure/SqlEliBuildRepository.js'
import * as EliDocumentParserFile from './infrastructure/FileEliDocumentParserService.js'
import * as EliHttp from './infrastructure/HttpEliService.js'
import * as FileStorageS3 from './infrastructure/S3FileStorageService.js'
import * as KnowledgeCheckDraftRepositoryPostgres from './infrastructure/SqlKnowledgeCheckDraftRepository.js'
import * as LearningContentRepositoryPostgres from './infrastructure/SqlLearningContentRepository.js'
import * as LinkedQuestionReaderPostgres from './infrastructure/SqlLinkedQuestionReader.js'
import * as OralDraftRepositoryPostgres from './infrastructure/SqlOralDraftRepository.js'
import * as QuestionContentRevisionReaderPostgres from './infrastructure/SqlQuestionContentRevisionReader.js'
import * as QuestionReferenceReaderPostgres from './infrastructure/SqlQuestionReferenceReader.js'
import * as ReferenceDocumentReaderPostgres from './infrastructure/SqlReferenceDocumentReader.js'
import * as SourceReaderPostgres from './infrastructure/SqlSourceReader.js'
import * as SourceRepositoryPostgres from './infrastructure/SqlSourceRepository.js'
import * as WrittenDraftRepositoryPostgres from './infrastructure/SqlWrittenDraftRepository.js'

export const adapters = Layer.mergeAll(
  ContentAssetReaderPostgres.layer,
  SourceReaderPostgres.layer,
  EliBuildReaderPostgres.layer,
  EliBuildRepositoryPostgres.layer,
  ContentUploadReaderPostgres.layer,
  SourceRepositoryPostgres.layer,
  ContentUploadRepositoryPostgres.layer,
  EditorialReaderPostgres.layer,
  KnowledgeCheckDraftRepositoryPostgres.layer,
  LearningContentRepositoryPostgres.layer,
  LinkedQuestionReaderPostgres.layer,
  OralDraftRepositoryPostgres.layer,
  QuestionContentRevisionReaderPostgres.layer,
  QuestionReferenceReaderPostgres.layer,
  ReferenceDocumentReaderPostgres.layer,
  WrittenDraftRepositoryPostgres.layer,
)

export const queues = ContentUploadPurgeQueue.layer

export const requestQueues = EliBuildQueue.layer
export const eli = EliHttp.layer
export const eliDocumentParser = EliDocumentParserFile.layer
export const eliBaseText = Layer.mergeAll(EliBaseTextService.layer, EliAmendmentsService.layer)

export const storage = FileStorageS3.layer
export const signing = ContentAssetService.layer

export const services = Layer.mergeAll(
  EliBuildProgressService.layer,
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

export const editionWriting = EditionWriteService.layer
export const eliBuild = EliBuildService.layer

export const editionComparison = EditionComparisonService.layer
