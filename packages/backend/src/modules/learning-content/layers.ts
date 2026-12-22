import { Layer } from 'effect'

import { ContentAssetService } from './application/content-asset.service.js'
import { ContentEditingService } from './application/content-editing.service.js'
import { ContentUploadPurgeQueue } from './application/content-upload-purge.queue.js'
import { DraftVerificationService } from './application/draft-verification.service.js'
import { EditionComparisonService } from './application/edition-comparison.service.js'
import { EditionWriteService } from './application/edition-write.service.js'
import { EditorialChangeService } from './application/editorial-change.service.js'
import { EliAmendmentsService } from './application/eli-amendments.service.js'
import { EliBaseTextService } from './application/eli-base-text.service.js'
import { EliBuildProgressService } from './application/eli-build-progress.service.js'
import { EliBuildQueue } from './application/eli-build.queue.js'
import { EliBuildService } from './application/eli-build.service.js'
import { KnowledgeCheckEditingService } from './application/knowledge-check-editing.service.js'
import { OralAssignmentService } from './application/oral-assignment.service.js'
import { OralDraftService } from './application/oral-draft.service.js'
import { OralEditingService } from './application/oral-editing.service.js'
import { QuestionReferencesService } from './application/question-references.service.js'
import { WrittenDraftService } from './application/written-draft.service.js'
import { WrittenEditingService } from './application/written-editing.service.js'
import * as ContentAssetReaderPostgres from './infrastructure/content-asset.reader.postgres.js'
import * as ContentUploadReaderPostgres from './infrastructure/content-upload.reader.postgres.js'
import * as ContentUploadRepositoryPostgres from './infrastructure/content-upload.repository.postgres.js'
import * as EditorialReaderPostgres from './infrastructure/editorial.reader.postgres.js'
import * as EliBuildReaderPostgres from './infrastructure/eli-build.reader.postgres.js'
import * as EliBuildRepositoryPostgres from './infrastructure/eli-build.repository.postgres.js'
import * as EliDocumentParserFile from './infrastructure/eli-document-parser.service.file.js'
import * as EliHttp from './infrastructure/eli.service.http.js'
import * as FileStorageS3 from './infrastructure/file-storage.service.s3.js'
import * as KnowledgeCheckDraftRepositoryPostgres from './infrastructure/knowledge-check-draft.repository.postgres.js'
import * as LearningContentRepositoryPostgres from './infrastructure/learning-content.repository.postgres.js'
import * as LinkedQuestionReaderPostgres from './infrastructure/linked-question.reader.postgres.js'
import * as OralDraftRepositoryPostgres from './infrastructure/oral-draft.repository.postgres.js'
import * as QuestionContentRevisionReaderPostgres from './infrastructure/question-content-revision.reader.postgres.js'
import * as QuestionReferenceReaderPostgres from './infrastructure/question-reference.reader.postgres.js'
import * as ReferenceDocumentReaderPostgres from './infrastructure/reference-document.reader.postgres.js'
import * as SourceReaderPostgres from './infrastructure/source.reader.postgres.js'
import * as SourceRepositoryPostgres from './infrastructure/source.repository.postgres.js'
import * as WrittenDraftRepositoryPostgres from './infrastructure/written-draft.repository.postgres.js'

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
