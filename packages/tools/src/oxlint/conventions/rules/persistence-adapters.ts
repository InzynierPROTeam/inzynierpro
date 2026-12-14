import { defineRule, type ESTree } from '@oxlint/plugins'

import { apiFileRole } from '../../source-role-policy.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const repositoryRole = 'repository'

const domainBehaviour = /\/domain\/(?:[^/]+\/)*(?:[^/]*\.)?(?:rules|errors)\.js$/
const domainPackage = /^@inzpro\/domain\//
const domainValue = /^[a-z]/
const statementsFactory = /^make[A-Z]\w*Statements$/
const historyAppend = /^add\w*(?:Event|Change|Activity)$/
const nonWriting = /^(?:find|list|count|lock|touch|paginate)(?:[A-Z]|$)/
const comparisons = new Set(['===', '!=='])

type ObjectProperty = Extract<ESTree.Node, { type: 'Property' }>

const onlyReads = (identifier: ESTree.Node) => {
  const parent = identifier.parent

  if (parent === null || parent === undefined) {
    return false
  }

  if (parent.type === 'BinaryExpression') {
    return comparisons.has(parent.operator)
  }

  if (parent.type === 'Property') {
    return parent.computed && parent.key === identifier
  }

  return parent.type === 'SwitchCase' || parent.type === 'TSTypeQuery'
}

const isRepositoryMethod = (node: ObjectProperty) => {
  const methods = node.parent
  const call = methods.parent

  return (
    call?.type === 'CallExpression' &&
    call.callee.type === 'MemberExpression' &&
    call.callee.property.type === 'Identifier' &&
    call.callee.property.name === 'of'
  )
}

export const persistenceAdaptersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Persistence adapters read and write what they are asked for. Domain rules, business errors, transactions and history entries belong to the application.',
    },
    schema: [],
    messages: {
      transaction: 'The command owns the transaction. Run it there with Transaction.run.',
      behaviour:
        'A persistence adapter does not apply domain rules or raise business errors. Return or take plain data and decide in the application.',
      value:
        'A repository only compares domain values. Take `{{name}}` from the caller instead of choosing it here.',
      history:
        'Appending a history entry is a command decision. Give it a repository method of its own and call it from the application.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)
    const { role, driver } = apiFileRole(path)

    if (
      !/\/apps\/api\/src\/modules\/[^/]+\/infrastructure\//.test(path) ||
      !driver ||
      (role !== 'repository' && role !== 'reader' && role !== 'statements')
    ) {
      return {}
    }

    const refuseBehaviour = (node: ESTree.ImportDeclaration) => {
      if (node.importKind !== 'type' && domainBehaviour.test(node.source.value)) {
        context.report({ node, messageId: 'behaviour' })
      }
    }

    if (role !== repositoryRole) {
      return { ImportDeclaration: refuseBehaviour }
    }

    const statements = new Set<string>()
    const methods: Array<{ node: ObjectProperty; calls: Array<string> }> = []

    return {
      ImportDeclaration(node) {
        refuseBehaviour(node)

        if (node.importKind === 'type' || !domainPackage.test(node.source.value)) {
          return
        }

        for (const specifier of node.specifiers) {
          if (specifier.type !== 'ImportSpecifier' || specifier.importKind === 'type') {
            continue
          }

          const name = specifier.local.name

          if (!domainValue.test(name)) {
            continue
          }

          for (const variable of context.sourceCode.getDeclaredVariables(specifier)) {
            for (const { identifier } of variable.references) {
              if (!onlyReads(identifier)) {
                context.report({ node: identifier, messageId: 'value', data: { name } })
              }
            }
          }
        }
      },
      VariableDeclarator(node) {
        if (
          node.id.type === 'Identifier' &&
          node.init?.type === 'CallExpression' &&
          node.init.callee.type === 'Identifier' &&
          statementsFactory.test(node.init.callee.name)
        ) {
          statements.add(node.id.name)
        }
      },
      Property(node) {
        if (isRepositoryMethod(node)) {
          methods.push({ node, calls: [] })
        }
      },
      'Property:exit'(node: ObjectProperty) {
        const method = methods.at(-1)

        if (method === undefined || method.node !== node) {
          return
        }

        methods.pop()

        const writes = method.calls.filter(call => !nonWriting.test(call))

        if (writes.length > 1 && writes.some(call => historyAppend.test(call))) {
          context.report({ node: node.key, messageId: 'history' })
        }
      },
      CallExpression(node) {
        const path = memberPath(node.callee)

        if (path === undefined) {
          return
        }

        const [owner, ...members] = path.split('.')

        if (members.at(-1) === 'withTransaction') {
          context.report({ node, messageId: 'transaction' })
        }

        const [statement] = members

        if (owner !== undefined && statement !== undefined && statements.has(owner)) {
          methods.at(-1)?.calls.push(statement)
        }
      },
    }
  },
})
