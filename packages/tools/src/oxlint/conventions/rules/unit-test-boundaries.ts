import { existsSync, readFileSync } from 'node:fs'

import { defineRule } from '@oxlint/plugins'
import { parseSync, Visitor } from 'oxc-parser'

import {
  classifyBackendPath,
  importedBackendPath,
  importVisitor,
  rewrittenBackendSource,
} from '../../backend-source.ts'

const infrastructureLibrary =
  /^(?:(?:effect\/(?:sql|persistence)|@effect\/(?:sql-[a-z]+|platform-node)|@inzpro\/(?:auth|db|redis|testing))(?:\/|$)|effect\/http\/FetchHttpClient$|pg$|redis$|aws4fetch$|node:http$)/

const infrastructurePath =
  /^(?:database\/(?!(?:AdvisoryLock|Transaction|CursorPagination|OffsetPagination|JsonColumn|StudyDayColumn)\.ts$)|runtime\/(?:http\/HttpApplication|worker\/WorkerApplication|storage\/S3FileStorage)\.ts$|(?:modules|workflows)\/[^/]+\/http\/[A-Za-z0-9]*Handlers\.ts$|(?:(?:modules|workflows)\/[^/]+\/)?layers\.ts$|testing\/(?:SharedApi|TestApi|TestDatabase)\.ts$|(?:http|worker|database)\.ts$)/

const jobQueue = /^runtime\/jobs\/JobQueue\.ts$/
const queueConstants = new Set(['jobLockExpiration', 'jobQueueTable', 'jobSkipped'])

const adapterName = /^Sql[A-Z]|Statements$/

const valueImports = (file: string) => {
  const { program } = parseSync(file, readFileSync(file, 'utf8'))
  const specifiers: Array<string> = []

  const visitor = new Visitor({
    ImportDeclaration(node) {
      if (
        node.importKind !== 'type' &&
        (node.specifiers.length === 0 ||
          node.specifiers.some(s => s.type !== 'ImportSpecifier' || s.importKind !== 'type'))
      ) {
        specifiers.push(node.source.value)
      }
    },
    ExportNamedDeclaration(node) {
      if (node.source && node.exportKind !== 'type') {
        specifiers.push(node.source.value)
      }
    },
  })

  visitor.visit(program)

  return specifiers
}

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

  return existsSync(file) && valueImports(file).some(next => needsInfrastructure(file, next, seen))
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
                (imported.importKind === 'type' ||
                  (imported.imported.type === 'Identifier' &&
                    queueConstants.has(imported.imported.name))),
            )))

      const startsQueue =
        !onlyConstants && jobQueue.test(importedBackendPath(filename, specifier) ?? '')

      if (startsQueue || needsInfrastructure(filename, specifier)) {
        context.report({ node, messageId: 'infrastructure', data: { specifier } })
      }
    })
  },
})
