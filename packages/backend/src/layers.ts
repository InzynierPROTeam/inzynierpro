import { sessionRevocationLayer } from '@inzpro/auth'
import { pgPoolLayer } from '@inzpro/db/pool'
import { mcpPath } from '@inzpro/domain/modules/identity/oauth'
import { layerConnectingInBackground as RedisLayer } from '@inzpro/redis'
import { Effect, Layer } from 'effect'
import { McpProtocol, McpServer } from 'effect/ai'
import { FetchHttpClient, HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import * as ContentCatalogue from '~backend/modules/content-catalogue/layers.js'
import * as EditorialWork from '~backend/modules/editorial-work/layers.js'
import * as Gamification from '~backend/modules/gamification/layers.js'
import * as Identity from '~backend/modules/identity/layers.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import * as Learning from '~backend/modules/learning/layers.js'
import * as MockExams from '~backend/modules/mock-exams/layers.js'
import * as Notifications from '~backend/modules/notifications/layers.js'
import * as OralStudy from '~backend/modules/oral-study/layers.js'
import * as Preparation from '~backend/modules/preparation/layers.js'
import * as PublicProfile from '~backend/modules/public-profile/layers.js'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import * as Sources from '~backend/modules/sources/layers.js'
import * as Staff from '~backend/modules/staff/layers.js'
import * as Submissions from '~backend/modules/submissions/layers.js'
import * as WrittenStudy from '~backend/modules/written-study/layers.js'
import type { Env, WorkerEnv } from '~backend/runtime/config/Environment.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import * as Authentication from '~backend/runtime/http/Authentication.js'
import * as HealthHandlers from '~backend/runtime/http/HealthHandlers.js'
import * as InfrastructureBoundary from '~backend/runtime/http/InfrastructureBoundary.js'
import * as RateLimit from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { McpAuthentication } from '~backend/runtime/mcp/McpAuthentication.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { ContentAssetService } from '~backend/runtime/storage/ContentAssetService.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'
import {
  processUploadPurges,
  scheduleUploadPurges,
} from '~backend/runtime/storage/UploadPurgeJob.js'
import { UploadPurgeQueue } from '~backend/runtime/storage/UploadPurgeQueue.js'
import type { Supervise } from '~backend/runtime/worker/Supervision.js'
import { WorkerReleases } from '~backend/runtime/worker/WorkerReleases.js'
import * as AccountDeletion from '~backend/workflows/account-deletion/layers.js'
import * as ChamberDataChecks from '~backend/workflows/chamber-data-checks/layers.js'
import * as ChamberUpdateProposals from '~backend/workflows/chamber-update-proposals/layers.js'
import * as ContentProposals from '~backend/workflows/content-proposals/layers.js'
import * as EditorialPublishing from '~backend/workflows/editorial-publishing/layers.js'
import * as ExamDateChanges from '~backend/workflows/exam-date-changes/layers.js'
import * as MaterialUpdates from '~backend/workflows/material-updates/layers.js'
import * as PathReset from '~backend/workflows/path-reset/layers.js'
import * as SourceEditorial from '~backend/workflows/source-editorial/layers.js'
import * as SubmissionProcessing from '~backend/workflows/submission-processing/layers.js'

export const adapters = Layer.mergeAll(
  Transaction.layer,
  SqlStoredFiles.layer,
  JobBacklogReader.layer,
  ContentCatalogue.adapters,
  Gamification.adapters,
  Identity.adapters,
  Learning.adapters,
  LearningContent.adapters,
  EditorialPublishing.adapters,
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

const sourceServices = Sources.services.pipe(
  Layer.provide(Layer.mergeAll(Staff.services, Qualifications.services)),
)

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

export const commands = services.pipe(Layer.provideMerge(adapters))

const requestQueues = Layer.mergeAll(
  AccountDeletion.queues,
  MockExams.queues,
  Submissions.queues,
  Sources.queues.pipe(Layer.provide(JobBacklogReader.layer)),
)

export const workerApplication = Layer.mergeAll(
  commands,
  requestQueues,
  EditorialWork.queues,
  UploadPurgeQueue.layer,
  MaterialUpdates.queues,
  ChamberDataChecks.queues,
  AccountDeletion.recoveryQueues,
)

export const application = Layer.mergeAll(
  commands,
  Identity.auth,
  requestQueues,
  Sources.eliClient,
  WorkerReleases.layer,
  Layer.mergeAll(ContentAssetService.layer, FileUploads.layer).pipe(Layer.provide(adapters)),
)

const api = HttpApiBuilder.layer(ServerApi).pipe(
  Layer.provide(
    Layer.mergeAll(
      HealthHandlers.layer,
      Identity.handlers,
      Preparation.handlers,
      WrittenStudy.handlers,
      OralStudy.handlers,
      MockExams.handlers,
      Qualifications.handlers,
      PublicProfile.handlers,
      Gamification.handlers,
      PathReset.handlers,
      Sources.handlers(SourceEditorial.syllabusReviewOpening),
      SourceEditorial.handlers,
      LearningContent.handlers,
      EditorialPublishing.handlers,
      ContentCatalogue.handlers,
      Submissions.handlers,
      SubmissionProcessing.handlers,
      ContentProposals.handlers,
      ChamberUpdateProposals.handlers,
      Notifications.handlers,
      MaterialUpdates.handlers,
      ExamDateChanges.handlers,
      AccountDeletion.handlers,
      EditorialWork.handlers,
      Staff.handlers,
    ).pipe(Layer.provide([Authentication.layer, InfrastructureBoundary.layer, RateLimit.layer])),
  ),
  HttpRouter.provideRequest(application),
)

const mcp = McpServer.layerHttp({
  name: 'InżynierPRO',
  version: '1.0.0',
  path: mcpPath,
  protocols: [
    McpProtocol.v2025_11_25,
    McpProtocol.v2025_06_18,
    McpProtocol.v2025_03_26,
    McpProtocol.v2026_07_28,
  ],
  registrations: Layer.mergeAll(
    Identity.mcpTools,
    EditorialWork.mcpTools,
    SubmissionProcessing.mcpTools,
    ContentCatalogue.mcpTools,
    ContentProposals.mcpTools,
    ChamberUpdateProposals.mcpTools,
  ),
}).pipe(
  Layer.provide(
    McpAuthentication.layer.pipe(
      Layer.provide(Identity.mcpCallers.pipe(Layer.provide(Staff.services))),
    ),
  ),
  HttpRouter.provideRequest(ProposalLimits.layer.pipe(Layer.provideMerge(application))),
  Layer.provide(application),
)

export const httpRoutes = Layer.mergeAll(api, mcp, Identity.routes)

export const fileStorage = (config: Env) => S3FileStorage.configured(config.FILE_STORAGE)

export const adminBootstrapToken = (config: Env) =>
  Staff.bootstrapToken(config.ADMIN_BOOTSTRAP_TOKEN)

const sessionConnections = 2

export const workerRedis = (config: Pick<WorkerEnv, 'REDIS_URL'>) =>
  RedisLayer({ url: config.REDIS_URL })

export const accountSessions = (config: Pick<WorkerEnv, 'DATABASE_URL'>) =>
  Identity.sessions.pipe(
    Layer.provide(sessionRevocationLayer),
    Layer.provide(pgPoolLayer({ url: config.DATABASE_URL, maxConnections: sessionConnections })),
  )

export const startJobConsumers = (supervise: Supervise) =>
  Effect.all([
    supervise('processAttemptDeadlines', MockExams.consumeAttemptDeadlines),
    supervise('scheduleMaterialUpdateRuns', MaterialUpdates.scheduleMaterialUpdateRuns),
    supervise('processMaterialUpdateRuns', MaterialUpdates.consumeMaterialUpdateRuns),
    supervise('processAccountCleanups', AccountDeletion.consumeAccountCleanups),
    supervise('scheduleAccountCleanupRecoveries', AccountDeletion.scheduleAccountCleanupRecoveries),
    supervise('processAccountCleanupRecoveries', AccountDeletion.consumeAccountCleanupRecoveries),
    supervise('scheduleCandidateExpiries', EditorialWork.scheduleCandidateExpiries),
    supervise('processCandidateExpiries', EditorialWork.consumeCandidateExpiries),
    supervise('scheduleRedactionPurges', Submissions.scheduleRedactionPurges),
    supervise('processRedactionPurges', Submissions.consumeRedactionPurges),
    supervise('scheduleUploadPurges', scheduleUploadPurges),
    supervise('processUploadPurges', processUploadPurges),
    supervise('scheduleChamberDataChecks', ChamberDataChecks.scheduleChamberDataChecks),
    supervise('processChamberDataChecks', ChamberDataChecks.consumeChamberDataChecks),
    supervise('processEliBuilds', processEliBuilds),
  ])

export const eliBuild = Sources.eliBuild

export const processEliBuilds = Sources.consumeEliBuilds(SourceEditorial.handleEliBuild)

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
