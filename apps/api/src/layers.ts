import { Layer } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import * as AccountDeletion from '~api/modules/account-deletion/layers.js'
import * as BackgroundJobs from '~api/modules/background-jobs/layers.js'
import * as ContentCatalogue from '~api/modules/content-catalogue/layers.js'
import * as ExamCalendar from '~api/modules/exam-calendar/layers.js'
import * as Health from '~api/modules/health/layers.js'
import * as Identity from '~api/modules/identity/layers.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import * as LearningXp from '~api/modules/learning-xp/layers.js'
import * as Learning from '~api/modules/learning/layers.js'
import * as MaterialUpdates from '~api/modules/material-updates/layers.js'
import * as MockExams from '~api/modules/mock-exams/layers.js'
import * as Notifications from '~api/modules/notifications/layers.js'
import * as OralStudy from '~api/modules/oral-study/layers.js'
import * as PathReset from '~api/modules/path-reset/layers.js'
import * as Preparation from '~api/modules/preparation/layers.js'
import * as Profiles from '~api/modules/profiles/layers.js'
import * as QualificationPaths from '~api/modules/qualification-paths/layers.js'
import * as QualificationProcess from '~api/modules/qualification-process/layers.js'
import * as Rankings from '~api/modules/rankings/layers.js'
import * as Staff from '~api/modules/staff/layers.js'
import * as Streak from '~api/modules/streak/layers.js'
import * as Submissions from '~api/modules/submissions/layers.js'
import * as WorkItems from '~api/modules/work-items/layers.js'
import * as WrittenStudy from '~api/modules/written-study/layers.js'

export const adapters = Layer.mergeAll(
  Transaction.layer,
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
  LearningContent.queues,
  MaterialUpdates.queues,
)

export const application = Layer.mergeAll(
  commands,
  AccountDeletion.auth,
  Profiles.auth,
  requestQueues,
  LearningContent.signing.pipe(Layer.provide(adapters)),
)
