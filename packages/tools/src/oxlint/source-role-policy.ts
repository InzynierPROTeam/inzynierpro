export const featureFileRoles = ['actions', 'validation', 'utils', 'types', 'config', 'stores']

export const featureFolderRoles = [
  ...featureFileRoles,
  'components',
  'hooks',
  'lib',
  'providers',
  'styles',
  'assets',
  'test',
]

export const frontendFolderRoles = [
  'components',
  'hooks',
  'utils',
  'types',
  'lib',
  'config',
  'stores',
  'providers',
  'styles',
  'assets',
  'test',
  'features',
  'layout',
  'routes',
]

export const contractFileRoles = ['api', 'requests', 'responses', 'errors']
export const contractFolderRoles = ['requests', 'responses', 'errors', 'endpoints']
export const queryFileRoles = ['keys', 'queries']
export const queryFolderRoles = ['queries']

export const apiLayerRoles = {
  domain: {
    pattern: /^(?:[a-z0-9-]+\.(?:model|rules|event)|(?:[a-z0-9-]+\.)?errors)\.ts$/,
    description: '<concept>.model.ts, .rules.ts, .event.ts and [<topic>.]errors.ts',
  },
  application: {
    pattern:
      /^(?:[a-z0-9-]+\.(command|query|policy|reader|repository|service|queue|projection|job|event-handler)|(?:[a-z0-9-]+\.)?errors)\.ts$/,
    description:
      '<concept>.command.ts, .query.ts, .policy.ts, .reader.ts, .repository.ts, .service.ts, .queue.ts, .projection.ts, .job.ts, .event-handler.ts and [<topic>.]errors.ts',
  },
  infrastructure: {
    pattern:
      /^[a-z0-9-]+\.(?:(reader|repository|service|client)\.(postgres|http|redis|file|auth|s3)|(statements)\.postgres)\.ts$/,
    description:
      '<concept>.<reader|repository|service|client>.<postgres|http|redis|file|auth|s3>.ts and <concept>.statements.postgres.ts',
  },
  http: {
    pattern: /^(?:[a-z0-9-]+\.)?(?:handlers|mappers|errors)\.ts$/,
    description: '[<topic>.]handlers.ts, [<topic>.]mappers.ts and [<topic>.]errors.ts',
  },
}

export const apiFileRole = (path: string) => {
  const name = (path.split('/').at(-1) ?? '').replace(/\.[cm]?[jt]s$/, '') + '.ts'
  const adapter = apiLayerRoles.infrastructure.pattern.exec(name)
  const application = apiLayerRoles.application.pattern.exec(name)
  const role = adapter?.[1] ?? adapter?.[3] ?? application?.[1]
  const driver = adapter?.[2] ?? (adapter?.[3] ? 'postgres' : undefined)

  return { role, driver, adapter: driver !== undefined && role !== 'statements' }
}

type BackendFileRole = {
  readonly root: 'packages/backend' | 'apps/api' | 'apps/worker'
  readonly folder: RegExp
  readonly files: RegExp
  readonly description: string
}

const segment = '[a-z0-9]+(?:-[a-z0-9]+)*'
const unit = `(?:modules|workflows)/${segment}`
const inside = (pattern: string) => new RegExp(`^(?:${pattern})$`)

const pascalCase = /^[A-Z][A-Za-z0-9]*\.ts$/
const anyFile = /./

export const backendFileRoles: ReadonlyArray<BackendFileRole> = [
  {
    root: 'apps/api',
    folder: inside(''),
    files: /^(?:main|server|layers|env|migrate)\.ts$/,
    description: 'main.ts, server.ts, layers.ts, env.ts and migrate.ts',
  },
  {
    root: 'apps/worker',
    folder: inside(''),
    files: /^(?:main|worker|layers|status|env)\.ts$/,
    description: 'main.ts, worker.ts, layers.ts, status.ts and env.ts',
  },
  {
    root: 'packages/backend',
    folder: inside(''),
    files: /^(?:http|worker|database|telemetry|layers)\.ts$/,
    description: 'the package entries http.ts, worker.ts, database.ts, telemetry.ts and layers.ts',
  },
  {
    root: 'packages/backend',
    folder: inside(unit),
    files: /^(?:public|layers)\.ts$/,
    description: 'public.ts and layers.ts',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/domain`),
    files:
      /^(?!Sql[A-Z])(?![A-Za-z0-9]*(?:Repository|Reader|Statements|Handlers?|Fixtures)\.ts$)[A-Z][A-Za-z0-9]*\.ts$/,
    description:
      'PascalCase domain files; ports, adapters, handlers and fixtures have their own folders',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/application/ports`),
    files: /^[A-Z][A-Za-z0-9]*(?:Repository|Reader|Scheduler|Queue|Errors)\.ts$/,
    description: '*Repository.ts, *Reader.ts, *Scheduler.ts, *Queue.ts and *Errors.ts',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/application(?:/(?!ports(?:/|$))${segment})*`),
    files:
      /^(?!Sql[A-Z])(?![A-Za-z0-9]*(?:Repository|Reader|Statements|Handlers?|Fixtures)\.ts$)[A-Z][A-Za-z0-9]*\.ts$/,
    description:
      'PascalCase application files; ports belong in application/ports/, adapters in infrastructure/, handlers in http/ or jobs/',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/infrastructure/persistence`),
    files: /^(?:Sql[A-Z][A-Za-z0-9]*(?:Repository|Reader)|[A-Z][A-Za-z0-9]*Statements)\.ts$/,
    description: 'Sql*Repository.ts, Sql*Reader.ts and *Statements.ts',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/infrastructure/(?:jobs|email|storage|integrations)`),
    files: pascalCase,
    description: 'PascalCase adapters',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/http`),
    files: /^[A-Z][A-Za-z0-9]*(?:Handlers|Errors|Mapper)\.ts$/,
    description: '*Handlers.ts, *Errors.ts and *Mapper.ts',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/jobs`),
    files: /^[A-Z][A-Za-z0-9]*Handler\.ts$/,
    description: '*Handler.ts',
  },
  {
    root: 'packages/backend',
    folder: inside(`${unit}/testing`),
    files: pascalCase,
    description: 'PascalCase test adapters, fixtures and scenarios',
  },
  {
    root: 'packages/backend',
    folder: inside('database'),
    files: pascalCase,
    description: 'PascalCase database mechanisms',
  },
  {
    root: 'packages/backend',
    folder: inside('database/tables'),
    files: new RegExp(`^${segment}\\.ts$`),
    description: '<owner>.ts',
  },
  {
    root: 'packages/backend',
    folder: inside('database/migrations'),
    files: /^(?:\d{4}_[a-z0-9]+(?:[_-][a-z0-9]+)*|index)\.ts$/,
    description: 'NNNN_<owner>.ts and index.ts',
  },
  {
    root: 'packages/backend',
    folder: inside('runtime(?:/(?:http|jobs|worker|storage|email|observability|config))?'),
    files: pascalCase,
    description: 'PascalCase runtime mechanisms',
  },
  {
    root: 'packages/backend',
    folder: inside('seed'),
    files: /^(?:main|[A-Z][A-Za-z0-9]*)\.ts$/,
    description: 'main.ts and PascalCase seed files',
  },
  {
    root: 'packages/backend',
    folder: inside(`(?:seed/assets|testing/fixtures)(?:/${segment})*`),
    files: anyFile,
    description: 'data files',
  },
  {
    root: 'packages/backend',
    folder: inside('testing'),
    files: pascalCase,
    description: 'PascalCase shared test adapters, fixtures and scenarios',
  },
  {
    root: 'packages/backend',
    folder: inside('testing/e2e'),
    files: /^(?:server|[A-Z][A-Za-z0-9]*)\.ts$/,
    description: 'server.ts and PascalCase E2E scripts',
  },
]

const testSuffix = /(?:\.integration)?\.test(?=\.ts$)/

export const backendFileRole = (root: string, path: string) => {
  const folder = path.split('/').slice(0, -1).join('/')
  const name = path.slice(folder === '' ? 0 : folder.length + 1)
  const role = backendFileRoles.find(entry => entry.root === root && entry.folder.test(folder))
  const source = role?.files === anyFile ? name : name.replace(testSuffix, '')

  return { folder, role, accepted: role?.files.test(source) === true }
}
