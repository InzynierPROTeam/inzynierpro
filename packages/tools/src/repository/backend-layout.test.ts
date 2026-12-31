import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import {
  backendModuleDependencies,
  backendRoots,
  crossOwnerReads,
  crossOwnerWrites,
  testFilePattern,
  workflowDependencies,
} from '../oxlint/architecture-policy.ts'
import { backendFileRole } from '../oxlint/source-role-policy.ts'

const root = new URL('../../../../', import.meta.url)
const moduleFolder = 'packages/backend/src/modules'
const workflowFolder = 'packages/backend/src/workflows'

const writeModel =
  /\/infrastructure\/persistence\/(?:[^/]+\/)?(?:Sql\w*Repository|\w*Statements)\.ts$/

const readModel = /\/infrastructure\/persistence\/(?:[^/]+\/)?(?:Sql\w*Reader|\w*Statements)\.ts$/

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

    return !backendFileRole(backendRoot, source).accepted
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
      !applicationRole.test(path),
  )

const accountDataContribution = /\breadonly (?:forgetAccount|resetPath):/

const misnamedAccountData = (paths: ReadonlyArray<string>) =>
  paths.filter(
    path =>
      applicationFile.test(path) &&
      !path.includes('/application/ports/') &&
      !path.endsWith('AccountData.ts') &&
      accountDataContribution.test(readFileSync(new URL(path, root), 'utf8')),
  )

const moduleAreas = new Map([
  ['content-catalogue', ['written', 'oral', 'reference']],
  ['editorial-work', ['guidelines', 'work-items']],
  ['learning-content', ['written', 'oral', 'knowledge-check']],
  ['oral-study', ['session', 'review', 'material', 'personal', 'quiz']],
  ['sources', ['documents', 'editions', 'eli-import', 'source-pdf', 'reading', 'syllabi']],
  ['written-study', ['session', 'review', 'material', 'personal']],
])

const areaFile =
  /^packages\/backend\/src\/(?:modules|workflows)\/([^/]+)\/(?:domain|application(?!\/ports\/)|infrastructure\/persistence)\/(.+)\/[^/]+$/

const testFile = new RegExp(testFilePattern)

const smallestArea = 3

const misplacedAreas = (paths: ReadonlyArray<string>) => {
  const folders = new Map<string, { known: boolean; files: number }>()

  for (const path of paths) {
    const [, name = '', area] = areaFile.exec(path) ?? []

    if (area === undefined) {
      continue
    }

    const folder = path.slice(0, path.lastIndexOf('/'))
    const known = moduleAreas.get(name)?.includes(area) === true
    const files = (folders.get(folder)?.files ?? 0) + (testFile.test(path) ? 0 : 1)

    folders.set(folder, { known, files })
  }

  return [...folders].flatMap(([folder, { known, files }]) =>
    known && files >= smallestArea ? [] : [folder],
  )
}

const workflowHelpers = {
  'content-proposals': ['ProposalRecording', 'QuestionFix'],
  'material-updates': ['PathMaterialUpdate'],
  'source-editorial': ['ReferenceCheckOpening', 'ReferenceCheckResolution'],
}

const helpers = {
  'editorial-work': [
    'CandidateConversions',
    'work-items/ChamberDataWork',
    'work-items/ChamberProposalWork',
    'work-items/EditionReviewItems',
    'work-items/EditionReviewWork',
    'work-items/SyllabusReviewItems',
    'work-items/SyllabusReviewWork',
    'ReferenceCheckRecords',
    'ReferenceChecks',
    'work-items/WorkIntake',
    'work-items/ProposalWork',
    'guidelines/GuidelinesVersions',
    'work-items/WorkItemDescriptions',
    'work-items/WorkItemSources',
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
  notifications: ['ExamDateAnnouncements', 'NotificationDelivery'],
  'oral-study': [
    'OralEvidence',
    'session/SessionPreviewReading',
    'session/StudyProgress',
    'StudySessionStart',
  ],
  preparation: ['CurrentChecklist', 'LearnerPaths', 'PathAssignments', 'PreparationAccess'],
  qualifications: [
    'ChamberRecords',
    'ChamberUpdateProposalLookup',
    'ChamberUpdateProposals',
    'ChamberUpdates',
    'StageDateEditing',
    'ChamberDataAudit',
    'ChamberContacts',
    'ExamCalendar',
    'ExamSessionEditing',
    'ExamSelection',
    'OfficialProcess',
    'QualificationDirectory',
    'QualificationPaths',
  ],
  sources: [
    'documents/DocumentIdentity',
    'editions/EditionComparisons',
    'editions/EditionDiscarding',
    'editions/EditionDraft',
    'editions/EditionPublication',
    'editions/EditionReviews',
    'eli-import/EliBuildProgressReading',
    'eli-import/EliBuildStart',
    'eli-import/EliImportLoading',
    'eli-import/EliImportStoring',
    'reading/PathDocumentPdf',
    'syllabi/SyllabusConfirmation',
    'syllabi/SyllabusReviews',
    'ReferenceDocuments',
  ],
  'learning-content': [
    'DocumentQuestionPaths',
    'DraftContent',
    'ContentProposalLookup',
    'ContentProposals',
    'knowledge-check/KnowledgeCheckDrafts',
    'EditedQuestions',
    'EditorialQuestions',
    'oral/OralCategoryTree',
    'oral/RegionalLinks',
    'oral/OralQuestionDrafts',
    'PublishedQuestionRevisions',
    'QuestionPaths',
    'written/WrittenQuestionDrafts',
  ],
  staff: [
    'StaffAccess',
    'StaffAccessSaving',
    'StaffChanges',
    'TeamAccessReplacement',
    'TeamMemberLookup',
  ],
  'written-study': [
    'session/SessionPreviewReading',
    'session/StudyProgress',
    'StudySessionStart',
    'WrittenEvidence',
    'personal/WrittenQuestionAnnotations',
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
    expect(
      withoutRole('packages/backend', [
        'packages/backend/src/modules/gamification/domain/Streak.ts',
        'packages/backend/src/seed/assets/excerpt.pdf',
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

  it('gives no service an identifier of the former API layout', () => {
    expect(
      sourceFiles('packages/backend').filter(
        path => path.endsWith('.ts') && readFileSync(new URL(path, root), 'utf8').includes("'api/"),
      ),
    ).toEqual([])
  })

  it('reports an area folder that is unknown, nested or too small', () => {
    const module = `${moduleFolder}/written-study`

    const files = (folder: string) =>
      ['First', 'Second', 'Third'].map(name => `${module}/${folder}/${name}.ts`)

    expect(
      misplacedAreas([
        ...files('domain/session'),
        ...files('domain/scoring'),
        ...files('application/session/answers'),
        ...files('application/ports/session'),
        ...files('infrastructure/persistence/review'),
        ...files('infrastructure/persistence/quiz'),
        ...files('domain/review').slice(1),
        `${module}/domain/review/First.test.ts`,
        ...files('infrastructure/integrations/eli'),
      ]),
    ).toEqual([
      `${module}/domain/scoring`,
      `${module}/application/session/answers`,
      `${module}/infrastructure/persistence/quiz`,
      `${module}/domain/review`,
    ])
  })

  it('groups a layer only into the areas of its module, three files or more in each', () => {
    const files = sourceFiles('packages/backend')

    expect(files.filter(path => areaFile.test(path))).not.toEqual([])
    expect(misplacedAreas(files)).toEqual([])
  })

  it('names every table file after its owner', () => {
    const owners = [
      ...Object.keys(backendModuleDependencies),
      ...Object.keys(workflowDependencies),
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
