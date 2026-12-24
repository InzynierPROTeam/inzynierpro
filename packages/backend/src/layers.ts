import { Duration, Effect, Layer, Schedule } from 'effect'
import { FetchHttpClient, HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { Transaction } from '~backend/database/Transaction.js'
import * as KnowledgeCheckCatalogueHandlers from '~backend/modules/content-catalogue/http/KnowledgeCheckCatalogueHandlers.js'
import * as OralCatalogueHandlers from '~backend/modules/content-catalogue/http/OralCatalogueHandlers.js'
import * as ReferenceCatalogueHandlers from '~backend/modules/content-catalogue/http/ReferenceCatalogueHandlers.js'
import * as WrittenCatalogueHandlers from '~backend/modules/content-catalogue/http/WrittenCatalogueHandlers.js'
import * as ContentCatalogue from '~backend/modules/content-catalogue/layers.js'
import * as EditorialWork from '~backend/modules/editorial-work/layers.js'
import * as Gamification from '~backend/modules/gamification/layers.js'
import * as Identity from '~backend/modules/identity/layers.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import * as Learning from '~backend/modules/learning/layers.js'
import {
  processMaterialUpdateRuns,
  scheduleMaterialUpdateRuns,
} from '~backend/modules/material-updates/application/MaterialUpdateRunJob.js'
import * as MaterialUpdatesHandlers from '~backend/modules/material-updates/http/Handlers.js'
import * as MaterialUpdates from '~backend/modules/material-updates/layers.js'
import * as MockExams from '~backend/modules/mock-exams/layers.js'
import * as Notifications from '~backend/modules/notifications/layers.js'
import * as OralStudyHandlers from '~backend/modules/oral-study/http/Handlers.js'
import * as OralStudy from '~backend/modules/oral-study/layers.js'
import * as PathResetHandlers from '~backend/modules/path-reset/http/Handlers.js'
import * as PathReset from '~backend/modules/path-reset/layers.js'
import * as Preparation from '~backend/modules/preparation/layers.js'
import * as ProfilesHandlers from '~backend/modules/profiles/http/Handlers.js'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import * as EliBuildJob from '~backend/modules/source-editorial/application/EliBuildJob.js'
import * as RecoverEditionReviewsCommand from '~backend/modules/source-editorial/application/RecoverEditionReviewsCommand.js'
import * as SourceEditorialHandlers from '~backend/modules/source-editorial/http/Handlers.js'
import * as WorkReviewHandlers from '~backend/modules/source-editorial/http/WorkReviewHandlers.js'
import * as SourceEditorial from '~backend/modules/source-editorial/layers.js'
import * as Sources from '~backend/modules/sources/layers.js'
import * as Staff from '~backend/modules/staff/layers.js'
import * as IntakeHandlers from '~backend/modules/submission-processing/http/IntakeHandlers.js'
import * as WorkSubmissionHandlers from '~backend/modules/submission-processing/http/WorkSubmissionHandlers.js'
import * as Submissions from '~backend/modules/submissions/layers.js'
import * as OralDraftsHandlers from '~backend/modules/work-drafts/http/OralDraftsHandlers.js'
import * as WrittenDraftsHandlers from '~backend/modules/work-drafts/http/WrittenDraftsHandlers.js'
import * as WrittenStudy from '~backend/modules/written-study/layers.js'
import type { Env } from '~backend/runtime/config/Environment.js'
import * as Authentication from '~backend/runtime/http/Authentication.js'
import * as HealthHandlers from '~backend/runtime/http/HealthHandlers.js'
import * as InfrastructureBoundary from '~backend/runtime/http/InfrastructureBoundary.js'
import * as RateLimit from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { redactFailure } from '~backend/runtime/observability/RedactedFailure.js'
import { ContentAssetService } from '~backend/runtime/storage/ContentAssetService.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import {
  processUploadPurges,
  scheduleUploadPurges,
} from '~backend/runtime/storage/UploadPurgeJob.js'
import { UploadPurgeQueue } from '~backend/runtime/storage/UploadPurgeQueue.js'
import type { Supervise } from '~backend/runtime/worker/Supervision.js'
import * as AccountDeletion from '~backend/workflows/account-deletion/layers.js'

export const adapters = Layer.mergeAll(
  Transaction.layer,
  StoredFiles.layer,
  JobBacklogReader.layer,
  ContentCatalogue.adapters,
  Gamification.adapters,
  Identity.adapters,
  Learning.adapters,
  LearningContent.adapters,
  MaterialUpdates.adapters,
  MockExams.adapters,
  Notifications.adapters,
  OralStudy.adapters,
  Preparation.adapters,
  Qualifications.adapters,
  Sources.adapters,
  Staff.adapters,
  Submissions.adapters,
  EditorialWork.adapters,
  SourceEditorial.adapters,
  WrittenStudy.adapters,
)

const sourceServices = Sources.services.pipe(Layer.provide(Staff.services))

const learningContentServices = LearningContent.services.pipe(
  Layer.provide(Layer.mergeAll(sourceServices, Staff.services)),
)

export const services = Layer.mergeAll(
  sourceServices,
  Gamification.services.pipe(
    Layer.provide(Notifications.services.pipe(Layer.provide(Identity.services))),
  ),
  Identity.services,
  Learning.services,
  learningContentServices,
  MockExams.services,
  Notifications.services.pipe(Layer.provide(Identity.services)),
  OralStudy.services.pipe(Layer.provide(Learning.services)),
  Preparation.services,
  Qualifications.services,
  Staff.services,
  Submissions.services.pipe(
    Layer.provide(
      Layer.mergeAll(
        Qualifications.services,
        learningContentServices,
        Notifications.services.pipe(Layer.provide(Identity.services)),
      ),
    ),
  ),
  EditorialWork.services.pipe(Layer.provide(Staff.services)),
  WrittenStudy.services.pipe(Layer.provide(Learning.services)),
)

const dependentServices = Layer.mergeAll(OralStudy.workflows, PathReset.workflows)

export const workflows = dependentServices

export const applicationServices = workflows.pipe(Layer.provideMerge(services))

export const commands = applicationServices.pipe(Layer.provideMerge(adapters))

const requestQueues = Layer.mergeAll(
  AccountDeletion.queues,
  MockExams.queues,
  Submissions.queues,
  Sources.queues.pipe(Layer.provide(JobBacklogReader.layer)),
)

export const workerApplication = Layer.mergeAll(
  commands,
  requestQueues,
  UploadPurgeQueue.layer,
  MaterialUpdates.queues,
)

export const application = Layer.mergeAll(
  commands,
  Identity.auth,
  requestQueues,
  Layer.mergeAll(ContentAssetService.layer, FileUploads.layer).pipe(Layer.provide(adapters)),
)

const api = HttpApiBuilder.layer(ServerApi).pipe(
  Layer.provide(
    Layer.mergeAll(
      HealthHandlers.layer,
      Identity.handlers,
      Preparation.handlers,
      WrittenStudy.handlers,
      OralStudyHandlers.layer,
      MockExams.handlers,
      Qualifications.handlers,
      ProfilesHandlers.layer,
      Gamification.handlers,
      PathResetHandlers.layer,
      Sources.handlers,
      SourceEditorialHandlers.layer,
      WorkReviewHandlers.layer,
      LearningContent.handlers,
      WrittenDraftsHandlers.layer,
      OralDraftsHandlers.layer,
      ReferenceCatalogueHandlers.layer,
      WrittenCatalogueHandlers.layer,
      OralCatalogueHandlers.layer,
      KnowledgeCheckCatalogueHandlers.layer,
      Submissions.handlers,
      IntakeHandlers.layer,
      WorkSubmissionHandlers.layer,
      Notifications.handlers,
      MaterialUpdatesHandlers.layer,
      AccountDeletion.handlers,
      EditorialWork.handlers,
      Staff.handlers,
    ).pipe(Layer.provide([Authentication.layer, InfrastructureBoundary.layer, RateLimit.layer])),
  ),
  HttpRouter.provideRequest(application),
)

export const httpRoutes = Layer.mergeAll(api, Identity.routes)

export const fileStorage = (config: Env) => S3FileStorage.configured(config.FILE_STORAGE)

export const adminBootstrapToken = (config: Env) =>
  Staff.bootstrapToken(config.ADMIN_BOOTSTRAP_TOKEN)

const recoverReviews = RecoverEditionReviewsCommand.execute().pipe(
  Effect.tapError(error =>
    Effect.logWarning('Could not recover edition reviews', redactFailure(error)),
  ),
  Effect.retry(Schedule.spaced(Duration.minutes(1))),
)

export const startJobConsumers = (supervise: Supervise) =>
  Effect.all([
    supervise('processAttemptDeadlines', MockExams.consumeAttemptDeadlines),
    supervise('scheduleMaterialUpdateRuns', scheduleMaterialUpdateRuns),
    supervise('processMaterialUpdateRuns', processMaterialUpdateRuns),
    supervise('processAccountCleanups', AccountDeletion.consumeAccountCleanups),
    supervise('scheduleRedactionPurges', Submissions.scheduleRedactionPurges),
    supervise('processRedactionPurges', Submissions.consumeRedactionPurges),
    supervise('scheduleUploadPurges', scheduleUploadPurges),
    supervise('processUploadPurges', processUploadPurges),
    supervise('recoverReviews', recoverReviews),
    supervise('processEliBuilds', processEliBuilds),
  ])

export const eliBuild = Sources.eliBuild

export const processEliBuilds = Sources.consumeEliBuilds(EliBuildJob.handle)

export const eliBuildSources = Layer.mergeAll(
  FileUploads.layer.pipe(Layer.provideMerge(S3FileStorage.layer)),
  Sources.eliBaseText.pipe(
    Layer.provideMerge([
      Sources.eliClient.pipe(Layer.provide(FetchHttpClient.layer)),
      Sources.eliDocumentClient,
    ]),
  ),
)

export const queueReadiness = Layer.effectDiscard(
  JobBacklogReader.use(jobBacklogReader => jobBacklogReader.backlog),
)
