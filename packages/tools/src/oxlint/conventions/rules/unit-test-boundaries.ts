import { existsSync, readFileSync } from 'node:fs'

import { defineRule, type ESTree } from '@oxlint/plugins'
import { type ModuleExportName, parseSync, Visitor } from 'oxc-parser'

import {
  classifyBackendPath,
  importedBackendPath,
  importVisitor,
  rewrittenBackendSource,
  staticSpecifier,
} from '../../backend-source.ts'

const infrastructureLibrary =
  /^(?:(?:effect\/(?:sql|persistence)|@effect\/(?:sql-[a-z]+|platform-node)|@inzpro\/(?:auth|db|redis|testing))(?:\/|$)|effect\/http\/FetchHttpClient$|pg$|redis$|aws4fetch$|node:http$)/

const infrastructurePath =
  /^(?:database\/(?!(?:AdvisoryLock|Transaction|CursorPagination|OffsetPagination|JsonColumn|StudyDayColumn)\.ts$)|runtime\/(?:http\/HttpApplication|worker\/WorkerApplication|storage\/S3FileStorage)\.ts$|(?:modules|workflows)\/[^/]+\/http\/[A-Za-z0-9]*Handlers\.ts$|(?:(?:modules|workflows)\/[^/]+\/)?layers\.ts$|testing\/(?:SharedApi|TestApi|TestDatabase)\.ts$|(?:http|worker|database)\.ts$)/

const jobQueue = /^runtime\/jobs\/JobQueue\.ts$/
const queueConstants = new Set(['jobLockExpiration', 'jobQueueTable', 'jobSkipped'])

const adapterName = /^Sql[A-Z]|Statements$/

const isQueueConstant = (name: ModuleExportName | ESTree.ModuleExportName) =>
  name.type === 'Identifier' && queueConstants.has(name.name)

const valueImports = (file: string) => {
  const { program } = parseSync(file, readFileSync(file, 'utf8'))
  const imports: Array<{ readonly specifier: string; readonly constantsOnly: boolean }> = []

  const visitor = new Visitor({
    ImportDeclaration(node) {
      const values = node.specifiers.filter(
        s => s.type !== 'ImportSpecifier' || s.importKind !== 'type',
      )

      if (node.importKind !== 'type' && (node.specifiers.length === 0 || values.length > 0)) {
        const constantsOnly =
          values.length > 0 &&
          values.every(s => s.type === 'ImportSpecifier' && isQueueConstant(s.imported))

        imports.push({ specifier: node.source.value, constantsOnly })
      }
    },
    ExportNamedDeclaration(node) {
      if (node.source && node.exportKind !== 'type') {
        const constantsOnly = node.specifiers.every(s => isQueueConstant(s.local))

        imports.push({ specifier: node.source.value, constantsOnly })
      }
    },
    ImportExpression(node) {
      const specifier = staticSpecifier(node.source)

      if (specifier !== undefined) {
        imports.push({ specifier, constantsOnly: false })
      }
    },
  })

  visitor.visit(program)

  return imports
}

const startsQueue = (filename: string, specifier: string, constantsOnly: boolean) =>
  !constantsOnly && jobQueue.test(importedBackendPath(filename, specifier) ?? '')

const needsInfrastructure = (
  filename: string,
  specifier: string,
  seen = new Set<string>(),
): boolean => {
  const path = importedBackendPath(filename, specifier)

  if (path === undefined) {
    return infrastructureLibrary.test(specifier)
  }

  const target = classifyBackendPath(path)

  if (infrastructurePath.test(path) || adapterName.test(target.name)) {
    return true
  }

  const source = rewrittenBackendSource(filename)

  if (!target.testing || source === undefined || seen.has(path)) {
    return false
  }

  seen.add(path)

  const file = filename.slice(0, -source.path.length) + path

  return (
    existsSync(file) &&
    valueImports(file).some(
      next =>
        startsQueue(file, next.specifier, next.constantsOnly) ||
        needsInfrastructure(file, next.specifier, seen),
    )
  )
}

export const unitTestBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'A unit test runs without the database, Redis or an HTTP server.' },
    schema: [],
    messages: {
      infrastructure:
        'A unit test must not import {{specifier}}. Supply an in-memory port, or name the file *.integration.test.ts.',
    },
  },
  create(context) {
    if (rewrittenBackendSource(context.filename)?.test !== 'unit') {
      return {}
    }

    const filename = context.filename.replaceAll('\\', '/')

    return importVisitor((node, specifier) => {
      const onlyConstants =
        node.type === 'TSImportType' ||
        (node.type === 'ImportDeclaration' &&
          (node.importKind === 'type' ||
            node.specifiers.every(
              imported =>
                imported.type === 'ImportSpecifier' &&
                (imported.importKind === 'type' || isQueueConstant(imported.imported)),
            )))

      if (
        startsQueue(filename, specifier, onlyConstants) ||
        needsInfrastructure(filename, specifier)
      ) {
        context.report({ node, messageId: 'infrastructure', data: { specifier } })
      }
    })
  },
})
