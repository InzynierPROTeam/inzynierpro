export const packageDependencies = {
  utils: ['config', 'domain'],
  config: [],
  domain: [],
  'rich-content': ['domain'],
  'browser-utils': ['utils'],
  'react-utils': ['browser-utils', 'utils'],
  ui: ['react-utils', 'browser-utils', 'domain', 'rich-content', 'utils'],
  'mobile-ui': ['react-utils', 'utils'],
  'api-contracts': ['domain', 'rich-content', 'utils'],
  'api-client': ['api-contracts', 'rich-content', 'utils'],
  queries: ['api-client', 'api-contracts', 'domain', 'rich-content', 'utils'],
  db: ['utils'],
  redis: ['utils'],
  email: ['domain', 'config', 'utils', 'ui'],
  auth: ['db', 'redis', 'email', 'domain', 'config', 'utils'],
  'auth-client': ['utils'],
  testing: ['utils'],
  backend: [
    'api-contracts',
    'auth',
    'email',
    'domain',
    'rich-content',
    'db',
    'redis',
    'utils',
    'config',
  ],
  tools: [],
} as const

export const testDependencies = {
  backend: ['auth-client'],
} as const

const clientDependencies = [
  'api-contracts',
  'api-client',
  'auth-client',
  'queries',
  'domain',
  'rich-content',
  'utils',
  'browser-utils',
  'react-utils',
  'config',
]

export const applicationDependencies = {
  api: ['backend'],
  worker: ['backend'],
  platform: [...clientDependencies, 'ui'],
  e2e: ['api-contracts', 'auth-client'],
  admin: [...clientDependencies, 'ui'],
  web: [...clientDependencies, 'ui'],
  mobile: [...clientDependencies, 'mobile-ui'],
} as const

export const universalPackages = [
  'utils',
  'config',
  'domain',
  'rich-content',
  'api-contracts',
  'api-client',
  'auth-client',
]

export const testFilePattern = '\\.(test|spec)\\.[cm]?[jt]sx?$'

export const backendRoots = ['packages/backend', 'apps/api', 'apps/worker']

export const sharedResponseMapperPattern = /^Shared[A-Za-z0-9]*ResponseMapper\.ts$/

const studyModuleDependencies = [
  'identity',
  'preparation',
  'learning-content',
  'learning',
  'gamification',
]

export const backendModuleDependencies = {
  identity: ['staff'],
  staff: [],
  qualifications: ['staff'],
  preparation: ['identity', 'qualifications'],
  sources: ['preparation', 'qualifications', 'staff'],
  'learning-content': ['preparation', 'qualifications', 'staff', 'sources'],
  learning: [],
  notifications: ['identity'],
  gamification: ['identity', 'notifications', 'learning'],
  'written-study': studyModuleDependencies,
  'oral-study': studyModuleDependencies,
  'mock-exams': [...studyModuleDependencies, 'written-study', 'qualifications', 'staff'],
  submissions: [
    'identity',
    'preparation',
    'qualifications',
    'learning-content',
    'notifications',
    'gamification',
  ],
  'editorial-work': ['staff', 'qualifications', 'learning-content'],
  'public-profile': ['identity', 'preparation', 'gamification'],
  'content-catalogue': ['staff', 'sources', 'learning-content'],
} as const satisfies Record<string, ReadonlyArray<string>>

export const workflowDependencies = {
  'editorial-publishing': ['staff', 'sources', 'learning-content', 'editorial-work', 'submissions'],
  'content-proposals': ['staff', 'sources', 'learning-content', 'editorial-work'],
  'source-editorial': ['staff', 'sources', 'learning-content', 'editorial-work'],
  'submission-processing': [
    'identity',
    'staff',
    'qualifications',
    'preparation',
    'learning-content',
    'gamification',
    'notifications',
    'submissions',
    'editorial-work',
  ],
  'material-updates': ['qualifications', 'preparation', 'learning-content', 'notifications'],
  'chamber-data-checks': ['qualifications', 'editorial-work'],
  'chamber-update-proposals': [
    'staff',
    'qualifications',
    'preparation',
    'notifications',
    'editorial-work',
  ],
  'exam-date-changes': ['staff', 'qualifications', 'preparation', 'notifications'],
  'path-reset': ['identity', 'preparation', 'written-study', 'oral-study', 'mock-exams'],
  'account-deletion': [
    'identity',
    'staff',
    'preparation',
    'learning-content',
    'written-study',
    'oral-study',
    'mock-exams',
    'gamification',
    'notifications',
    'submissions',
    'editorial-work',
  ],
} as const satisfies Record<string, ReadonlyArray<string>>

export type CrossOwnerRead = {
  readonly reader: string
  readonly owners: ReadonlyArray<string>
  readonly reason: string
}

export const crossOwnerReads: ReadonlyArray<CrossOwnerRead> = [
  {
    reader: 'modules/editorial-work/infrastructure/persistence/CandidateReadStatements.ts',
    owners: ['learning-content', 'qualifications'],
    reason:
      'Resolve linked drafts and match imported path codes to the selected qualification path.',
  },
  {
    reader: 'modules/editorial-work/infrastructure/persistence/CandidateStatements.ts',
    owners: ['learning-content', 'qualifications', 'sources'],
    reason:
      'Match recommended qualifications to current document and category scope and validate duplicate question targets.',
  },
  {
    reader:
      'modules/learning-content/infrastructure/persistence/oral/OralCategoryReadStatements.ts',
    owners: ['sources'],
    reason:
      'Category management displays document titles and assigns document roots according to current path scope.',
  },
  {
    reader: 'workflows/material-updates/infrastructure/persistence/MaterialUpdateReadStatements.ts',
    owners: ['learning-content', 'sources'],
    reason:
      'A material update collects what was published or withdrawn on a path and lists those questions in study order.',
  },
  {
    reader: 'modules/qualifications/infrastructure/persistence/PathCatalogueReadStatements.ts',
    owners: ['preparation'],
    reason: 'The path catalogue shows how many learners are assigned to each path.',
  },
  {
    reader: 'workflows/source-editorial/infrastructure/persistence/SyllabusImpactReadStatements.ts',
    owners: ['learning-content', 'mock-exams'],
    reason:
      'The review of a syllabus warns about documents without questions and blueprints it cannot fill.',
  },
  {
    reader:
      'workflows/editorial-publishing/infrastructure/persistence/PublicationBatchStatements.ts',
    owners: ['editorial-work', 'learning-content', 'sources'],
    reason:
      'Publication groups verified drafts by document or category and counts candidate decisions since the latest publication.',
  },
  {
    reader: 'modules/content-catalogue/infrastructure/persistence/CatalogueReadStatements.ts',
    owners: [
      'editorial-work',
      'identity',
      'learning-content',
      'qualifications',
      'sources',
      'submissions',
    ],
    reason: 'The team sees the open work, the cited editions and the paths of any content.',
  },
  {
    reader:
      'modules/content-catalogue/infrastructure/persistence/WrittenCatalogueReadStatements.ts',
    owners: ['editorial-work', 'identity', 'learning-content', 'sources', 'written-study'],
    reason:
      'The written catalogue filters questions by state and open work and shows learner statistics.',
  },
  {
    reader: 'modules/content-catalogue/infrastructure/persistence/OralCatalogueReadStatements.ts',
    owners: ['editorial-work', 'identity', 'learning-content', 'oral-study', 'qualifications'],
    reason:
      'The oral catalogue filters questions by state and open work and shows learner statistics.',
  },
  {
    reader:
      'modules/content-catalogue/infrastructure/persistence/KnowledgeCheckCatalogueReadStatements.ts',
    owners: ['editorial-work', 'learning-content'],
    reason: 'Knowledge checks are listed with their open work and whether they need reapproval.',
  },
  {
    reader:
      'modules/content-catalogue/infrastructure/persistence/ReferenceCatalogueReadStatements.ts',
    owners: ['sources', 'storage'],
    reason: 'The team picks documents, units and paths when it writes a question.',
  },
  {
    reader: 'modules/editorial-work/infrastructure/persistence/WorkItemReadStatements.ts',
    owners: ['identity', 'staff', 'qualifications'],
    reason:
      'The work queue names its assignees, those who may take work and the path of each source.',
  },
  {
    reader: 'modules/learning-content/infrastructure/persistence/ContentProposalReadStatements.ts',
    owners: ['identity'],
    reason: 'A content proposal names who proposed it and who checked it.',
  },
  {
    reader:
      'modules/qualifications/infrastructure/persistence/ChamberUpdateProposalReadStatements.ts',
    owners: ['identity'],
    reason: 'A proposed chamber update names who proposed it.',
  },
  {
    reader: 'modules/editorial-work/infrastructure/persistence/GuidelinesReadStatements.ts',
    owners: ['identity'],
    reason: 'A version of the editorial guidelines names its author.',
  },
  {
    reader: 'modules/editorial-work/infrastructure/persistence/ReferenceCheckReadStatements.ts',
    owners: ['learning-content'],
    reason:
      'A reference check finds the current revisions that cite a changed fragment as essential.',
  },
  {
    reader:
      'modules/learning-content/infrastructure/persistence/QuestionReferenceReadStatements.ts',
    owners: ['editorial-work', 'sources'],
    reason: 'A published revision is shown with the sources it cites and the checks made of them.',
  },
  {
    reader:
      'modules/learning-content/infrastructure/persistence/QuestionReferenceWriteStatements.ts',
    owners: ['sources', 'storage'],
    reason:
      'The essential sources of a draft are verified against the current edition and its stored file.',
  },
  {
    reader: 'modules/learning-content/infrastructure/persistence/QueueReadStatements.ts',
    owners: ['qualifications'],
    reason: 'Filter editorial work by the specialty and code of assigned paths.',
  },
  {
    reader: 'modules/learning-content/infrastructure/persistence/DraftReviewStatements.ts',
    owners: ['sources'],
    reason:
      'Draft evidence must match the cited text and the active edition of every assigned path.',
  },
  {
    reader: 'modules/learning-content/infrastructure/persistence/LinkedQuestionReadStatements.ts',
    owners: ['sources'],
    reason: 'The questions linked to a document follow its sections across editions.',
  },
  {
    reader: 'modules/learning-content/infrastructure/persistence/WrittenQuestionStatements.ts',
    owners: ['sources'],
    reason: 'A written question takes its paths from the document it belongs to.',
  },
  {
    reader:
      'modules/learning-content/infrastructure/persistence/oral/OralQuestionStructureStatements.ts',
    owners: ['qualifications', 'submissions'],
    reason:
      'A regional link names the district chamber and checks the recalled question set it comes from.',
  },
  {
    reader: 'modules/sources/infrastructure/persistence/SourceReadStatements.ts',
    owners: ['storage'],
    reason: 'The official files of an edition are listed with the page count of each stored PDF.',
  },
  {
    reader: 'modules/sources/infrastructure/persistence/ReferenceDocumentReadStatements.ts',
    owners: ['storage'],
    reason: 'A package candidate is listed with the size of its stored PDF.',
  },
  {
    reader: 'modules/preparation/infrastructure/persistence/PathReadStatements.ts',
    owners: ['qualifications'],
    reason: 'A learner path is shown with its catalogue names, exam session and district chamber.',
  },
  {
    reader: 'modules/preparation/infrastructure/persistence/ChecklistReadStatements.ts',
    owners: ['qualifications'],
    reason: 'A past checklist is shown with the exam session it was prepared for.',
  },
  {
    reader: 'modules/gamification/infrastructure/persistence/RankingReadStatements.ts',
    owners: ['identity'],
    reason:
      'A ranking shows the name, image and profile visibility of each account and leaves out the ones waiting for deletion.',
  },
  {
    reader: 'modules/written-study/infrastructure/persistence/material/MaterialReadStatements.ts',
    owners: ['learning-content', 'sources'],
    reason:
      'Study material is the published questions of a path with the learner coverage of each.',
  },
  {
    reader: 'modules/written-study/infrastructure/persistence/session/SessionReadStatements.ts',
    owners: ['learning-content', 'sources'],
    reason:
      'A session shows its pinned question revisions, document and withdrawals with the learner answers.',
  },
  {
    reader: 'modules/written-study/infrastructure/persistence/ReviewReadStatements.ts',
    owners: ['learning-content'],
    reason:
      'Due reviews and their history follow the substantive content of the pinned and current revisions.',
  },
  {
    reader: 'modules/written-study/infrastructure/persistence/personal/FavoritesReadStatements.ts',
    owners: ['learning-content', 'sources'],
    reason: 'Favourites are listed and drawn from the published questions of a path.',
  },
  {
    reader: 'modules/written-study/infrastructure/persistence/personal/NotesReadStatements.ts',
    owners: ['learning-content', 'sources'],
    reason: 'Notes are listed with their question, document and the wording they were written for.',
  },
  {
    reader:
      'modules/written-study/infrastructure/persistence/material/QuestionDetailsStatements.ts',
    owners: ['learning-content'],
    reason: 'Question details join the current published revision with the learner history.',
  },
  {
    reader: 'modules/written-study/infrastructure/persistence/personal/NotesWriteStatements.ts',
    owners: ['learning-content'],
    reason: 'A saved note pins the current revision of its question.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/MaterialReadStatements.ts',
    owners: ['learning-content', 'editorial-work'],
    reason:
      'Study material is the published questions of a path with the learner coverage of each.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/session/SessionReadStatements.ts',
    owners: ['learning-content', 'editorial-work'],
    reason:
      'A session shows its pinned question revisions, category and withdrawals with the learner assessments.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/ReviewReadStatements.ts',
    owners: ['learning-content'],
    reason:
      'Due reviews and their history follow the substantive content of the pinned and current revisions.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/personal/FavoritesReadStatements.ts',
    owners: ['learning-content'],
    reason: 'Favourites are listed and drawn from the published questions of a path.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/personal/NotesReadStatements.ts',
    owners: ['learning-content'],
    reason: 'Notes are listed with their question, category and the wording they were written for.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/material/QuestionDetailsStatements.ts',
    owners: ['learning-content', 'editorial-work', 'qualifications'],
    reason: 'Question details join the current published revision with the learner history.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/personal/NotesWriteStatements.ts',
    owners: ['learning-content'],
    reason: 'A saved note pins the current revision of its question.',
  },
  {
    reader: 'modules/oral-study/infrastructure/persistence/quiz/SessionQuizReadStatements.ts',
    owners: ['learning-content'],
    reason: 'A quiz draws published knowledge checks that match the wording pinned by the session.',
  },
  {
    reader: 'modules/mock-exams/infrastructure/persistence/AttemptReadStatements.ts',
    owners: ['learning-content'],
    reason: 'Attempt details and review join the pinned question revision and answer correctness.',
  },
  {
    reader: 'modules/mock-exams/infrastructure/persistence/AttemptRecordStatements.ts',
    owners: ['learning-content'],
    reason: 'An attempt question is shown with its pinned revision body and answer texts.',
  },
  {
    reader: 'modules/mock-exams/infrastructure/persistence/AttemptScoringStatements.ts',
    owners: ['learning-content'],
    reason:
      'Scoring freezes withdrawal and correctness of the pinned revisions in the finishing transaction.',
  },
  {
    reader: 'modules/mock-exams/infrastructure/persistence/BlueprintCatalogueReadStatements.ts',
    owners: ['learning-content', 'sources'],
    reason:
      'Managing blueprints lists the documents each path studies and counts the questions a section can draw.',
  },
  {
    reader: 'modules/mock-exams/infrastructure/persistence/BlueprintReadStatements.ts',
    owners: ['learning-content', 'sources'],
    reason:
      'Drawing an exam joins the published questions of a path with the documents of each blueprint section.',
  },
  {
    reader: 'modules/mock-exams/infrastructure/persistence/RetryableQuestionStatements.ts',
    owners: ['learning-content'],
    reason:
      'A retry takes the current published revisions of the questions answered wrong that are still on the path.',
  },
  {
    reader: 'modules/staff/infrastructure/persistence/StaffAccessReadStatements.ts',
    owners: ['identity'],
    reason: 'Access is the role of an account that is not pending deletion, found by id or e-mail.',
  },
  {
    reader: 'modules/staff/infrastructure/persistence/TeamReadStatements.ts',
    owners: ['identity'],
    reason: 'Team members, access history and activity name accounts and drop deleted ones.',
  },
]

export type CrossOwnerWrite = {
  readonly writer: string
  readonly owner: string
  readonly table: string
  readonly column: string
  readonly reason: string
}

export const crossOwnerWrites: ReadonlyArray<CrossOwnerWrite> = [
  {
    writer: 'modules/staff/infrastructure/persistence/StaffWriteStatements.ts',
    owner: 'identity',
    table: 'users',
    column: 'role',
    reason: 'The staff role stays in users.role and only staff changes it (ADR-0028).',
  },
]
