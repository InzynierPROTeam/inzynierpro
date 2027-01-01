import { posix } from 'node:path'

import { Predicate } from 'effect'
import { parseSync, Visitor } from 'oxc-parser'

import { testFilePattern } from '../oxlint/architecture-policy.ts'
import { backendSource, importedBackendPath } from '../oxlint/backend-source.ts'

const backend = 'packages/backend/src/'
const unit = `${backend}(?:modules|workflows)/[^/]+/`

const composition = [
  new RegExp(`^${unit}(?:layers|public)\\.ts$`),
  new RegExp(`^${backend}(?:layers|http|worker|database|telemetry)\\.ts$`),
  new RegExp(`^${backend}runtime/email/PrintSignInCode\\.ts$`),
  /^apps\/(?:api|worker)\/src\/(?:layers|main|migrate|server|status|worker)\.ts$/,
]

const outsideTheStandard = [
  new RegExp(`^${backend}database/migrations/`),
  new RegExp(`^${backend}seed/`),
  new RegExp(`^${backend}testing/`),
  new RegExp(`^${unit}testing/(?!InMemory)`),
]

const testFile = new RegExp(testFilePattern)
const testingFile = new RegExp(`^${backend}(?:(?:modules|workflows)/[^/]+/)?testing/(?:[^/]+/)*`)

const otherDoubleName =
  /^(?:Fake|Mock(?!Exam)|Stub|Dummy|Memory|Spy)[A-Z]|(?:Fake|Stub|Double|Spy)$/

const portName = /(?:Repository|Reader|Queue|Scheduler|Client)$/
const statements = /Statements\.ts$/
const unitTested = new RegExp(`^${unit}(?:domain|application)/`)

const databaseTested = new RegExp(
  `^${unit}(?:infrastructure/persistence/(?:[^/]+/)?Sql\\w+|http/\\w+Handlers)\\.ts$`,
)

const handlersFile = new RegExp(`^${unit}http/\\w+Handlers\\.ts$`)
const sharedByAreas = new RegExp(`^${unit}http/(?!Shared)\\w+(?:HandlerErrors|RequestMapper)\\.ts$`)

const inMemory = new RegExp(`^(${unit})testing/InMemory(\\w+)\\.ts$`)

type Sources = ReadonlyMap<string, string>

const factsOf = (path: string, source: string) => {
  const { program, errors } = parseSync(path, source)

  if (errors.length > 0) {
    throw new Error(`${path} ${errors[0]?.message}`)
  }

  let functions = 0
  let branches = 0
  const imports: string[] = []

  const countFunction = () => {
    functions += 1
  }

  const countBranch = () => {
    branches += 1
  }

  new Visitor({
    ArrowFunctionExpression: countFunction,
    FunctionDeclaration: countFunction,
    FunctionExpression: countFunction,
    IfStatement: countBranch,
    ConditionalExpression: countBranch,
    LogicalExpression: countBranch,
    SwitchStatement: countBranch,
    ForStatement: countBranch,
    ForOfStatement: countBranch,
    ForInStatement: countBranch,
    WhileStatement: countBranch,
    DoWhileStatement: countBranch,
    ImportDeclaration(node) {
      imports.push(node.source.value)
    },
  }).visit(program)

  return { hasLogic: functions > 0 || branches > 0, branches: branches > 0, imports }
}

const parsedSources = new WeakMap<Sources, Map<string, ReturnType<typeof factsOf>>>()

const factsIn = (sources: Sources, path: string) => {
  const parsed = parsedSources.get(sources) ?? new Map<string, ReturnType<typeof factsOf>>()
  const facts = parsed.get(path) ?? factsOf(path, sources.get(path) ?? '')
  parsedSources.set(sources, parsed.set(path, facts))

  return facts
}

const importsOf = (sources: Sources, path: string) =>
  factsIn(sources, path).imports.map(specifier => {
    const aliased = importedBackendPath(path, specifier)

    if (aliased !== undefined && specifier.startsWith('~')) {
      return `${backend}${aliased}`
    }

    return posix.join(posix.dirname(path), specifier).replace(/\.js$/, '.ts')
  })

const persistenceFolder = new RegExp(`^${unit}infrastructure/persistence/`)

const folderOf = (path: string) => persistenceFolder.exec(path)?.[0] ?? `${posix.dirname(path)}/`

const beside = (path: string, suffix: string) => path.replace(/\.ts$/, suffix)

const importersOf = (sources: Sources, path: string) =>
  [...sources.keys()].filter(
    importer =>
      folderOf(importer) === folderOf(path) &&
      !testFile.test(importer) &&
      importsOf(sources, importer).includes(path),
  )

const isRunByTestedAdapter = (
  sources: Sources,
  path: string,
  seen: ReadonlySet<string> = new Set(),
): boolean =>
  importersOf(sources, path)
    .filter(importer => !seen.has(importer))
    .some(
      importer =>
        sources.has(beside(importer, '.integration.test.ts')) ||
        isRunByTestedAdapter(sources, importer, new Set([...seen, path])),
    )

const isAreaOfTestedGroup = (sources: Sources, path: string) =>
  handlersFile.test(path) &&
  importersOf(sources, path).some(
    group => handlersFile.test(group) && sources.has(beside(group, '.integration.test.ts')),
  )

const isPartOfTestedGroup = (sources: Sources, path: string) =>
  isAreaOfTestedGroup(sources, path) ||
  (sharedByAreas.test(path) &&
    importersOf(sources, path).some(area => isAreaOfTestedGroup(sources, area)))

const missingTest = (sources: Sources, path: string) => {
  const unitTest = beside(path, '.test.ts')
  const integrationTest = beside(path, '.integration.test.ts')
  const name = posix.basename(path, '.ts')

  if (statements.test(path)) {
    return isRunByTestedAdapter(sources, path)
      ? undefined
      : `${path} is run by no adapter with an integration test`
  }

  if (isPartOfTestedGroup(sources, path)) {
    return undefined
  }

  if (databaseTested.test(path)) {
    return sources.has(integrationTest)
      ? undefined
      : `${path} has logic and needs ${name}.integration.test.ts`
  }

  const tested = unitTested.test(path)
    ? sources.has(unitTest)
    : sources.has(unitTest) || sources.has(integrationTest)

  return tested ? undefined : `${path} has logic and needs ${name}.test.ts`
}

const contractProblems = (sources: Sources, path: string) => {
  const match = inMemory.exec(path)

  if (match === null) {
    return []
  }

  const [, folder = '', port = ''] = match
  const contract = `${folder}testing/${port}Contract.ts`
  const onDouble = `${folder}testing/InMemory${port}.test.ts`
  const persistence = `${folder}infrastructure/persistence/`

  const onSql =
    [...sources.keys()].find(
      test =>
        test.startsWith(persistence) && posix.basename(test) === `Sql${port}.integration.test.ts`,
    ) ?? `${persistence}Sql${port}.integration.test.ts`

  const runsContract = (test: string) =>
    sources.has(test) && importsOf(sources, test).includes(contract)

  return [
    sources.has(contract) && runsContract(onDouble)
      ? undefined
      : `${path} must pass ${port}Contract.ts in InMemory${port}.test.ts`,
    sources.has(contract) && runsContract(onSql)
      ? undefined
      : `${path} must share ${port}Contract.ts with Sql${port}.integration.test.ts`,
  ].filter(Predicate.isNotUndefined)
}

const isMisnamedDouble = (path: string) => {
  const name = posix.basename(path, '.ts')

  return (
    testingFile.test(path) &&
    (otherDoubleName.test(name) || (portName.test(name) && !name.startsWith('InMemory')))
  )
}

const fileProblems = (sources: Sources, path: string) => {
  if (testFile.test(path) || backendSource(`/${path}`) === undefined) {
    return []
  }

  if (isMisnamedDouble(path)) {
    return [`${path} is a double of a port, so name it InMemory<Port> and give it a contract`]
  }

  if (outsideTheStandard.some(pattern => pattern.test(path))) {
    return []
  }

  if (inMemory.test(path)) {
    return contractProblems(sources, path)
  }

  const facts = factsIn(sources, path)

  if (composition.some(pattern => pattern.test(path))) {
    return facts.branches ? [`${path} only composes, so it must not branch`] : []
  }

  const missing = facts.hasLogic ? missingTest(sources, path) : undefined

  return missing === undefined ? [] : [missing]
}

export const testFileProblems = (sources: Sources) =>
  [...sources.keys()].flatMap(path => fileProblems(sources, path))
