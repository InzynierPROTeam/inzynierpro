import { HttpApi } from 'effect/http-api'
import { AccountDeletionApi } from '~api-contracts/modules/account-deletion/api.js'
import { CandidatesApi } from '~api-contracts/modules/candidates/api.js'
import { ChamberUpdatesApi } from '~api-contracts/modules/chamber-updates/api.js'
import { ConnectedAppsApi } from '~api-contracts/modules/connected-apps/api.js'
import { ContentCatalogueApi } from '~api-contracts/modules/content-catalogue/api.js'
import { ContentProposalsApi } from '~api-contracts/modules/content-proposals/api.js'
import { EditorialGuidelinesApi } from '~api-contracts/modules/editorial-guidelines/api.js'
import { AdminExamBlueprintsApi } from '~api-contracts/modules/exam-blueprints/api.js'
import { ExamCalendarApi } from '~api-contracts/modules/exam-calendar/api.js'
import { HealthCheckApi } from '~api-contracts/modules/health/api.js'
import { IdentityApi } from '~api-contracts/modules/identity/api.js'
import {
  KnowledgeCheckCatalogueApi,
  KnowledgeCheckDraftsApi,
} from '~api-contracts/modules/knowledge-check-content/api.js'
import {
  AdminSourcesApi,
  AdminSourcePdfsApi,
  SourceEditorialApi,
  ContentAssetsApi,
  SourcesApi,
  LinkedQuestionsApi,
} from '~api-contracts/modules/learning-content/api.js'
import { LearningXpApi } from '~api-contracts/modules/learning-xp/api.js'
import { MaterialUpdatesApi } from '~api-contracts/modules/material-updates/api.js'
import { MockExamsApi } from '~api-contracts/modules/mock-exams/api.js'
import { NotificationsApi } from '~api-contracts/modules/notifications/api.js'
import { AdminOralCategoriesApi } from '~api-contracts/modules/oral-categories/api.js'
import {
  OralCatalogueApi,
  OralDraftsApi,
  OralQuestionEditingApi,
} from '~api-contracts/modules/oral-content/api.js'
import { OralStudyApi } from '~api-contracts/modules/oral-study/api.js'
import { AdminPathCatalogueApi } from '~api-contracts/modules/path-catalogue/api.js'
import { PathResetApi } from '~api-contracts/modules/path-reset/api.js'
import { PreparationApi } from '~api-contracts/modules/preparation/api.js'
import { ProfileSettingsApi, ProfilesApi } from '~api-contracts/modules/profiles/api.js'
import { QualificationPathsApi } from '~api-contracts/modules/qualification-paths/api.js'
import { QualificationProcessApi } from '~api-contracts/modules/qualification-process/api.js'
import { RankingsApi } from '~api-contracts/modules/rankings/api.js'
import { StaffApi, StaffBootstrapApi } from '~api-contracts/modules/staff/api.js'
import { StreakApi } from '~api-contracts/modules/streak/api.js'
import { SubmissionIntakeApi, SubmissionsApi } from '~api-contracts/modules/submissions/api.js'
import { AdminSyllabiApi } from '~api-contracts/modules/syllabi/api.js'
import {
  WorkItemsApi,
  WorkReviewsApi,
  WorkSubmissionsApi,
} from '~api-contracts/modules/work-items/api.js'
import {
  WrittenCatalogueApi,
  WrittenDraftsApi,
  WrittenQuestionEditingApi,
} from '~api-contracts/modules/written-content/api.js'
import { StudyApi } from '~api-contracts/modules/written-study/api.js'

import { AdminChambersApi, AdminExamDatesApi } from './modules/admin-chambers/api.js'
import { AdminContactsApi } from './modules/admin-contacts/api.js'
import { AdminProcessApi } from './modules/admin-process/api.js'
import { PublicationBatchesApi } from './modules/publication-batches/api.js'

export class V1Api extends HttpApi.make('v1')
  .add(HealthCheckApi)
  .add(IdentityApi)
  .add(ConnectedAppsApi)
  .add(EditorialGuidelinesApi)
  .add(CandidatesApi)
  .add(PublicationBatchesApi)
  .add(ContentProposalsApi)
  .add(ChamberUpdatesApi)
  .add(PreparationApi)
  .add(QualificationPathsApi)
  .add(ExamCalendarApi)
  .add(StudyApi)
  .add(OralStudyApi)
  .add(MockExamsApi)
  .add(StreakApi)
  .add(LearningXpApi)
  .add(ProfileSettingsApi)
  .add(ProfilesApi)
  .add(RankingsApi)
  .add(PathResetApi)
  .add(SourcesApi)
  .add(LinkedQuestionsApi)
  .add(AdminSourcesApi)
  .add(AdminSourcePdfsApi)
  .add(SourceEditorialApi)
  .add(AdminSyllabiApi)
  .add(AdminExamBlueprintsApi)
  .add(AdminOralCategoriesApi)
  .add(AdminPathCatalogueApi)
  .add(AdminChambersApi)
  .add(AdminContactsApi)
  .add(AdminExamDatesApi)
  .add(AdminProcessApi)
  .add(ContentAssetsApi)
  .add(ContentCatalogueApi)
  .add(WrittenCatalogueApi)
  .add(WrittenDraftsApi)
  .add(WrittenQuestionEditingApi)
  .add(OralCatalogueApi)
  .add(OralDraftsApi)
  .add(OralQuestionEditingApi)
  .add(KnowledgeCheckCatalogueApi)
  .add(KnowledgeCheckDraftsApi)
  .add(QualificationProcessApi)
  .add(SubmissionIntakeApi)
  .add(SubmissionsApi)
  .add(NotificationsApi)
  .add(MaterialUpdatesApi)
  .add(AccountDeletionApi)
  .add(WorkItemsApi)
  .add(WorkReviewsApi)
  .add(WorkSubmissionsApi)
  .add(StaffApi)
  .add(StaffBootstrapApi)
  .prefix('/v1') {}
