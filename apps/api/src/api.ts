import { Api } from '@inzpro/api-contracts/api'
import { Layer } from 'effect'
import { HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { AuthenticationLive } from '~api/middleware/authentication.js'
import {
  AccountDeletionLive,
  AccountDeletionRequestServices,
} from '~api/modules/account-deletion/http/handlers.js'
import {
  KnowledgeCheckCatalogueLive,
  KnowledgeCheckCatalogueRequestServices,
} from '~api/modules/content-catalogue/http/knowledge-check-catalogue.handlers.js'
import {
  OralCatalogueLive,
  OralCatalogueRequestServices,
} from '~api/modules/content-catalogue/http/oral-catalogue.handlers.js'
import {
  ContentCatalogueLive,
  ContentCatalogueRequestServices,
} from '~api/modules/content-catalogue/http/reference-catalogue.handlers.js'
import {
  WrittenCatalogueLive,
  WrittenCatalogueRequestServices,
} from '~api/modules/content-catalogue/http/written-catalogue.handlers.js'
import {
  ExamCalendarLive,
  ExamCalendarRequestServices,
} from '~api/modules/exam-calendar/http/handlers.js'
import { HealthLive, HealthRequestServices } from '~api/modules/health/http/handlers.js'
import { IdentityLive, IdentityRequestServices } from '~api/modules/identity/http/handlers.js'
import {
  ContentAssetsLive,
  ContentAssetsRequestServices,
} from '~api/modules/learning-content/http/content-assets.handlers.js'
import { SourcesLive, SourcesRequestServices } from '~api/modules/learning-content/http/handlers.js'
import {
  KnowledgeCheckDraftsLive,
  KnowledgeCheckDraftsRequestServices,
} from '~api/modules/learning-content/http/knowledge-check-drafts.handlers.js'
import {
  OralDraftsLive,
  OralDraftsRequestServices,
} from '~api/modules/learning-content/http/oral-drafts.handlers.js'
import {
  WrittenDraftsLive,
  WrittenDraftsRequestServices,
} from '~api/modules/learning-content/http/written-drafts.handlers.js'
import {
  LearningXpLive,
  LearningXpRequestServices,
} from '~api/modules/learning-xp/http/handlers.js'
import {
  MaterialUpdatesLive,
  MaterialUpdatesRequestServices,
} from '~api/modules/material-updates/http/handlers.js'
import { MockExamsLive, MockExamsRequestServices } from '~api/modules/mock-exams/http/handlers.js'
import {
  NotificationsLive,
  NotificationsRequestServices,
} from '~api/modules/notifications/http/handlers.js'
import { OralStudyLive, OralStudyRequestServices } from '~api/modules/oral-study/http/handlers.js'
import { PathResetLive, PathResetRequestServices } from '~api/modules/path-reset/http/handlers.js'
import {
  PreparationLive,
  PreparationRequestServices,
} from '~api/modules/preparation/http/handlers.js'
import { ProfilesLive, ProfilesRequestServices } from '~api/modules/profiles/http/handlers.js'
import {
  QualificationPathsLive,
  QualificationPathsRequestServices,
} from '~api/modules/qualification-paths/http/handlers.js'
import {
  QualificationProcessLive,
  QualificationProcessRequestServices,
} from '~api/modules/qualification-process/http/handlers.js'
import { RankingsLive, RankingsRequestServices } from '~api/modules/rankings/http/handlers.js'
import {
  StaffBootstrapLive,
  StaffLive,
  StaffRequestServices,
} from '~api/modules/staff/http/handlers.js'
import { StreakLive, StreakRequestServices } from '~api/modules/streak/http/handlers.js'
import {
  SubmissionsLive,
  SubmissionsRequestServices,
} from '~api/modules/submissions/http/handlers.js'
import { WorkItemsLive, WorkItemsRequestServices } from '~api/modules/work-items/http/handlers.js'
import { StudyLive, StudyRequestServices } from '~api/modules/written-study/http/handlers.js'

export const ApiLive = HttpApiBuilder.layer(Api).pipe(
  Layer.provide(
    Layer.mergeAll(
      HealthLive,
      IdentityLive,
      PreparationLive,
      StudyLive,
      OralStudyLive,
      MockExamsLive,
      QualificationPathsLive,
      ExamCalendarLive,
      StreakLive,
      LearningXpLive,
      ProfilesLive,
      RankingsLive,
      PathResetLive,
      SourcesLive,
      ContentAssetsLive,
      WrittenDraftsLive,
      OralDraftsLive,
      ContentCatalogueLive,
      WrittenCatalogueLive,
      OralCatalogueLive,
      KnowledgeCheckDraftsLive,
      KnowledgeCheckCatalogueLive,
      QualificationProcessLive,
      SubmissionsLive,
      NotificationsLive,
      MaterialUpdatesLive,
      AccountDeletionLive,
      WorkItemsLive,
      StaffLive,
      StaffBootstrapLive,
    ).pipe(Layer.provide(AuthenticationLive)),
  ),
  HttpRouter.provideRequest(
    Layer.mergeAll(
      HealthRequestServices,
      IdentityRequestServices,
      PreparationRequestServices,
      StudyRequestServices,
      OralStudyRequestServices,
      MockExamsRequestServices,
      QualificationPathsRequestServices,
      ExamCalendarRequestServices,
      StreakRequestServices,
      LearningXpRequestServices,
      ProfilesRequestServices,
      RankingsRequestServices,
      PathResetRequestServices,
      SourcesRequestServices,
      ContentAssetsRequestServices,
      WrittenDraftsRequestServices,
      OralDraftsRequestServices,
      ContentCatalogueRequestServices,
      WrittenCatalogueRequestServices,
      OralCatalogueRequestServices,
      KnowledgeCheckDraftsRequestServices,
      KnowledgeCheckCatalogueRequestServices,
      QualificationProcessRequestServices,
      SubmissionsRequestServices,
      NotificationsRequestServices,
      MaterialUpdatesRequestServices,
      AccountDeletionRequestServices,
      WorkItemsRequestServices,
      StaffRequestServices,
    ),
  ),
)
