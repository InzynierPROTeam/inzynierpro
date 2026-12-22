import { defineRule } from '@oxlint/plugins'

import { crossOwnerReads, type CrossOwnerRead } from '../../architecture-policy.ts'
import { importedBackendPath, importVisitor, rewrittenBackendSource } from '../../backend-source.ts'

const tablePath = /^database\/tables\/([^/]+)\.ts$/

export const createTableOwnershipRule = (reads: ReadonlyArray<CrossOwnerRead>) =>
  defineRule({
    meta: {
      type: 'problem',
      docs: { description: 'Let a module reach only the tables it owns.' },
      schema: [],
      messages: {
        owner:
          'The tables of {{table}} belong to it. Ask {{table}} through its public.ts, or list this read model in crossOwnerReads with its reason.',
      },
    },
    create(context) {
      const source = rewrittenBackendSource(context.filename)

      if (source === undefined || source.test !== undefined || source.testing) {
        return {}
      }

      const { unit, path } = source
      const runtime = unit.kind === 'area' && unit.name === 'runtime'

      if (unit.kind !== 'module' && unit.kind !== 'workflow' && !runtime) {
        return {}
      }

      const owner = runtime ? path.split('/')[1] : unit.name
      const listed = reads.find(read => read.reader === path)?.owners ?? []

      return importVisitor((node, specifier) => {
        const table = tablePath.exec(importedBackendPath(context.filename, specifier) ?? '')?.[1]

        if (table !== undefined && table !== owner && !listed.includes(table)) {
          context.report({ node, messageId: 'owner', data: { table } })
        }
      })
    },
  })

export const tableOwnershipRule = createTableOwnershipRule(crossOwnerReads)
