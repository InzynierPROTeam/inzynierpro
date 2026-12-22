import { defineRule, type ESTree } from '@oxlint/plugins'

import { legacyModuleSource, sharedOrLegacySource } from '../../backend-source.ts'
import { apiFileRole } from '../../source-role-policy.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const forwardedContext = (
  node: ESTree.TSTypeReference,
  name: string,
  text: (node: ESTree.Node) => string,
) => {
  const parent = node.parent

  if (parent.type !== 'TSTypeAnnotation') {
    return false
  }

  const annotated = parent.parent
  const signature = annotated.type === 'Identifier' ? annotated.parent : annotated

  if (signature.type !== 'TSFunctionType') {
    return false
  }

  return (
    signature.typeParameters?.params.some(parameter => text(parameter.name) === name) &&
    signature.params.some(
      parameter =>
        parameter.type === 'Identifier' &&
        parameter.typeAnnotation?.typeAnnotation.type === 'TSTypeReference' &&
        text(parameter.typeAnnotation.typeAnnotation.typeName) === 'Effect.Effect' &&
        parameter.typeAnnotation.typeAnnotation.typeArguments?.params[2] !== undefined &&
        text(parameter.typeAnnotation.typeAnnotation.typeArguments.params[2]) === name,
    )
  )
}

export const effectLayersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep application services, adapters and composition in their owning files.',
    },
    schema: [],
    messages: {
      live: 'Use layer for the implementation and a namespace import at the composition root.',
      service: 'Export one Context.Service with static readonly layer in its own file.',
      identifier: 'Use {{expected}} as the Context.Service identifier.',
      contract:
        'Capture dependencies in the layer. Public methods must not require other services.',
      adapter:
        'Export the adapter as layer. Keep its application contract free of adapter details.',
      composition:
        'Register owned layers in layers.ts and wire dependencies in the composition root.',
      placement:
        'Keep service tags in application service, queue, reader or repository files. Keep queue construction in a queue file.',
    },
  },
  create(context) {
    const path = normalizedPath(context.filename)
    const moduleSource = legacyModuleSource(path)
    const module = moduleSource?.unit.name

    if (sharedOrLegacySource(path) === undefined || /\.(test|spec)\.ts$/.test(path)) {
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

    const { role, adapter } = apiFileRole(path)
    const service = !adapter && role === 'service'
    const queue = role === 'queue'
    const persistence = !adapter && (role === 'reader' || role === 'repository')
    const operation = role === 'command' || role === 'query'
    const text = (node: ESTree.Node) => context.sourceCode.getText(node)

    const registered = path.endsWith('/layers.ts')
    let contract: ESTree.Node | undefined

    return {
      VariableDeclarator: checkName,
      Program(node) {
        const exports = node.body.filter(item => item.type === 'ExportNamedDeclaration')

        const classes = exports.flatMap(item =>
          item.declaration?.type === 'ClassDeclaration' ? [item.declaration] : [],
        )

        const localImplementation =
          service && classes.some(declaration => declaration.body.body.length > 0)

        if ((service || queue) && classes.length !== 1) {
          context.report({ node, messageId: 'service' })
        }

        for (const declaration of classes) {
          const name = declaration.id?.name
          const base = declaration.superClass

          if (!base || !text(base).startsWith('Context.Service<')) {
            if (service || queue) {
              context.report({ node: declaration, messageId: 'service' })
            }

            continue
          }

          if (!service && !queue && !persistence) {
            context.report({ node: declaration, messageId: 'placement' })
          }

          if (service || queue) {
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

          if (
            (queue || (service && declaration.body.body.length > 0)) &&
            (layers.length !== 1 || declaration.body.body.length !== 1)
          ) {
            context.report({ node: declaration, messageId: 'service' })
          }

          if (persistence && declaration.body.body.length) {
            context.report({ node: declaration, messageId: 'adapter' })
          }
        }

        for (const item of exports) {
          if (item.exportKind === 'type') {
            continue
          }

          const value = item.declaration

          if ((localImplementation || queue) && value?.type !== 'ClassDeclaration') {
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
        if (service || queue || registered || operation || adapter) {
          context.report({ node, messageId: 'composition' })
        }
      },
      YieldExpression(node) {
        if (
          (!service && !queue) ||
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
          contract &&
          node.start >= contract.start &&
          node.end <= contract.end &&
          text(node.typeName) === 'Effect.Effect' &&
          node.typeArguments?.params[2] &&
          !forwardedContext(node, text(node.typeArguments.params[2]), text)
        ) {
          context.report({ node, messageId: 'contract' })
        }
      },
      ImportDeclaration(node) {
        const source = node.source.value

        const target = apiFileRole(source).role

        if (
          (role === 'job' && target === 'repository') ||
          (role === 'projection' &&
            (target === 'reader' || source.endsWith('/FileStorageService.js')))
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

        if (memberPath(callee) === 'makeJobQueue' && !queue) {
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
