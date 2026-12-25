import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import {
  backendModuleDependencies,
  backendRoots,
  crossOwnerReads,
  crossOwnerWrites,
  legacyModules,
  workflowDependencies,
} from '../oxlint/architecture-policy.ts'
import { classifyBackendPath } from '../oxlint/backend-source.ts'
import { backendFileRole } from '../oxlint/source-role-policy.ts'

const root = new URL('../../../../', import.meta.url)
const moduleFolder = 'packages/backend/src/modules'
const workflowFolder = 'packages/backend/src/workflows'
const writeModel = /\/infrastructure\/persistence\/(?:Sql\w*Repository|\w*Statements)\.ts$/
const readModel = /\/infrastructure\/persistence\/(?:Sql\w*Reader|\w*Statements)\.ts$/

const exists = (path: string) => existsSync(new URL(path, root))

const sourceFiles = (folder: string) => {
  if (!exists(folder)) {
    return []
  }

  const listed = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '--', `${folder}/src`],
    { cwd: root, encoding: 'utf8' },
  )

  return listed.split('\n').filter(path => path !== '' && exists(path))
}

const withoutRole = (backendRoot: string, paths: ReadonlyArray<string>) =>
  paths.filter(path => {
    const source = path.slice(`${backendRoot}/src/`.length)

    return !classifyBackendPath(source).legacy && !backendFileRole(backendRoot, source).accepted
  })

const applicationRole =
  /(?:Command|Query|Service|Job|EventHandler|Projection|Errors|Queue|AccountData)\.ts$/

const applicationFile = /^packages\/backend\/src\/(?:modules|workflows)\/[^/]+\/application\//

const unsuffixedApplicationFiles = (paths: ReadonlyArray<string>) =>
  paths.filter(
    path =>
      applicationFile.test(path) &&
      !path.includes('/application/ports/') &&
      !path.endsWith('.test.ts') &&
      !applicationRole.test(path) &&
      !classifyBackendPath(path.slice('packages/backend/src/'.length)).legacy,
  )

const accountDataContribution = /\breadonly (?:forgetAccount|resetPath):/

const misnamedAccountData = (paths: ReadonlyArray<string>) =>
  paths.filter(
    path =>
      applicationFile.test(path) &&
      !path.includes('/application/ports/') &&
      !path.endsWith('AccountData.ts') &&
      !classifyBackendPath(path.slice('packages/backend/src/'.length)).legacy &&
      accountDataContribution.test(readFileSync(new URL(path, root), 'utf8')),
  )

const workflowHelpers = {
  'material-updates': ['PathMaterialUpdate'],
  'source-editorial': ['ReferenceCheckOpening', 'ReferenceCheckResolution'],
}

const helpers = {
  'editorial-work': [
    'EditionReviewItems',
    'EditionReviewWork',
    'ReferenceCheckRecords',
    'ReferenceChecks',
    'WorkIntake',
    'WorkItemSources',
    'WorkItems',
  ],
  submissions: [
    'SubmissionDescription',
    'SubmissionIntake',
    'SubmissionOutcomes',
    'SubmissionRedactions',
    'SubmissionsForEditors',
  ],
  gamification: ['AccountProgress', 'LearningRewards', 'StreakProgress'],
  learning: ['DailyPlans', 'ReviewScheduler'],
  'mock-exams': [
    'AttemptCreation',
    'AttemptExpiry',
    'AttemptFinalization',
    'AttemptTransition',
    'AttemptView',
    'EditableAttemptQuestion',
    'ExamBlueprintPublication',
    'LockedExamAccess',
  ],
  identity: ['AccountDeletion', 'AccountSessions', 'UserLocks', 'UserProfiles'],
  notifications: ['NotificationDelivery'],
  'oral-study': ['OralEvidence', 'SessionPreviewReading', 'StudyProgress', 'StudySessionStart'],
  preparation: ['CurrentChecklist', 'LearnerPaths', 'PathAssignments', 'PreparationAccess'],
  qualifications: [
    'ChamberContacts',
    'ExamCalendar',
    'ExamSelection',
    'OfficialProcess',
    'QualificationPaths',
  ],
  sources: [
    'DocumentIdentity',
    'EditionComparisons',
    'EditionDraft',
    'EditionPublication',
    'EditionReviews',
    'EliBuildProgressReading',
    'EliImportLoading',
    'EliImportStoring',
    'PathDocumentPdf',
    'ReferenceDocuments',
  ],
  'learning-content': [
    'DraftContent',
    'EditedQuestions',
    'EditorialQuestions',
    'OralQuestionDrafts',
    'PublishedQuestionRevisions',
    'QuestionPaths',
    'WrittenQuestionDrafts',
  ],
  staff: [
    'StaffAccess',
    'StaffAccessSaving',
    'StaffChanges',
    'TeamAccessReplacement',
    'TeamMemberLookup',
  ],
  'written-study': [
    'SessionPreviewReading',
    'StudyProgress',
    'StudySessionStart',
    'WrittenEvidence',
    'WrittenQuestionAnnotations',
  ],
}

describe('application files', () => {
  it('reports a file without a role suffix', () => {
    const paths = [
      `${moduleFolder}/written-study/application/ListDocuments.ts`,
      `${moduleFolder}/written-study/application/ListDocumentsQuery.ts`,
      `${moduleFolder}/written-study/application/ports/StudyReader.ts`,
    ]

    expect(unsuffixedApplicationFiles(paths)).toEqual([paths[0]])
  })

  it('names what clears an account or resets a path after its module', () => {
    expect(misnamedAccountData(sourceFiles('packages/backend'))).toEqual([])
  })

  it('has no role suffix only where listed, as such a file is not checked to be read-only', () => {
    const expected = [
      ...Object.entries(helpers).flatMap(([name, files]) =>
        files.map(file => `${moduleFolder}/${name}/application/${file}.ts`),
      ),
      ...Object.entries(workflowHelpers).flatMap(([name, files]) =>
        files.map(file => `${workflowFolder}/${name}/application/${file}.ts`),
      ),
    ]

    expect(unsuffixedApplicationFiles(sourceFiles('packages/backend')).toSorted()).toEqual(
      expected.toSorted(),
    )
  })
})

describe('backend layout', () => {
  it('reports a file of any type that has no role', () => {
    const [legacy = ''] = legacyModules

    expect(
      withoutRole('packages/backend', [
        'packages/backend/src/modules/gamification/domain/Streak.ts',
        'packages/backend/src/seed/assets/excerpt.pdf',
        `packages/backend/src/modules/${legacy}/domain/old.model.ts`,
        'packages/backend/src/modules/gamification/domain/streaks.json',
        'packages/backend/src/modules/gamification/infrastructure/persistence/Streak.sql',
        'packages/backend/src/styles.css',
        'packages/backend/src/runtime/email/Font.woff2',
      ]),
    ).toEqual([
      'packages/backend/src/modules/gamification/domain/streaks.json',
      'packages/backend/src/modules/gamification/infrastructure/persistence/Streak.sql',
      'packages/backend/src/styles.css',
      'packages/backend/src/runtime/email/Font.woff2',
    ])
  })

  it.each(backendRoots)('gives every file in %s a role', backendRoot => {
    const files = sourceFiles(backendRoot)

    expect(files).not.toEqual([])
    expect(withoutRole(backendRoot, files)).toEqual([])
  })

  it('identifies everything outside legacy modules as part of the backend', () => {
    expect(
      sourceFiles('packages/backend').filter(
        path =>
          path.endsWith('.ts') &&
          !classifyBackendPath(path.slice('packages/backend/src/'.length)).legacy &&
          readFileSync(new URL(path, root), 'utf8').includes("'api/"),
      ),
    ).toEqual([])
  })

  it('lists only legacy modules that still exist', () => {
    expect(legacyModules.filter(name => !exists(`${moduleFolder}/${name}`))).toEqual([])
  })

  it('names every table file after its owner', () => {
    const owners = [
      ...Object.keys(backendModuleDependencies),
      ...Object.keys(workflowDependencies),
      ...legacyModules,
      'storage',
    ]

    const tables = 'packages/backend/src/database/tables/'

    expect(
      sourceFiles('packages/backend')
        .filter(path => path.startsWith(tables) && !path.endsWith('.test.ts'))
        .filter(path => !owners.includes(path.slice(tables.length, -'.ts'.length))),
    ).toEqual([])
  })

  it('lists cross-owner reads only for existing read models, each with a reason', () => {
    expect(
      crossOwnerReads.filter(
        ({ reader, reason }) =>
          !readModel.test(reader) || !exists(`packages/backend/src/${reader}`) || reason === '',
      ),
    ).toEqual([])
  })

  it('lists cross-owner writes only for existing writers, each with a reason', () => {
    expect(
      crossOwnerWrites.filter(
        ({ writer, reason }) =>
          !writeModel.test(writer) || !exists(`packages/backend/src/${writer}`) || reason === '',
      ),
    ).toEqual([])
  })
})
