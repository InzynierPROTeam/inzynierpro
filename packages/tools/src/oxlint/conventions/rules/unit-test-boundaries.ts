import { defineRule } from '@oxlint/plugins'

import {
  classifyBackendPath,
  importedBackendPath,
  importVisitor,
  rewrittenBackendSource,
} from '../../backend-source.ts'

const infrastructureLibrary =
  /^(?:(?:effect\/(?:sql|persistence)|@effect\/(?:sql-[a-z]+|platform-node)|@inzpro\/(?:db|redis|testing))(?:\/|$)|pg$|redis$|node:http$|effect\/http\/HttpServer$)/

const infrastructurePath =
  /^(?:database\/(?!(?:Transaction|CursorPagination|OffsetPagination)\.ts$)|testing\/(?:SharedApi|TestApi|TestDatabase)\.ts$|runtime\/(?:http\/HttpApplication|worker\/WorkerApplication)\.ts$|(?:http|worker|database)\.ts$)/

const adapterName = /^Sql[A-Z]|Statements$/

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

    return importVisitor((node, specifier) => {
      const path = importedBackendPath(context.filename, specifier)

      const forbidden =
        path === undefined
          ? infrastructureLibrary.test(specifier)
          : infrastructurePath.test(path) || adapterName.test(classifyBackendPath(path).name)

      if (forbidden) {
        context.report({ node, messageId: 'infrastructure', data: { specifier } })
      }
    })
  },
})
