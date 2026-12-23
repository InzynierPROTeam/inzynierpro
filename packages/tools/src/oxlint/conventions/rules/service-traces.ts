import type { Context, ESTree, Visitor } from '@oxlint/plugins'

import { effectFnSpanName, traceCheck } from './trace-check.ts'

export const serviceTraces = (context: Context, service: boolean): Visitor => {
  const check = traceCheck(context, service, service)
  const methods = new Set<string>()
  const bindings = new Map<string, ESTree.Node>()
  let contract: ESTree.Node | undefined
  let owner: string | undefined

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
}
