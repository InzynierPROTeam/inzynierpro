import type { Context, ESTree, Visitor } from '@oxlint/plugins'

import type { BackendSource } from '../../backend-source.ts'
import { forwardedContext, isServiceClass, isStaticLayer, rootCall } from './layer-syntax.ts'
import { memberPath } from './member-path.ts'

const layerFactory = 'Layer.'
const handlerGroup = 'HttpApiBuilder.group'
const queueFactory = 'makeJobQueue'
const effectType = 'Effect.Effect'
const wiring = /^(?:provide|merge)/
const liveName = /^[A-Z]\w*Live$/
const fetchOptions = 'FetchHttpClient.RequestInit'

export const effectUnitLayers = (context: Context, source: BackendSource): Visitor => {
  const { layer, name, unit, path } = source
  const registry = layer === 'entry' && name === 'layers'
  const port = layer === 'ports'
  const application = layer === 'application'
  const adapter = layer === 'infrastructure'
  const queue = adapter && path.includes('/infrastructure/jobs/') && name.endsWith('Queue')
  const clientAdapter = adapter && path.includes('/infrastructure/integrations/')

  const handlers =
    (layer === 'http' && name.endsWith('Handlers')) || (layer === 'mcp' && name.endsWith('Tools'))

  const text = (node: ESTree.Node) => context.sourceCode.getText(node)
  const contracts: Array<ESTree.Node> = []
  const services: Array<ESTree.Class> = []

  const within = (outer: ESTree.Node, node: ESTree.Node) =>
    node.start >= outer.start && node.end <= outer.end

  const report = (node: ESTree.Node, messageId: string, data: Record<string, string> = {}) => {
    context.report({ node, messageId, data })
  }

  return {
    Program(node) {
      const exports = node.body.filter(item => item.type === 'ExportNamedDeclaration')

      const declared = exports.flatMap(item =>
        item.declaration?.type === 'ClassDeclaration' && isServiceClass(item.declaration, text)
          ? [item.declaration]
          : [],
      )

      for (const item of exports) {
        const value = item.declaration

        if (application && declared.length > 0 && item.exportKind !== 'type') {
          if (value?.type !== 'ClassDeclaration' && value?.type !== 'TSTypeAliasDeclaration') {
            report(item, 'service')
          }
        }

        if (value?.type !== 'VariableDeclaration' || !(adapter || handlers)) {
          continue
        }

        for (const declaration of value.declarations) {
          const made = declaration.init ? memberPath(rootCall(declaration.init)) : undefined

          if (
            declaration.id.type === 'Identifier' &&
            declaration.id.name !== 'layer' &&
            (made?.startsWith(layerFactory) || made === handlerGroup)
          ) {
            report(declaration, 'adapter')
          }
        }
      }

      if (application && declared.length > 1) {
        report(node, 'service')
      }
    },
    ClassDeclaration(node) {
      if (!isServiceClass(node, text) || !node.id || !node.superClass) {
        return
      }

      if (!(port || application || queue)) {
        report(node, 'placement')

        return
      }

      services.push(node)
      contracts.push(node.superClass)

      const expected = `backend/${unit.name}/${node.id.name}`
      const base = node.superClass

      if (
        base.type !== 'CallExpression' ||
        base.arguments[0]?.type !== 'Literal' ||
        base.arguments[0].value !== expected
      ) {
        report(base, 'identifier', { expected })
      }

      const members = node.body.body

      if (port && members.length > 0) {
        report(node, 'port')
      }

      if (
        application &&
        (node.id.name !== name || members.length !== 1 || !isStaticLayer(members[0], node.id.name))
      ) {
        report(node, 'service')
      }
    },
    TSTypeReference(node) {
      const required = node.typeArguments?.params[2]

      if (
        required &&
        text(node.typeName) === effectType &&
        contracts.some(contract => within(contract, node)) &&
        !forwardedContext(node, text(required), text)
      ) {
        report(node, 'contract')
      }
    },
    YieldExpression(node) {
      if (
        node.argument?.type !== 'Identifier' ||
        !/^[A-Z]/.test(node.argument.name) ||
        !services.some(service => within(service, node))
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
          report(node, 'contract')

          return
        }

        parent = parent.parent
      }
    },
    VariableDeclarator(node) {
      if (node.id.type === 'Identifier' && liveName.test(node.id.name)) {
        report(node, 'live')
      }
    },
    ExportDefaultDeclaration(node) {
      report(node, 'composition')
    },
    CallExpression(node) {
      const called = memberPath(node.callee)

      if (called === undefined) {
        return
      }

      if (called.startsWith('Effect.provide')) {
        const [key] = node.arguments

        if (!(clientAdapter && key && text(key) === fetchOptions)) {
          report(node, 'composition')
        }

        return
      }

      if (called === queueFactory && !queue) {
        report(node, 'placement')

        return
      }

      if (called === handlerGroup && !handlers) {
        report(node, 'declaration')

        return
      }

      if (!called.startsWith(layerFactory)) {
        return
      }

      if (wiring.test(called.slice(layerFactory.length))) {
        if (!registry) {
          report(node, 'composition')
        }

        return
      }

      const inService = application && services.some(service => within(service, node))

      if (!(adapter || handlers || registry || inService)) {
        report(node, 'declaration')
      }
    },
  }
}
