import { defineRule, type ESTree } from '@oxlint/plugins'

import { importedBackendPath, productionBackendSource } from '../../backend-source.ts'

const portFile = /\/application\/ports\/(?![A-Za-z0-9]*Errors\.ts$)[A-Za-z0-9]+\.ts$/
const serviceName = /(?:Repository|Reader|Scheduler|Queue|Client)$/

const isComposedOrUsed = (identifier: ESTree.Node) => {
  const { parent } = identifier

  if (parent === null) {
    return false
  }

  if (parent.type === 'YieldExpression') {
    return parent.delegate
  }

  return (
    parent.type === 'MemberExpression' &&
    parent.object === identifier &&
    parent.property.type === 'Identifier' &&
    parent.property.name === 'use' &&
    parent.parent?.type === 'CallExpression' &&
    parent.parent.parent?.type === 'YieldExpression'
  )
}

const isType = (identifier: ESTree.Node) => identifier.parent?.type.startsWith('TS') === true

export const portAccessRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Take a port from the context where it is used, so that no file can hand it on under another name.',
    },
    schema: [],
    messages: {
      alias:
        'Use {{name}} only as `yield* {{name}}`. An alias or a wrapper hands the port to files that must not reach it.',
    },
  },
  create(context) {
    const source = productionBackendSource(context.filename)
    const application = source?.layer === 'application' || source?.layer === 'ports'
    const composing = source?.layer === 'entry'

    if (!application && !composing) {
      return {}
    }

    return {
      ImportDeclaration(node) {
        const path = importedBackendPath(context.filename, node.source.value)

        if (node.importKind === 'type' || path === undefined || !portFile.test(`/${path}`)) {
          return
        }

        for (const specifier of node.specifiers) {
          const imported =
            specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier'
              ? specifier.imported.name
              : undefined

          const service = imported === undefined || serviceName.test(imported)

          if (
            !service ||
            (specifier.type === 'ImportSpecifier' && specifier.importKind === 'type')
          ) {
            continue
          }

          const name = specifier.local.name
          const variable = context.sourceCode.getDeclaredVariables(node).find(v => v.name === name)

          for (const { identifier } of variable?.references ?? []) {
            if (!isType(identifier) && !isComposedOrUsed(identifier)) {
              context.report({ node: identifier, messageId: 'alias', data: { name } })
            }
          }
        }
      },
    }
  },
})
