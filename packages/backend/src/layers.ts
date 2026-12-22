import { Duration, Effect, Layer, Schedule } from 'effect'
import { FetchHttpClient, HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { Transaction } from '~backend/database/Transaction.js'
import { processAccountCleanups } from '~backend/modules/account-deletion/application/AccountCleanupJob.js'
import * as AccountDeletionHandlers from '~backend/modules/account-deletion/http/Handlers.js'
import * as AccountDeletion from '~backend/modules/account-deletion/layers.js'
import { BackgroundJobsReader } from '~backend/modules/background-jobs/application/BackgroundJobsReader.js'
import { recordJobBacklog } from '~backend/modules/background-jobs/application/JobBacklogQuery.js'
import { reportJobStatus } from '~backend/modules/background-jobs/application/JobStatusReportQuery.js'
import * as BackgroundJobs from '~backend/modules/background-jobs/layers.js'
import * as KnowledgeCheckCatalogueHandlers from '~backend/modules/content-catalogue/http/KnowledgeCheckCatalogueHandlers.js'
import * as OralCatalogueHandlers from '~backend/modules/content-catalogue/http/OralCatalogueHandlers.js'
import * as ReferenceCatalogueHandlers from '~backend/modules/content-catalogue/http/ReferenceCatalogueHandlers.js'
import * as WrittenCatalogueHandlers from '~backend/modules/content-catalogue/http/WrittenCatalogueHandlers.js'
import * as ContentCatalogue from '~backend/modules/content-catalogue/layers.js'
import * as ExamCalendarHandlers from '~backend/modules/exam-calendar/http/Handlers.js'
import * as ExamCalendar from '~backend/modules/exam-calendar/layers.js'
import * as HealthHandlers from '~backend/modules/health/http/Handlers.js'
import * as Health from '~backend/modules/health/layers.js'
import * as IdentityHandlers from '~backend/modules/identity/http/Handlers.js'
import { AuthHttp } from '~backend/modules/identity/http/Handlers.js'
import * as Identity from '~backend/modules/identity/layers.js'
import * as AdminSourcesHandlers from '~backend/modules/learning-content/http/AdminSourcesHandlers.js'
import * as ContentAssetsHandlers from '~backend/modules/learning-content/http/ContentAssetsHandlers.js'
import * as SourcesHandlers from '~backend/modules/learning-content/http/Handlers.js'
import * as KnowledgeCheckDraftsHandlers from '~backend/modules/learning-content/http/KnowledgeCheckDraftsHandlers.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import * as LearningXpHandlers from '~backend/modules/learning-xp/http/Handlers.js'
import * as LearningXp from '~backend/modules/learning-xp/layers.js'
import * as Learning from '~backend/modules/learning/layers.js'
import {
  processMaterialUpdateRuns,
  scheduleMaterialUpdateRuns,
} from '~backend/modules/material-updates/application/MaterialUpdateRunJob.js'
import * as MaterialUpdatesHandlers from '~backend/modules/material-updates/http/Handlers.js'
import * as MaterialUpdates from '~backend/modules/material-updates/layers.js'
import { processAttemptDeadlines } from '~backend/modules/mock-exams/application/AttemptDeadlineJob.js'
import * as MockExamsHandlers from '~backend/modules/mock-exams/http/Handlers.js'
import * as MockExams from '~backend/modules/mock-exams/layers.js'
import * as NotificationsHandlers from '~backend/modules/notifications/http/Handlers.js'
import * as Notifications from '~backend/modules/notifications/layers.js'
import * as OralStudyHandlers from '~backend/modules/oral-study/http/Handlers.js'
import * as OralStudy from '~backend/modules/oral-study/layers.js'
import * as PathResetHandlers from '~backend/modules/path-reset/http/Handlers.js'
import * as PathReset from '~backend/modules/path-reset/layers.js'
import * as PreparationHandlers from '~backend/modules/preparation/http/Handlers.js'
import * as Preparation from '~backend/modules/preparation/layers.js'
import * as ProfilesHandlers from '~backend/modules/profiles/http/Handlers.js'
import * as Profiles from '~backend/modules/profiles/layers.js'
import * as QualificationPathsHandlers from '~backend/modules/qualification-paths/http/Handlers.js'
import * as QualificationPaths from '~backend/modules/qualification-paths/layers.js'
import * as QualificationProcessHandlers from '~backend/modules/qualification-process/http/Handlers.js'
import * as QualificationProcess from '~backend/modules/qualification-process/layers.js'
import * as RankingsHandlers from '~backend/modules/rankings/http/Handlers.js'
import * as Rankings from '~backend/modules/rankings/layers.js'
import { processEliBuilds } from '~backend/modules/source-editorial/application/EliBuildJob.js'
import * as SourceEditorialHandlers from '~backend/modules/source-editorial/http/Handlers.js'
import * as BootstrapHandlers from '~backend/modules/staff/http/BootstrapHandlers.js'
import { AdminBootstrapToken } from '~backend/modules/staff/http/BootstrapHandlers.js'
import * as StaffHandlers from '~backend/modules/staff/http/Handlers.js'
import * as Staff from '~backend/modules/staff/layers.js'
import * as StreakHandlers from '~backend/modules/streak/http/Handlers.js'
import * as Streak from '~backend/modules/streak/layers.js'
import * as SubmissionsHandlers from '~backend/modules/submission-processing/http/Handlers.js'
import * as Submissions from '~backend/modules/submissions/layers.js'
import * as OralDraftsHandlers from '~backend/modules/work-drafts/http/OralDraftsHandlers.js'
import * as WrittenDraftsHandlers from '~backend/modules/work-drafts/http/WrittenDraftsHandlers.js'
import { recoverEditionReviews } from '~backend/modules/work-items/application/RecoverEditionReviewsCommand.js'
import { processRedactions } from '~backend/modules/work-items/application/RedactionJob.js'
import * as WorkItemsHandlers from '~backend/modules/work-items/http/Handlers.js'
import * as WorkItems from '~backend/modules/work-items/layers.js'
import * as StudyHandlers from '~backend/modules/written-study/http/Handlers.js'
import * as WrittenStudy from '~backend/modules/written-study/layers.js'
import type { Env } from '~backend/runtime/config/Environment.js'
import * as Authentication from '~backend/runtime/http/Authentication.js'
import * as InfrastructureBoundary from '~backend/runtime/http/InfrastructureBoundary.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { redactCause, redactFailure } from '~backend/runtime/observability/RedactedFailure.js'
import { ContentAssetService } from '~backend/runtime/storage/ContentAssetService.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import {
  processUploadPurges,
  scheduleUploadPurges,
} from '~backend/runtime/storage/UploadPurgeJob.js'
import { UploadPurgeQueue } from '~backend/runtime/storage/UploadPurgeQueue.js'

export const adapters = Layer.mergeAll(
  Transaction.layer,
  StoredFiles.layer,
  AccountDeletion.adapters,
  BackgroundJobs.adapters,
  ContentCatalogue.adapters,
  ExamCalendar.adapters,
  Identity.adapters,
  LearningContent.adapters,
  LearningXp.adapters,
  MaterialUpdates.adapters,
  MockExams.adapters,
  Notifications.adapters,
  OralStudy.adapters,
  Preparation.adapters,
  Profiles.adapters,
  QualificationPaths.adapters,
  QualificationProcess.adapters,
  Rankings.adapters,
  Staff.adapters,
  Streak.adapters,
  Submissions.adapters,
  WorkItems.adapters,
  WrittenStudy.adapters,
)

export const services = Layer.mergeAll(
  ExamCalendar.services,
  Health.services,
  Identity.services,
  Learning.services,
  LearningContent.services,
  LearningXp.services,
  MockExams.services,
  Notifications.services,
  OralStudy.services,
  Preparation.services,
  QualificationPaths.services,
  QualificationProcess.services,
  Staff.services,
  Streak.services,
  Submissions.services,
  WorkItems.services,
  WrittenStudy.services,
)

const dependentServices = Layer.mergeAll(
  LearningContent.workflows,
  LearningXp.workflows,
  OralStudy.workflows,
  PathReset.workflows,
  QualificationProcess.workflows,
  Staff.workflows,
  Submissions.workflows,
  WrittenStudy.workflows,
)

export const workflows = Layer.mergeAll(
  MockExams.attemptEnding,
  LearningContent.editionWriting,
  LearningContent.editionComparison,
).pipe(Layer.provideMerge(dependentServices))

export const applicationServices = workflows.pipe(Layer.provideMerge(services))

export const commands = applicationServices.pipe(Layer.provideMerge(adapters))

const requestQueues = Layer.mergeAll(
  AccountDeletion.queues,
  MockExams.queues,
  WorkItems.queues,
  LearningContent.requestQueues,
)

export const workerApplication = Layer.mergeAll(
  commands,
  requestQueues,
  UploadPurgeQueue.layer,
  MaterialUpdates.queues,
)

export const application = Layer.mergeAll(
  commands,
  AccountDeletion.auth,
  Profiles.auth,
  requestQueues,
  Layer.mergeAll(ContentAssetService.layer, FileUploads.layer).pipe(Layer.provide(adapters)),
)

const api = HttpApiBuilder.layer(ServerApi).pipe(
  Layer.provide(
    Layer.mergeAll(
      HealthHandlers.layer,
      IdentityHandlers.layer,
      PreparationHandlers.layer,
      StudyHandlers.layer,
      OralStudyHandlers.layer,
      MockExamsHandlers.layer,
      QualificationPathsHandlers.layer,
      ExamCalendarHandlers.layer,
      StreakHandlers.layer,
      LearningXpHandlers.layer,
      ProfilesHandlers.layer,
      RankingsHandlers.layer,
      PathResetHandlers.layer,
      SourcesHandlers.layer,
      AdminSourcesHandlers.layer,
      SourceEditorialHandlers.layer,
      ContentAssetsHandlers.layer,
      WrittenDraftsHandlers.layer,
      OralDraftsHandlers.layer,
      ReferenceCatalogueHandlers.layer,
      WrittenCatalogueHandlers.layer,
      OralCatalogueHandlers.layer,
      KnowledgeCheckDraftsHandlers.layer,
      KnowledgeCheckCatalogueHandlers.layer,
      QualificationProcessHandlers.layer,
      SubmissionsHandlers.layer,
      NotificationsHandlers.layer,
      MaterialUpdatesHandlers.layer,
      AccountDeletionHandlers.layer,
      WorkItemsHandlers.layer,
      StaffHandlers.layer,
      BootstrapHandlers.layer,
    ).pipe(Layer.provide([Authentication.layer, InfrastructureBoundary.layer])),
  ),
  HttpRouter.provideRequest(application),
)

export const httpRoutes = Layer.mergeAll(api, AuthHttp)

export const fileStorage = (config: Env) => S3FileStorage.configured(config.FILE_STORAGE)

export const adminBootstrapToken = (config: Env) =>
  Layer.succeed(AdminBootstrapToken, config.ADMIN_BOOTSTRAP_TOKEN)

const recordBacklog = recordJobBacklog().pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not read the background job backlog', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.minutes(1))),
)

const recoverReviews = recoverEditionReviews().pipe(
  Effect.tapError(error =>
    Effect.logWarning('Could not recover edition reviews', redactFailure(error)),
  ),
  Effect.retry(Schedule.spaced(Duration.minutes(1))),
)

export const jobConsumers = Effect.gen(function* () {
  yield* Effect.forkScoped(recordBacklog)
  yield* Effect.forkScoped(processAttemptDeadlines)
  yield* Effect.forkScoped(scheduleMaterialUpdateRuns)
  yield* Effect.forkScoped(processMaterialUpdateRuns)
  yield* Effect.forkScoped(processAccountCleanups)
  yield* Effect.forkScoped(processRedactions)
  yield* Effect.forkScoped(scheduleUploadPurges)
  yield* Effect.forkScoped(processUploadPurges)
  yield* Effect.forkScoped(recoverReviews)
  yield* Effect.forkScoped(processEliBuilds)
})

export const eliBuild = LearningContent.eliBuild

export const eliBuildSources = Layer.mergeAll(
  FileUploads.layer.pipe(Layer.provideMerge(S3FileStorage.layer)),
  LearningContent.eliBaseText.pipe(
    Layer.provideMerge([
      LearningContent.eli.pipe(Layer.provide(FetchHttpClient.layer)),
      LearningContent.eliDocumentParser,
    ]),
  ),
)

export const queueReadiness = Layer.effectDiscard(
  BackgroundJobsReader.use(backgroundJobsReader => backgroundJobsReader.backlog),
)

export const jobStatusReport = reportJobStatus()
