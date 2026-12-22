import { defineRule, type ESTree } from '@oxlint/plugins'

import { legacyModuleSource } from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
import { normalizedPath } from './path.ts'

const pascalCase = (kebab: string) =>
  kebab
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

const effectFnSpanName = (node: ESTree.Node | null | undefined) => {
  if (node?.type !== 'CallExpression' || node.callee.type !== 'CallExpression') {
    return undefined
  }

  const { callee, arguments: args } = node.callee

  if (
    callee.type !== 'MemberExpression' ||
    callee.object.type !== 'Identifier' ||
    callee.object.name !== 'Effect' ||
    callee.property.type !== 'Identifier' ||
    callee.property.name !== 'fn'
  ) {
    return undefined
  }

  const [name] = args

  return name?.type === 'Literal' ? String(name.value) : ''
}

export const tracedBackendOperationsRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Build commands, queries, service methods and adapter methods with Effect.fn so each call gets a span.',
    },
    schema: [],
    messages: {
      untraced: "Build `{{name}}` with `Effect.fn('{{span}}')` so the operation gets a span.",
      misnamed: 'Name the span of `{{name}}` after its owner, for example `{{span}}`.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)

    const module = legacyModuleSource(filename)?.unit.name

    if (!module) {
      return {}
    }

    const { role, adapter } = apiFileRole(filename)
    const service = !adapter && role === 'service'
    const operation = role === 'command' || role === 'query'
    const methods = new Set<string>()
    const bindings = new Map<string, ESTree.Node>()
    let contract: ESTree.Node | undefined
    let owner: string | undefined

    const check = (
      node: ESTree.Node,
      name: string,
      value: ESTree.Node | null | undefined,
      span: string,
    ) => {
      const actual = effectFnSpanName(value)

      if (
        (actual === undefined && (operation || service)) ||
        value?.type === 'ArrowFunctionExpression' ||
        value?.type === 'FunctionExpression'
      ) {
        context.report({ node, messageId: 'untraced', data: { name, span } })

        return
      }

      if (actual !== undefined && (service ? actual !== span : !actual.endsWith(`.${name}`))) {
        context.report({ node, messageId: 'misnamed', data: { name, span } })
      }
    }

    if (operation || role === 'job' || role === 'event-handler') {
      const prefix = pascalCase(module)

      return {
        ExportNamedDeclaration(node) {
          if (operation && node.declaration?.type === 'FunctionDeclaration') {
            const name = node.declaration.id?.name ?? ''

            context.report({
              node,
              messageId: 'untraced',
              data: { name, span: prefix + '.' + name },
            })
          }

          if (node.declaration?.type !== 'VariableDeclaration') {
            return
          }

          for (const declarator of node.declaration.declarations) {
            if (declarator.id.type === 'Identifier') {
              const { name } = declarator.id

              check(declarator, name, declarator.init, `${prefix}.${name}`)
            }
          }
        },
      }
    }

    if (!adapter && !service) {
      return {}
    }

    return {
      'Program:exit'(node) {
        for (const name of methods) {
          context.report({ node, messageId: 'untraced', data: { name, span: owner + '.' + name } })
        }
      },
      ClassDeclaration(node) {
        if (
          service &&
          node.superClass &&
          node.parent.type === 'ExportNamedDeclaration' &&
          node.body.body.length > 0
        ) {
          contract = node.superClass
          owner = node.id?.name
        }
      },
      TSPropertySignature(node) {
        const signature = node.typeAnnotation?.typeAnnotation

        if (
          contract &&
          node.start >= contract.start &&
          node.end <= contract.end &&
          node.key.type === 'Identifier' &&
          signature?.type === 'TSFunctionType' &&
          signature.returnType &&
          context.sourceCode.getText(signature.returnType).includes('Effect.Effect<')
        ) {
          methods.add(node.key.name)
        }
      },
      VariableDeclarator(node) {
        if (service && node.id.type === 'Identifier' && node.init) {
          bindings.set(node.id.name, node.init)
        }
      },
      CallExpression(node) {
        const { callee } = node
        const [implementation] = node.arguments

        if (
          callee.type !== 'MemberExpression' ||
          callee.object.type !== 'Identifier' ||
          callee.property.type !== 'Identifier' ||
          callee.property.name !== 'of' ||
          (service && callee.object.name !== owner) ||
          implementation?.type !== 'ObjectExpression'
        ) {
          return
        }

        for (const property of implementation.properties) {
          if (property.type === 'Property' && property.key.type === 'Identifier') {
            const { name } = property.key

            const value =
              property.value.type === 'Identifier'
                ? bindings.get(property.value.name)
                : property.value

            if (service && !methods.has(name) && effectFnSpanName(value) === undefined) {
              continue
            }

            methods.delete(name)
            check(property, name, value, `${callee.object.name}.${name}`)
          }
        }
      },
    }
  },
})
