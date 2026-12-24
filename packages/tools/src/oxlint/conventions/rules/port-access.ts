import { defineRule, type ESTree } from '@oxlint/plugins'

import { importedBackendPath, productionBackendSource } from '../../backend-source.ts'

const portFile = /\/application\/ports\/(?![A-Za-z0-9]*Errors\.ts$)[A-Za-z0-9]+\.ts$/
const serviceName = /(?:Repository|Reader|Scheduler|Queue|Client)$/

const isType = (identifier: ESTree.Node) => identifier.parent?.type.startsWith('TS') === true

const isCalled = (node: ESTree.Node) =>
  node.parent?.type === 'CallExpression' && node.parent.callee === node

const isUseCallback = ({ parent }: ESTree.Node) =>
  parent?.type === 'CallExpression' &&
  parent.callee.type === 'MemberExpression' &&
  parent.callee.property.type === 'Identifier' &&
  parent.callee.property.name === 'use'

const isRun = (node: ESTree.Node) => {
  const { parent } = node

  if (parent?.type === 'YieldExpression') {
    return parent.delegate
  }

  if (parent?.type === 'ArrowFunctionExpression') {
    return parent.body === node && isUseCallback(parent)
  }

  return (
    parent?.type === 'MemberExpression' &&
    parent.property.type === 'Identifier' &&
    parent.property.name === 'pipe' &&
    isCalled(parent)
  )
}

const callsMember = (node: ESTree.Node) => {
  const { parent } = node

  return (
    parent?.type === 'MemberExpression' &&
    parent.object === node &&
    !parent.computed &&
    (isCalled(parent) || isRun(parent))
  )
}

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
        'Take {{name}} with `yield*` or `{{name}}.use` and call its methods. Returning, passing on or wrapping the service or one of its methods hands the port to files that must not reach it.',
    },
  },
  create(context) {
    const source = productionBackendSource(context.filename)
    const application = source?.layer === 'application' || source?.layer === 'ports'
    const composing = source?.layer === 'entry'

    if (!application && !composing) {
      return {}
    }

    const references = (declaring: ESTree.Node, name: string) =>
      (
        context.sourceCode.getDeclaredVariables(declaring).find(v => v.name === name)?.references ??
        []
      )
        .filter(reference => !reference.init)
        .map(reference => reference.identifier)
        .filter(identifier => !isType(identifier))

    const onlyMethods = (declaring: ESTree.Node, name: string) =>
      references(declaring, name).every(callsMember)

    const picksMethods = (declaring: ESTree.Node, pattern: ESTree.Node) =>
      pattern.type === 'ObjectPattern' &&
      pattern.properties.every(
        property =>
          property.type === 'Property' &&
          property.value.type === 'Identifier' &&
          references(declaring, property.value.name).every(
            identifier => isCalled(identifier) || isRun(identifier),
          ),
      )

    const keepsService = (yielded: ESTree.Node) => {
      const holder = yielded.parent

      if (holder?.type !== 'VariableDeclarator') {
        return callsMember(yielded)
      }

      return holder.id.type === 'Identifier'
        ? onlyMethods(holder, holder.id.name)
        : picksMethods(holder, holder.id)
    }

    const usesByMethod = (callback: ESTree.Node | ESTree.SpreadElement | undefined) => {
      if (callback?.type !== 'ArrowFunctionExpression') {
        return false
      }

      const [service] = callback.params

      if (service === undefined) {
        return true
      }

      return service.type === 'Identifier'
        ? onlyMethods(callback, service.name)
        : picksMethods(callback, service)
    }

    const isTakenHere = (identifier: ESTree.Node) => {
      const { parent } = identifier

      if (parent?.type === 'YieldExpression') {
        return parent.delegate && keepsService(parent)
      }

      return (
        parent?.type === 'MemberExpression' &&
        parent.object === identifier &&
        parent.property.type === 'Identifier' &&
        parent.property.name === 'use' &&
        parent.parent?.type === 'CallExpression' &&
        usesByMethod(parent.parent.arguments[0])
      )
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
            if (!isType(identifier) && !isTakenHere(identifier)) {
              context.report({ node: identifier, messageId: 'alias', data: { name } })
            }
          }
        }
      },
    }
  },
})
