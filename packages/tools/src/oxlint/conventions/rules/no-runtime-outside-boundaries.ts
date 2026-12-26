import { defineRule } from '@oxlint/plugins'

import { productionBackendSource } from '../../backend-source.ts'

const runner = /^run[A-Z]/
const authSource = /\/packages\/auth\/src\/(.+)$/
const betterAuthBridge = 'index.ts'

const outsideBoundaries = (filename: string) => {
  const authFile = authSource.exec(filename.replaceAll('\\', '/'))?.[1]

  if (authFile !== undefined) {
    return authFile !== betterAuthBridge && !authFile.endsWith('.test.ts')
  }

  const source = productionBackendSource(filename)

  return (
    source !== undefined && source.name !== 'main' && !/^runtime\/(?!database\/)/.test(source.path)
  )
}

export const noRuntimeOutsideBoundariesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Only the entry points and the shared runtime run Effects.' },
    schema: [],
    messages: {
      runtime:
        'Return the Effect to the caller. Effects run only in main.ts, runtime/, testing/ and the Better Auth bridge.',
    },
  },
  create(context) {
    if (!outsideBoundaries(context.filename)) {
      return {}
    }

    return {
      ImportDeclaration(node) {
        const specifier = node.source.value

        const names = node.specifiers.map(imported =>
          imported.type === 'ImportSpecifier' && imported.imported.type === 'Identifier'
            ? imported.imported.name
            : '',
        )

        const managed = specifier === 'effect/ManagedRuntime' || names.includes('ManagedRuntime')
        const runs = specifier === 'effect/Effect' && names.some(name => runner.test(name))

        if (managed || runs) {
          context.report({ node, messageId: 'runtime' })
        }
      },
      MemberExpression(node) {
        if (
          node.object.type === 'Identifier' &&
          node.object.name === 'Effect' &&
          node.property.type === 'Identifier' &&
          runner.test(node.property.name)
        ) {
          context.report({ node, messageId: 'runtime' })
        }
      },
    }
  },
})
