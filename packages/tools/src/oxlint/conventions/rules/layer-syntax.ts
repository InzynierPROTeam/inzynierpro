import type { ESTree } from '@oxlint/plugins'

import { memberPath } from './member-path.ts'

const layerConstructors = ['Layer.effect', 'Layer.sync', 'Layer.succeed']

type Text = (node: ESTree.Node) => string

export const forwardedContext = (node: ESTree.TSTypeReference, name: string, text: Text) => {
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

export const isServiceClass = (node: ESTree.Class, text: Text) =>
  node.superClass !== null &&
  node.superClass !== undefined &&
  text(node.superClass).startsWith('Context.Service<')

export const isStaticLayer = (member: ESTree.ClassElement | undefined, owner: string | undefined) =>
  member?.type === 'PropertyDefinition' &&
  member.static &&
  member.readonly === true &&
  member.key.type === 'Identifier' &&
  member.key.name === 'layer' &&
  member.value?.type === 'CallExpression' &&
  layerConstructors.includes(memberPath(member.value.callee) ?? '') &&
  (member.value.arguments[0]?.type === 'ThisExpression' ||
    (member.value.arguments[0]?.type === 'Identifier' && member.value.arguments[0].name === owner))

export const rootCall = (node: ESTree.Expression): ESTree.Expression => {
  if (node.type !== 'CallExpression') {
    return node
  }

  const { callee } = node

  if (
    callee.type === 'MemberExpression' &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'pipe'
  ) {
    return rootCall(callee.object)
  }

  return callee
}
