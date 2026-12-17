import { Api } from '@inzpro/api-contracts/api'
import { Layer } from 'effect'
import { HttpRouter } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { application } from '~api/layers.js'
import * as Authentication from '~api/middleware/authentication.js'
import * as AccountDeletion from '~api/modules/account-deletion/http/handlers.js'
import * as KnowledgeCheckCatalogue from '~api/modules/content-catalogue/http/knowledge-check-catalogue.handlers.js'
import * as OralCatalogue from '~api/modules/content-catalogue/http/oral-catalogue.handlers.js'
import * as ContentCatalogue from '~api/modules/content-catalogue/http/reference-catalogue.handlers.js'
import * as WrittenCatalogue from '~api/modules/content-catalogue/http/written-catalogue.handlers.js'
import * as ExamCalendar from '~api/modules/exam-calendar/http/handlers.js'
import * as Health from '~api/modules/health/http/handlers.js'
import * as Identity from '~api/modules/identity/http/handlers.js'
import * as AdminSources from '~api/modules/learning-content/http/admin-sources.handlers.js'
import * as ContentAssets from '~api/modules/learning-content/http/content-assets.handlers.js'
import * as Sources from '~api/modules/learning-content/http/handlers.js'
import * as KnowledgeCheckDrafts from '~api/modules/learning-content/http/knowledge-check-drafts.handlers.js'
import * as LearningXp from '~api/modules/learning-xp/http/handlers.js'
import * as MaterialUpdates from '~api/modules/material-updates/http/handlers.js'
import * as MockExams from '~api/modules/mock-exams/http/handlers.js'
import * as Notifications from '~api/modules/notifications/http/handlers.js'
import * as OralStudy from '~api/modules/oral-study/http/handlers.js'
import * as PathReset from '~api/modules/path-reset/http/handlers.js'
import * as Preparation from '~api/modules/preparation/http/handlers.js'
import * as Profiles from '~api/modules/profiles/http/handlers.js'
import * as QualificationPaths from '~api/modules/qualification-paths/http/handlers.js'
import * as QualificationProcess from '~api/modules/qualification-process/http/handlers.js'
import * as Rankings from '~api/modules/rankings/http/handlers.js'
import * as SourceEditorial from '~api/modules/source-editorial/http/handlers.js'
import * as StaffBootstrap from '~api/modules/staff/http/bootstrap.handlers.js'
import * as Staff from '~api/modules/staff/http/handlers.js'
import * as Streak from '~api/modules/streak/http/handlers.js'
import * as Submissions from '~api/modules/submission-processing/http/handlers.js'
import * as OralDrafts from '~api/modules/work-drafts/http/oral-drafts.handlers.js'
import * as WrittenDrafts from '~api/modules/work-drafts/http/written-drafts.handlers.js'
import * as WorkItems from '~api/modules/work-items/http/handlers.js'
import * as Study from '~api/modules/written-study/http/handlers.js'

export const layer = HttpApiBuilder.layer(Api).pipe(
  Layer.provide(
    Layer.mergeAll(
      Health.layer,
      Identity.layer,
      Preparation.layer,
      Study.layer,
      OralStudy.layer,
      MockExams.layer,
      QualificationPaths.layer,
      ExamCalendar.layer,
      Streak.layer,
      LearningXp.layer,
      Profiles.layer,
      Rankings.layer,
      PathReset.layer,
      Sources.layer,
      AdminSources.layer,
      SourceEditorial.layer,
      ContentAssets.layer,
      WrittenDrafts.layer,
      OralDrafts.layer,
      ContentCatalogue.layer,
      WrittenCatalogue.layer,
      OralCatalogue.layer,
      KnowledgeCheckDrafts.layer,
      KnowledgeCheckCatalogue.layer,
      QualificationProcess.layer,
      Submissions.layer,
      Notifications.layer,
      MaterialUpdates.layer,
      AccountDeletion.layer,
      WorkItems.layer,
      Staff.layer,
      StaffBootstrap.layer,
    ).pipe(Layer.provide(Authentication.layer)),
  ),
  HttpRouter.provideRequest(application),
)
