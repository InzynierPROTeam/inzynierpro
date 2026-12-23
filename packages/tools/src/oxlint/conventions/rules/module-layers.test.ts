import { RuleTester } from 'oxlint/plugins-dev'

import { moduleLayersRule } from './module-layers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (name: string) => `/repo/packages/backend/src/modules/preparation/${name}`

tester.run('conventions/module-layers', moduleLayersRule, {
  valid: [
    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { AccountPolicy } from '~backend/modules/identity/public.js'",
    },
    {
      filename: file('domain/PreparationModel.ts'),
      code: "import { AccountStatus } from '../../identity/public.js'",
    },
    {
      filename: file('layers.ts'),
      code: "import { Access } from './application/AccessService.js'",
    },
    { filename: file('application/AccessService.ts'), code: '' },
    { filename: file('application/AccessQueue.ts'), code: '' },
    { filename: file('application/AccessProjection.ts'), code: '' },

    { filename: file('domain/nested/GoalModel.ts'), code: '' },
    { filename: file('domain/GoalChangedEvent.ts'), code: '' },
    { filename: file('application/reminders/SendJob.ts'), code: '' },
    { filename: file('application/reminders/GoalChangedEventHandler.ts'), code: '' },
    {
      filename: file('infrastructure/editor/HttpContentClient.ts'),
      code: "import { HttpClient } from 'effect/http'",
    },
    { filename: file('infrastructure/cache/RedisGoalReader.ts'), code: '' },
    { filename: file('infrastructure/AuthProfileRepository.ts'), code: '' },
    { filename: file('infrastructure/S3FileStorageService.ts'), code: '' },
    { filename: file('infrastructure/GoalStatements.ts'), code: '' },
    { filename: file('http/goal/GoalMappers.ts'), code: '' },
    { filename: file('http/goal/GoalErrors.ts'), code: '' },

    { filename: file('domain/PreparationModel.ts'), code: "import { Schema } from 'effect'" },
    {
      filename: file('domain/PreparationModel.ts'),
      code: "import { Specialization } from '~backend/modules/qualification-paths/domain/QualificationPathModel.js'",
    },
    { filename: file('domain/Errors.ts'), code: 'export const value = 1' },
    {
      filename: '/repo/packages/backend/src/modules/written-study/domain/SessionPreviewRules.ts',
      code: '',
    },
    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { GoalChange } from '../domain/PreparationModel.js'; import { ExamCalendarReader } from '~backend/modules/exam-calendar/application/ExamCalendarReader.js'",
    },
    {
      filename: file('application/Errors.ts'),
      code: "import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'",
    },
    {
      filename: file('http/Handlers.ts'),
      code: "import type { PreparationRepository } from '../application/PreparationRepository.js'",
    },
    {
      filename: file('application/PreparationReader.ts'),
      code: "import type { CursorPage } from '~backend/database/CursorPagination.js'",
    },
    {
      filename: file('infrastructure/SqlPreparationReader.ts'),
      code: "import { SqlClient } from 'effect/sql'; import { PreparationReader } from '../application/PreparationReader.js'",
    },
    {
      filename: file('http/Handlers.ts'),
      code: "import { Api } from '@inzpro/api-contracts/api'; import { HttpApiBuilder } from 'effect/http-api'; import { ExamCalendarReaderLive } from '~backend/modules/exam-calendar/infrastructure/SqlExamCalendarReader.js'",
    },
    {
      filename: file('http/Mappers.ts'),
      code: "import { toSpecializationDto } from '~backend/modules/qualification-paths/http/Mappers.js'",
    },
    { filename: file('http/AccountHandlers.ts'), code: '' },
    {
      filename: file('http/Errors.ts'),
      code: "import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'",
    },
    {
      filename: file('http/onboarding.test.ts'),
      code: "import { SqlClient } from 'effect/sql'",
    },
    {
      filename: file('domain/PreparationModel.test.ts'),
      code: "import { UserExamGoal } from '@inzpro/api-contracts/modules/preparation/responses'",
    },
    {
      filename: '/repo/packages/backend/src/database/CursorPagination.ts',
      code: "import 'effect/sql'",
    },
    {
      filename:
        '/repo/packages/backend/src/modules/written-study/application/StartSessionCommand.ts',
      code: "import { PreparationPolicy } from '~backend/modules/preparation/application/PreparationPolicy.js'",
    },
    {
      filename: '/repo/packages/backend/src/modules/written-study/http/Handlers.ts',
      code: "import { PreparationReaderLive } from '../../preparation/infrastructure/SqlPreparationReader.js'",
    },
    {
      filename: '/repo/packages/backend/src/modules/exam-calendar/http/Handlers.test.ts',
      code: "import { startTestApi } from '~backend/modules/written-study/http/Handlers.js'",
    },
    {
      filename: '/repo/packages/backend/src/modules/written-study/http/StudyMappers.ts',
      code: "import { toResolvedRichContentDto } from '~backend/modules/learning-content/http/SharedResponseMapper.js'",
    },
  ],
  invalid: [
    {
      filename:
        '/repo/packages/backend/src/modules/written-study/application/StartSessionCommand.ts',
      code: "import { toResolvedRichContentDto } from '~backend/modules/learning-content/http/SharedResponseMapper.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { AccountRepository } from '~backend/modules/identity/public.js'",
      errors: [{ messageId: 'foreignRepository' }],
    },
    {
      filename: file('http/Handlers.ts'),
      code: "import type { AccountRepository } from '~backend/modules/identity/public.js'",
      errors: [{ messageId: 'foreignRepository' }],
    },
    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { StudyAccess } from '~backend/modules/written-study/public.js'",
      errors: [{ messageId: 'module', data: { module: 'preparation', target: 'written-study' } }],
    },
    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { PreparationAccess } from '../public.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('layers.ts'),
      code: "import { layer } from './infrastructure/SqlAccessRepository.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('layers.ts'),
      code: "import { Access } from '~backend/modules/staff/application/AccessService.js'",
      errors: [{ messageId: 'inward' }],
    },

    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { ExamCalendarRepository } from '~backend/modules/exam-calendar/application/ExamCalendarRepository.js'",
      errors: [{ messageId: 'foreignRepository', data: { target: 'exam-calendar' } }],
    },
    {
      filename: file('infrastructure/SqlPreparationReader.ts'),
      code: "import type { ExamCalendarRepository } from '../../exam-calendar/application/ExamCalendarRepository.js'",
      errors: [{ messageId: 'foreignRepository', data: { target: 'exam-calendar' } }],
    },
    {
      filename: file('http/Handlers.ts'),
      code: "import type { ExamCalendarRepository } from '~backend/modules/exam-calendar/application/ExamCalendarRepository.js'",
      errors: [{ messageId: 'foreignRepository', data: { target: 'exam-calendar' } }],
    },
    {
      filename: file('application/goals/ChangeCommand.ts'),
      code: "import { Goal } from '../../infrastructure/goals/SqlGoalRepository.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('domain/goals/ChangeRules.ts'),
      code: "import { Goal } from '../../application/goals/GoalQuery.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('infrastructure/editor/HttpContentClient.ts'),
      code: "import { HttpApiBuilder } from 'effect/http-api'",
      errors: [{ messageId: 'transport' }],
    },

    { filename: file('PreparationModel.ts'), code: '', errors: [{ messageId: 'layer' }] },
    { filename: file('models/preparation.ts'), code: '', errors: [{ messageId: 'layer' }] },
    {
      filename: file('domain/PreparationModel.ts'),
      code: "import { UserExamGoal } from '@inzpro/api-contracts/modules/preparation/responses'",
      errors: [{ messageId: 'contracts' }],
    },
    {
      filename: file('application/GoalHistoryQuery.ts'),
      code: "import type { CursorPagination } from '@inzpro/api-contracts/utils/pagination'",
      errors: [{ messageId: 'contracts' }],
    },
    {
      filename: file('infrastructure/SqlPreparationReader.ts'),
      code: "import { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'",
      errors: [{ messageId: 'contracts' }],
    },
    {
      filename: file('domain/PreparationModel.ts'),
      code: "import { PreparationReader } from '../application/PreparationReader.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('domain/PreparationModel.ts'),
      code: "import { mapCursorPage } from '~backend/database/CursorPagination.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { PreparationRepositoryLive } from '../infrastructure/SqlPreparationRepository.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('application/ChangeGoalCommand.ts'),
      code: "import { toGoalChange } from '../http/Mappers.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('infrastructure/SqlPreparationReader.ts'),
      code: "import { ExamCalendarReaderLive } from '~backend/modules/exam-calendar/infrastructure/SqlExamCalendarReader.js'",
      errors: [{ messageId: 'inward' }],
    },
    {
      filename: file('domain/Errors.ts'),
      code: "import type { SqlError } from 'effect/sql'",
      errors: [{ messageId: 'database' }],
    },
    {
      filename: file('application/Errors.ts'),
      code: "import type { SqlError } from 'effect/sql'",
      errors: [{ messageId: 'database' }],
    },
    {
      filename: file('application/Errors.ts'),
      code: "import type { PersistedQueue } from 'effect/persistence'",
      errors: [{ messageId: 'database' }],
    },
    {
      filename: file('http/Handlers.ts'),
      code: "import { PreparationRepository } from '../application/PreparationRepository.js'",
      errors: [{ messageId: 'repository' }],
    },
    {
      filename: file('http/Handlers.ts'),
      code: "import { PreparationRepository } from '~backend/modules/preparation/application/PreparationRepository.js'",
      errors: [{ messageId: 'repository' }],
    },
    {
      filename: file('application/PreparationReader.ts'),
      code: "import { SqlClient } from 'effect/sql'",
      errors: [{ messageId: 'database' }],
    },
    {
      filename: file('application/ArchivePathCommand.ts'),
      code: "import { HttpApiBuilder } from 'effect/http-api'",
      errors: [{ messageId: 'transport' }],
    },
    {
      filename: file('application/ArchivePathCommand.ts'),
      code: "import { AuthenticationLive } from '~backend/runtime/http/Authentication.js'",
      errors: [{ messageId: 'transport' }],
    },
    {
      filename: file('application/ArchivePathCommand.ts'),
      code: "import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'",
      errors: [{ messageId: 'module', data: { module: 'preparation', target: 'written-study' } }],
    },
    {
      filename: file('domain/PreparationModel.ts'),
      code: "import type { SessionId } from '../../written-study/domain/StudySessionModel.js'",
      errors: [{ messageId: 'module', data: { module: 'preparation', target: 'written-study' } }],
    },
    {
      filename: '/repo/packages/backend/src/modules/exam-calendar/http/Handlers.ts',
      code: "import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'",
      errors: [{ messageId: 'module', data: { module: 'exam-calendar', target: 'preparation' } }],
    },
  ],
})
