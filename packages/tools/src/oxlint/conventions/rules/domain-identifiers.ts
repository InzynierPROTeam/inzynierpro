import { defineRule, type Context, type ESTree } from '@oxlint/plugins'

import { productionUnitSource, type BackendLayer } from '../../backend-source.ts'
import { memberPath } from './member-path.ts'
import { normalizedPath } from './path.ts'

const modelLayers: ReadonlyArray<BackendLayer> = ['domain', 'ports', 'application']
const identifierName = /^ids?$|[a-z0-9]Ids?$/
const unbranded = /^Schema\.(?:String|NonEmptyString|Trimmed|UUID)$/
const listTypes = new Set(['Array', 'ReadonlyArray', 'ReadonlySet', 'Set'])

const plainString = (type: ESTree.TSType): boolean => {
  if (type.type === 'TSStringKeyword') {
    return true
  }

  if (type.type === 'TSArrayType') {
    return plainString(type.elementType)
  }

  if (type.type === 'TSTypeOperator') {
    return plainString(type.typeAnnotation)
  }

  if (type.type === 'TSUnionType') {
    return type.types.some(plainString)
  }

  if (type.type === 'TSTypeReference' && type.typeName.type === 'Identifier') {
    const [element] = type.typeArguments?.params ?? []

    return listTypes.has(type.typeName.name) && element !== undefined && plainString(element)
  }

  return false
}

const plainSchema = (node: ESTree.Node): boolean => {
  if (node.type === 'MemberExpression') {
    return unbranded.test(memberPath(node) ?? '')
  }

  if (node.type !== 'CallExpression' || node.callee.type !== 'MemberExpression') {
    return false
  }

  const { object, property } = node.callee

  if (property.type === 'Identifier' && property.name === 'check') {
    return plainSchema(object)
  }

  const [argument] = node.arguments

  return (
    object.type === 'Identifier' &&
    object.name === 'Schema' &&
    argument !== undefined &&
    argument.type !== 'SpreadElement' &&
    plainSchema(argument)
  )
}

const modelIdentifiers = (context: Context) => {
  const check = (node: ESTree.Node, name: ESTree.Node, plain: boolean) => {
    if (plain && name.type === 'Identifier' && identifierName.test(name.name)) {
      context.report({ node, messageId: 'branded', data: { name: name.name } })
    }
  }

  return {
    TSPropertySignature(node: ESTree.TSPropertySignature) {
      const type = node.typeAnnotation?.typeAnnotation

      check(node, node.key, type !== undefined && plainString(type))
    },
    Identifier(node: ESTree.Node) {
      if (node.type === 'Identifier' && 'typeAnnotation' in node && node.typeAnnotation) {
        check(node, node, plainString(node.typeAnnotation.typeAnnotation))
      }
    },
    Property(node: ESTree.ObjectProperty) {
      check(node, node.key, plainSchema(node.value))
    },
  }
}

export const domainIdentifiersRule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description:
        'Build identifiers from the shared branded Uuid schema and use them in the model.',
    },
    schema: [],
    messages: {
      branded: 'Type `{{name}}` with its branded identifier from @inzpro/domain.',
      uuid: 'Reuse Uuid from domain/common/id and apply the semantic brand instead of redefining UUID validation.',
      filename: 'Keep identifiers with their concept in <concept>.ts, without the -id suffix.',
    },
  },
  create(context) {
    const filename = normalizedPath(context.filename)
    const layer = productionUnitSource(filename)?.layer

    if (layer !== undefined && modelLayers.includes(layer)) {
      return modelIdentifiers(context)
    }

    if (
      !filename.includes('/packages/domain/src/modules/') ||
      /\.(test|spec)\.ts$/.test(filename)
    ) {
      return {}
    }

    const uuidNames = new Set<string>()

    return {
      ImportDeclaration(node) {
        if (!/\/common\/id(\.js)?$/.test(node.source.value)) {
          return
        }

        for (const specifier of node.specifiers) {
          if (
            specifier.type === 'ImportSpecifier' &&
            specifier.imported.type === 'Identifier' &&
            specifier.imported.name === 'Uuid'
          ) {
            uuidNames.add(specifier.local.name)
          }
        }
      },
      ExportNamedDeclaration(node) {
        if (node.declaration?.type !== 'VariableDeclaration') {
          return
        }

        for (const declaration of node.declaration.declarations) {
          const init = declaration.init
          const name = declaration.id.type === 'Identifier' ? declaration.id.name : undefined

          if (
            declaration.id.type === 'Identifier' &&
            declaration.id.name.endsWith('Id') &&
            (init?.type !== 'CallExpression' ||
              init.callee.type !== 'MemberExpression' ||
              init.callee.object.type !== 'Identifier' ||
              !uuidNames.has(init.callee.object.name) ||
              init.callee.property.type !== 'Identifier' ||
              init.callee.property.name !== 'pipe' ||
              !init.arguments.some(
                argument =>
                  argument.type === 'CallExpression' &&
                  argument.callee.type === 'MemberExpression' &&
                  argument.callee.property.type === 'Identifier' &&
                  argument.callee.property.name === 'brand' &&
                  argument.arguments[0]?.type === 'Literal' &&
                  argument.arguments[0].value === name,
              ))
          ) {
            context.report({ node: declaration, messageId: 'uuid' })
          }
        }
      },
      Program(node) {
        if (filename.endsWith('-id.ts')) {
          context.report({ node, messageId: 'filename' })
        }
      },
    }
  },
})
