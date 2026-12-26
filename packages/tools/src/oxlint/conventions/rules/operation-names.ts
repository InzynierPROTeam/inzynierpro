import { defineRule, type ESTree } from '@oxlint/plugins'

import { backendSource, type BackendSource } from '../../backend-source.ts'

type Operations = {
  readonly role: string
  readonly required: ReadonlyArray<string>
  readonly optional: ReadonlyArray<string>
  readonly part?: string
}

const operationsOf = ({ layer, name }: BackendSource): Operations | undefined => {
  const applicationRole = /(?:Command|Query|Workflow)$/.exec(name)?.[0]
  const only = (role: string, operation: string) => ({ role, required: [operation], optional: [] })

  if (layer === 'application' && applicationRole !== undefined) {
    return only(`*${applicationRole}`, 'execute')
  }

  if ((layer === 'application' || layer === 'domain') && name.endsWith('Decider')) {
    return { role: '*Decider', required: ['decide', 'evolve'], optional: ['initialState'] }
  }

  if (layer === 'jobs' && name.endsWith('Handler')) {
    return only('job handler', 'handle')
  }

  if (layer === 'http' && name.endsWith('Handlers')) {
    return { ...only('handler group', 'layer'), part: 'handlers' }
  }

  if (layer === 'infrastructure' && /^Sql[A-Z]/.test(name)) {
    return only('adapter', 'layer')
  }

  return undefined
}

const bindingNames = (declaration: ESTree.Declaration): Array<string> => {
  if (declaration.type === 'VariableDeclaration') {
    return declaration.declarations.flatMap(({ id }) => (id.type === 'Identifier' ? [id.name] : []))
  }

  if (declaration.type === 'FunctionDeclaration' && declaration.id !== null) {
    return [declaration.id.name]
  }

  return []
}

const parameterCount = (value: ESTree.Expression): number => {
  if (value.type === 'CallExpression') {
    const [operation] = value.arguments

    return operation === undefined || operation.type === 'SpreadElement'
      ? 0
      : parameterCount(operation)
  }

  return value.type === 'FunctionExpression' || value.type === 'ArrowFunctionExpression'
    ? value.params.length
    : 0
}

const parametersOfExecute = (declaration: ESTree.Declaration): number => {
  if (declaration.type === 'FunctionDeclaration') {
    return declaration.id?.name === 'execute' ? declaration.params.length : 0
  }

  if (declaration.type !== 'VariableDeclaration') {
    return 0
  }

  const execute = declaration.declarations.find(
    ({ id }) => id.type === 'Identifier' && id.name === 'execute',
  )

  return execute?.init ? parameterCount(execute.init) : 0
}

const exportedName = (name: ESTree.ModuleExportName) =>
  name.type === 'Identifier' ? name.name : name.value

const operationName = /^[a-z]/

export const operationNamesRule = defineRule({
  meta: {
    type: 'suggestion',
    docs: { description: 'Name the operation of a backend file after its role.' },
    schema: [],
    messages: {
      parameters:
        '`execute` takes one value. Pass a single obvious argument directly and several as one `Input` object.',
      missing:
        'Export `{{operation}}` from this {{role}}, so it reads as `{{file}}.{{operation}}`.',
      extra:
        'A {{role}} exports only {{operations}}. Keep `{{name}}` private or move it to the file that owns it.',
    },
  },
  create(context) {
    const source = backendSource(context.filename)

    if (source === undefined || source.test !== undefined || source.testing) {
      return {}
    }

    const operations = operationsOf(source)

    if (operations === undefined) {
      return {}
    }

    const { role, required, optional, part } = operations
    const allowed = [...required, ...optional, ...(part === undefined ? [] : [part])]
    const exported = new Set<string>()

    const record = (node: ESTree.Node, name: string) => {
      exported.add(name)

      if (operationName.test(name) && !allowed.includes(name)) {
        const list = required.map(operation => `\`${operation}\``).join(' and ')

        context.report({ node, messageId: 'extra', data: { role, operations: list, name } })
      }
    }

    return {
      ExportNamedDeclaration(node) {
        if (node.exportKind === 'type') {
          return
        }

        if (node.declaration !== null) {
          if (required.includes('execute') && parametersOfExecute(node.declaration) > 1) {
            context.report({ node, messageId: 'parameters' })
          }

          for (const name of bindingNames(node.declaration)) {
            record(node, name)
          }
        }

        for (const specifier of node.specifiers) {
          if (specifier.exportKind !== 'type') {
            record(specifier, exportedName(specifier.exported))
          }
        }
      },
      'Program:exit'(node) {
        if (part !== undefined && exported.has(part)) {
          return
        }

        for (const operation of required) {
          if (!exported.has(operation)) {
            context.report({
              node,
              messageId: 'missing',
              data: { operation, role, file: source.name },
            })
          }
        }
      },
    }
  },
})
