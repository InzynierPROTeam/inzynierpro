import { defineRule, type ESTree } from '@oxlint/plugins'

import { apiFileRole } from '../../source-role-policy.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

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
      placement:
        'Keep service tags in application service, queue or port files. Keep queue construction in a queue file.',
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

    const { role, adapter, driver } = apiFileRole(path)
    const service = role === 'service' || role === 'queue'
    const port = !driver && (role === 'reader' || role === 'repository' || role === 'port')
    const operation = role === 'command' || role === 'query'
    const text = (node: ESTree.Node) => context.sourceCode.getText(node)

    const registered = path.endsWith('/layers.ts')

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

          if (!service && !port) {
            context.report({ node: declaration, messageId: 'placement' })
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

          if (port && declaration.body.body.length) {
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
              ((adapter && memberPath(d.init.callee)?.startsWith('Layer.')) ||
                memberPath(d.init.callee) === 'HttpApiBuilder.group') &&
              d.id.name !== 'layer'
            ) {
              context.report({ node: d, messageId: 'adapter' })
            }
          }
        }
      },
      ExportDefaultDeclaration(node) {
        if (service || registered || operation || adapter) {
          context.report({ node, messageId: 'composition' })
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

        const target = apiFileRole(source).role

        if (
          (role === 'job' && target === 'repository') ||
          (role === 'projection' && (target === 'reader' || target === 'port'))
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
