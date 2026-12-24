import { defineRule, type ESTree } from '@oxlint/plugins'

import { backendModuleDependencies, workflowDependencies } from '../../architecture-policy.ts'
import {
  backendSource,
  classifyBackendPath,
  importedBackendPath,
  importVisitor,
  staticSpecifier,
  type BackendLayer,
  type BackendSource,
} from '../../backend-source.ts'

const moduleGraph: Record<string, ReadonlyArray<string>> = backendModuleDependencies
const workflowGraph: Record<string, ReadonlyArray<string>> = workflowDependencies

const allowedLayers: Record<BackendLayer, ReadonlyArray<BackendLayer>> = {
  domain: ['domain'],
  ports: ['domain', 'ports'],
  application: ['domain', 'ports', 'application'],
  infrastructure: ['domain', 'ports', 'infrastructure'],
  http: ['domain', 'application', 'http', 'shared-mapper'],
  jobs: ['domain', 'application', 'jobs'],
  testing: [
    'domain',
    'ports',
    'application',
    'infrastructure',
    'http',
    'jobs',
    'testing',
    'shared-mapper',
    'entry',
  ],
  'shared-mapper': ['domain'],
  entry: ['domain', 'ports', 'application', 'infrastructure', 'http', 'jobs', 'entry'],
}

const libraries = {
  contracts: /^@inzpro\/api-contracts(?:\/|$)/,
  sql: /^(?:effect\/sql|@effect\/sql-[a-z]+|@inzpro\/db|pg)(?:\/|$)/,
  persistence: /^effect\/persistence(?:\/|$)/,
  transport: /^(?:effect\/(?:http|http-api)|@effect\/platform-[a-z]+)(?:\/|$)/,
  services: /^(?:@inzpro\/(?:auth|redis|email)|redis|ioredis)(?:\/|$)/,
  platform: /^node:/,
}

type Library = keyof typeof libraries

const everyLibrary: ReadonlyArray<Library> = [
  'contracts',
  'sql',
  'persistence',
  'transport',
  'services',
  'platform',
]

const forbiddenLibraries: Record<BackendLayer, ReadonlyArray<Library>> = {
  domain: everyLibrary,
  ports: everyLibrary,
  application: everyLibrary,
  infrastructure: ['contracts'],
  http: ['sql', 'persistence'],
  jobs: ['contracts', 'sql', 'transport'],
  testing: [],
  'shared-mapper': ['sql', 'persistence', 'transport', 'services', 'platform'],
  entry: [],
}

const tableLayers: ReadonlyArray<BackendLayer> = ['infrastructure', 'testing', 'entry']

const readerPort = /\/application\/ports\/[A-Za-z0-9]+Reader\.ts$/
const transaction = /^database\/Transaction\.ts$/
const pagination = /^database\/(?:Cursor|Offset)Pagination\.ts$/
const infrastructureError = /^runtime\/InfrastructureError\.ts$/
const storage = /^runtime\/storage\/(?!S3|[A-Za-z0-9]*Statements\.ts$)/

const technicalImports: Partial<Record<BackendLayer, ReadonlyArray<RegExp>>> = {
  domain: [],
  ports: [infrastructureError, pagination],
  application: [infrastructureError, pagination, transaction, storage],
  infrastructure: [/^runtime\//],
  http: [/^runtime\/http\//, pagination, storage],
  jobs: [/^runtime\/jobs\//],
  'shared-mapper': [storage],
}

const persistenceImports = [/^database\//, /^runtime\//]

const isComposable = (target: ReturnType<typeof classifyBackendPath>) =>
  target.path.endsWith('/layers.ts') || target.path.endsWith('/public.ts')

const seedCommandName = /^Seed[A-Z]\w*Command$/

const storageAccessName = /(?:Reader|Repository|Statements)$/

const isPublic = (target: ReturnType<typeof classifyBackendPath>) =>
  target.layer === 'entry' && target.name === 'public'

const isReachable = (
  from: BackendLayer | undefined,
  target: ReturnType<typeof classifyBackendPath>,
) => {
  const fromHttp = from === 'http' || from === 'shared-mapper'

  return isPublic(target) || (fromHttp && target.layer === 'shared-mapper')
}

export const backendImportsRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Keep the layers of a backend module pointing inward and reach other modules only through public.ts.',
    },
    schema: [],
    messages: {
      layer: '{{layer}}/ must not import {{target}}.',
      library: '{{layer}}/ must not use {{specifier}}.',
      private:
        'Import {{target}} only through its public.ts. Everything else in it is private to it.',
      dependency:
        '{{from}} must not depend on {{target}}. Dependencies follow backendModuleDependencies and workflowDependencies in packages/tools/src/oxlint/architecture-policy.ts and stay acyclic.',
      undeclared:
        'Declare {{name}} and its dependencies in packages/tools/src/oxlint/architecture-policy.ts.',
      workflow:
        'Modules and workflows must not import a workflow. Move the shared operation into a module.',
      shared:
        '{{area}}/ is shared by all modules and must not import {{target}}. Only layers.ts and testing/ compose modules.',
      testOnly: 'Production code must not import testing/, seed/ or tests.',
      seedCommand:
        'Only seed/ and tests may import {{specifier}}. A seed command checks no permission.',
      storageAccess:
        '{{specifier}} is how {{target}} reaches its own data. Ask a public service of {{target}} for what you need.',
      computed: 'Write the path of a dynamic import out, so that the boundaries can be checked.',
      composition:
        'Only layers.ts and testing/ compose modules; this file must not import {{target}}.',
    },
  },
  create(context) {
    const source = backendSource(context.filename)

    if (source === undefined || source.root !== 'packages/backend') {
      return {}
    }

    const { unit, layer, legacy, test, testing } = source
    const inUnit = unit.kind === 'module' || unit.kind === 'workflow'
    const testCode = test !== undefined || testing
    const exempt = legacy && layer !== 'shared-mapper'
    const script = unit.kind === 'area' && unit.name === 'seed'
    const graph = unit.kind === 'workflow' ? workflowGraph : moduleGraph
    const dependencies = inUnit ? graph[unit.name] : undefined

    const report = (node: ESTree.Node, messageId: string, data: Record<string, string> = {}) => {
      context.report({ node, messageId, data })
    }

    const crossUnit = (node: ESTree.Node, target: BackendSource) => {
      const name = target.unit.name

      if (legacy) {
        if (test === undefined && !target.legacy && !isReachable(layer, target)) {
          report(node, 'private', { target: name })
        }

        return
      }

      if (target.unit.kind === 'workflow') {
        report(node, 'workflow')

        return
      }

      if (dependencies !== undefined && !dependencies.includes(name)) {
        report(node, 'dependency', { from: unit.name, target: name })

        return
      }

      if (!isReachable(layer, target) && !(testCode && (target.testing || isComposable(target)))) {
        report(node, 'private', { target: name })
      }
    }

    const outsideUnits = (node: ESTree.Node, target: BackendSource) => {
      const rootLayers = unit.kind === 'entry' && source.name === 'layers'

      if (testCode || (target.legacy && (rootLayers || script))) {
        return
      }

      const tables = unit.name === 'database' && source.path.startsWith('database/tables/')
      const domain = tables && target.layer === 'domain'
      const readableDomain = domain && (target.legacy || target.unit.name === source.name)

      if (unit.name === 'database' || unit.name === 'runtime') {
        if (!readableDomain) {
          report(node, 'shared', { area: unit.name, target: target.unit.name })
        }
      } else if (unit.kind === 'entry') {
        if (source.name !== 'layers') {
          report(node, 'composition', { target: target.unit.name })
        } else if (!isComposable(target)) {
          report(node, 'private', { target: target.unit.name })
        }
      } else if (script && !isComposable(target)) {
        report(node, 'private', { target: target.unit.name })
      }
    }

    const sameUnit = (node: ESTree.Node, target: BackendSource) => {
      if (exempt || test !== undefined || layer === undefined || target.layer === undefined) {
        return
      }

      const handlerRead = layer === 'http' && readerPort.test(target.path)

      if (handlerRead || allowedLayers[layer].includes(target.layer)) {
        return
      }

      const reached = target.layer === 'entry' ? `${target.name}.ts` : `${target.layer}/`

      report(node, 'layer', { layer, target: reached })
    }

    const local = (node: ESTree.Node, path: string) => {
      const target = { root: source.root, ...classifyBackendPath(path) }
      const targetInUnit = target.unit.kind === 'module' || target.unit.kind === 'workflow'
      const targetScript = target.unit.kind === 'area' && target.unit.name === 'seed'

      if (!testCode && target.layer === 'application' && seedCommandName.test(target.name)) {
        if (!script) {
          report(node, 'seedCommand', { specifier: target.name })
        }

        return
      }

      if (!exempt && !testCode && !script && (target.testing || target.test || targetScript)) {
        report(node, 'testOnly')

        return
      }

      if (targetInUnit) {
        if (!inUnit) {
          outsideUnits(node, target)
        } else if (target.unit.kind === unit.kind && target.unit.name === unit.name) {
          sameUnit(node, target)
        } else {
          crossUnit(node, target)
        }

        return
      }

      if (!inUnit || exempt || testCode || layer === undefined) {
        return
      }

      const table = /^database\/(?:tables|migrations)\//.test(path)

      const technical =
        target.unit.kind === 'area' && /^(?:database|runtime)$/.test(target.unit.name)

      if (path === 'layers.ts') {
        report(node, 'layer', { layer, target: 'the composition root' })
      } else if (table && !tableLayers.includes(layer)) {
        report(node, 'layer', { layer, target: 'database/tables/' })
      } else if (technical) {
        const persistence = source.path.includes('/infrastructure/persistence/')
        const allowed = persistence ? persistenceImports : technicalImports[layer]

        if (allowed !== undefined && !allowed.some(pattern => pattern.test(path))) {
          report(node, 'layer', { layer, target: path })
        }
      }
    }

    const imports = importVisitor((node, specifier) => {
      const path = importedBackendPath(context.filename, specifier)

      if (path !== undefined) {
        local(node, path)

        return
      }

      if (!inUnit || exempt || testCode || layer === undefined) {
        return
      }

      if (forbiddenLibraries[layer].some(library => libraries[library].test(specifier))) {
        report(node, 'library', { layer, specifier })
      }
    })

    return {
      ...imports,
      ImportDeclaration(node) {
        const path = importedBackendPath(context.filename, node.source.value)

        if (path !== undefined && !legacy && inUnit && !testCode) {
          const target = { root: source.root, ...classifyBackendPath(path) }

          if (isPublic(target) && target.unit.name !== unit.name) {
            for (const imported of node.specifiers) {
              if (imported.type !== 'ImportSpecifier' || imported.imported.type !== 'Identifier') {
                continue
              }

              const { name } = imported.imported

              if (storageAccessName.test(name)) {
                report(imported, 'storageAccess', { specifier: name, target: target.unit.name })
              }
            }
          }
        }

        imports.ImportDeclaration(node)
      },
      ImportExpression(node) {
        if (!legacy && staticSpecifier(node.source) === undefined) {
          report(node, 'computed')
        }

        imports.ImportExpression(node)
      },
      Program(node) {
        if (inUnit && !legacy && dependencies === undefined) {
          report(node, 'undeclared', { name: unit.name })
        }
      },
    }
  },
})
