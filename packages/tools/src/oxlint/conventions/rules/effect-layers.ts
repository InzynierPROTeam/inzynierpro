import { defineRule, type ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const layerClass = /\.(?:service|queue)\.ts$/
const port = /\.(?:reader|repository|port)\.ts$/
const operation = /\.(?:query|command)\.ts$/
const adapter = /\.(?:reader|repository|port)\.\w+\.ts$/

export const effectLayersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep application services, ports and composition in their owning files.',
    },
    schema: [],
    messages: {
      live: 'Use layer for the implementation and a namespace import at the composition root.',
      service: 'Export one Context.Service with static readonly layer in its own file.',
      identifier: 'Use {{expected}} as the Context.Service identifier.',
      contract:
        'Capture dependencies in the layer. Public methods must not require other services.',
      adapter: 'Export the adapter as layer. Keep its port free of implementation details.',
      composition:
        'Register owned layers in layers.ts and wire dependencies in the composition root.',
      transaction:
        'Only commands and their transaction combinators own transactions. Extract shared operations from commands.',
      placement:
        'Keep service tags in application service, queue or port files. Keep queue construction in a queue file.',
      method:
        'Define effectful methods with Effect.fn and name the span after the service and method.',
      operation: 'Declare an application operation with a named Effect.fn.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)
    const module = path.match(/\/apps\/api\/src\/modules\/([^/]+)\//)?.[1]

    if (!path.includes('/apps/api/src/') || /\.(test|spec)\.ts$/.test(path)) {
      return {}
    }

    const checkName = (node: ESTree.VariableDeclarator) => {
      if (node.id.type === 'Identifier' && /^[A-Z]\w*Live$/.test(node.id.name)) {
        context.report({ node, messageId: 'live' })
      }
    }

    if (!module) {
      return { VariableDeclarator: checkName }
    }

    const service = layerClass.test(path)
    const text = (node: ESTree.Node) => context.sourceCode.getText(node)

    const registered = path.endsWith('/layers.ts')
    const projection = path.endsWith('.projection.ts')
    const readOnly = /\.(?:policy|projection|query|job)\.ts$/.test(path)
    let owner: string | undefined
    let contract: ESTree.Node | undefined
    const methods = new Set<string>()
    const spans = new Set<string>()

    return {
      VariableDeclarator: checkName,
      Program(node) {
        const exports = node.body.filter(item => item.type === 'ExportNamedDeclaration')

        const classes = exports.flatMap(item =>
          item.declaration?.type === 'ClassDeclaration' ? [item.declaration] : [],
        )

        if (service && classes.length !== 1) {
          context.report({ node, messageId: 'service' })
        }

        for (const declaration of classes) {
          const name = declaration.id?.name
          const base = declaration.superClass

          if (!base || !text(base).startsWith('Context.Service<')) {
            if (service) {
              context.report({ node: declaration, messageId: 'service' })
            }

            continue
          }

          if (!service && !port.test(path)) {
            context.report({ node: declaration, messageId: 'placement' })
          }

          if (service) {
            owner = name
            contract = base
          }

          const expected = 'api/modules/' + module + '/' + name

          if (
            base.type !== 'CallExpression' ||
            base.arguments[0]?.type !== 'Literal' ||
            base.arguments[0].value !== expected
          ) {
            context.report({ node: base, messageId: 'identifier', data: { expected } })
          }

          const layers = declaration.body.body.filter(
            member =>
              member.type === 'PropertyDefinition' &&
              member.static &&
              member.readonly &&
              member.key.type === 'Identifier' &&
              member.key.name === 'layer' &&
              member.value?.type === 'CallExpression' &&
              ['Layer.effect', 'Layer.sync', 'Layer.succeed'].includes(
                memberPath(member.value.callee) ?? '',
              ) &&
              (member.value.arguments[0]?.type === 'ThisExpression' ||
                (member.value.arguments[0]?.type === 'Identifier' &&
                  member.value.arguments[0].name === name)),
          )

          if (service && (layers.length !== 1 || declaration.body.body.length !== 1)) {
            context.report({ node: declaration, messageId: 'service' })
          }

          if (port.test(path) && declaration.body.body.length) {
            context.report({ node: declaration, messageId: 'adapter' })
          }
        }

        for (const item of exports) {
          if (item.exportKind === 'type') {
            continue
          }

          const value = item.declaration

          if (service && value?.type !== 'ClassDeclaration') {
            context.report({ node: item, messageId: 'service' })
          }

          if (operation.test(path) && value?.type === 'FunctionDeclaration') {
            context.report({ node: item, messageId: 'operation' })
          }

          if (value?.type !== 'VariableDeclaration') {
            continue
          }

          for (const d of value.declarations) {
            if (d.id.type !== 'Identifier') {
              continue
            }

            if (d.id.name.endsWith('RequestServices')) {
              context.report({ node: d, messageId: 'composition' })
            }

            if (
              d.init?.type === 'CallExpression' &&
              ((adapter.test(path) && memberPath(d.init.callee)?.startsWith('Layer.')) ||
                memberPath(d.init.callee) === 'HttpApiBuilder.group') &&
              d.id.name !== 'layer'
            ) {
              context.report({ node: d, messageId: 'adapter' })
            }

            if (
              operation.test(path) &&
              !(
                d.init?.type === 'CallExpression' &&
                d.init.callee.type === 'CallExpression' &&
                memberPath(d.init.callee.callee) === 'Effect.fn' &&
                d.init.callee.arguments[0]?.type === 'Literal'
              )
            ) {
              context.report({ node: d, messageId: 'operation' })
            }
          }
        }
      },
      ExportDefaultDeclaration(node) {
        if (service || registered || operation.test(path) || adapter.test(path)) {
          context.report({ node, messageId: 'composition' })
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
          text(signature.returnType).includes('Effect.Effect<')
        ) {
          methods.add(node.key.name)
        }
      },
      'Program:exit'(node) {
        for (const name of methods) {
          if (!spans.has(owner + '.' + name)) {
            context.report({ node, messageId: 'method' })
          }
        }
      },
      YieldExpression(node) {
        if (
          !service ||
          node.argument?.type !== 'Identifier' ||
          !/^[A-Z]/.test(node.argument.name)
        ) {
          return
        }

        let parent: ESTree.Node | null = node.parent

        while (parent && parent.type !== 'PropertyDefinition') {
          if (
            parent.type === 'CallExpression' &&
            parent.callee.type === 'CallExpression' &&
            memberPath(parent.callee.callee) === 'Effect.fn'
          ) {
            context.report({ node, messageId: 'contract' })

            return
          }

          parent = parent.parent
        }
      },
      TSTypeReference(node) {
        if (
          service &&
          text(node.typeName) === 'Effect.Effect' &&
          (node.typeArguments?.params.length ?? 0) > 2
        ) {
          context.report({ node, messageId: 'contract' })
        }
      },
      ImportDeclaration(node) {
        const source = node.source.value

        if (
          (path.endsWith('.command.ts') && source.endsWith('.command.js')) ||
          (source.endsWith('/transaction.js') &&
            !/\.(command|transaction)\.ts$/.test(path) &&
            node.specifiers.some(
              s => s.type === 'ImportSpecifier' && text(s.imported) === 'Transaction',
            ))
        ) {
          context.report({ node, messageId: 'transaction' })
        }

        if (
          (readOnly && source.endsWith('.repository.js')) ||
          (projection && /\.(?:reader|port|command)\.js$/.test(source)) ||
          (source.endsWith('.transaction.js') && !path.endsWith('.command.ts')) ||
          (source.endsWith('.command.js') &&
            /\.(?:service|policy|query|projection|transaction)\.ts$/.test(path))
        ) {
          context.report({ node, messageId: 'placement' })
        }

        if (
          source.endsWith('/layers.js') ||
          (path.includes('/http/') && source.includes('infrastructure/'))
        ) {
          context.report({ node, messageId: 'composition' })
        }
      },
      CallExpression(node) {
        const callee = node.callee

        if (memberPath(callee) === 'makeJobQueue' && !path.endsWith('.queue.ts')) {
          context.report({ node, messageId: 'placement' })
        }

        if (service && memberPath(callee) === 'Effect.fn') {
          const span = node.arguments[0]

          if (span?.type !== 'Literal' || !String(span.value).startsWith(owner + '.')) {
            context.report({ node, messageId: 'method' })
          } else {
            spans.add(String(span.value))
          }
        }

        if (callee.type !== 'MemberExpression' || callee.object.type !== 'Identifier') {
          return
        }

        const method = text(callee.property)

        if (
          (callee.object.name === 'Layer' &&
            (method.startsWith('provide') || (method.startsWith('merge') && !registered))) ||
          (callee.object.name === 'Effect' && method.startsWith('provide'))
        ) {
          context.report({ node, messageId: 'composition' })
        }
      },
    }
  },
})
