import { defineRule, type ESTree, type Fixer } from '@oxlint/plugins'

import {
  importedBackendPath,
  rewrittenBackendSource,
  classifyBackendPath,
} from '../../backend-source.ts'
import { canRenameReferences, replaceReferences } from '../../rename-binding.ts'

const operationFile =
  /(?:Command|Query|Workflow|Decider|Policy|Mapper|Handlers?|Fixtures)$|^(?:Sql|InMemory)[A-Z]/

const errorFile = /Errors$/
const statementsFile = /Statements$/
const operationName = /^[a-z]/

const importedName = (name: ESTree.ModuleExportName) =>
  name.type === 'Identifier' ? name.name : name.value

type ValueImport = ESTree.ImportSpecifier | ESTree.ImportNamespaceSpecifier

export const namespaceImportsRule = defineRule({
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description:
        'Import operations as a namespace named after their file, and services, schemas and errors by name.',
    },
    schema: [],
    messages: {
      namespace: 'Import the operations of {{file}} as `import * as {{file}}`.',
      named: 'Import from {{file}} by name: it declares a contract or errors, not operations.',
    },
  },
  create(context) {
    const source = rewrittenBackendSource(context.filename)

    if (source === undefined) {
      return {}
    }

    const statementFor = (node: ESTree.ImportDeclaration, specifiers: Array<string>) =>
      `import type { ${specifiers.join(', ')} } from '${node.source.value}'`

    const fixImport = (
      fixer: Fixer,
      node: ESTree.ImportDeclaration,
      file: string,
      misused: ReadonlyArray<ValueImport>,
    ) => {
      const variables = misused.map(specifier => ({
        specifier,
        variable: context.sourceCode.getDeclaredVariables(specifier)[0],
      }))

      const kept = node.specifiers.filter(specifier => !misused.some(item => item === specifier))

      const reusable = context.sourceCode.ast.body.some(
        statement =>
          statement.type === 'ImportDeclaration' &&
          statement.source.value === node.source.value &&
          statement.specifiers.some(
            specifier =>
              specifier.type === 'ImportNamespaceSpecifier' &&
              specifier.local.name === file &&
              !misused.some(item => item.range[0] === specifier.range[0]),
          ),
      )

      const taken = context.sourceCode.getScope(node).set.has(file) && !reusable

      const safe = variables.every(
        ({ specifier, variable }) =>
          variable !== undefined &&
          (specifier.local.name === file || canRenameReferences(context, variable, file, reusable)),
      )

      if (taken || !safe || kept.some(specifier => specifier.type !== 'ImportSpecifier')) {
        return []
      }

      const types = kept.map(specifier => context.sourceCode.getText(specifier))
      const named = kept.filter(specifier => specifier.type === 'ImportSpecifier')

      const typesOnly = named.every(
        specifier => specifier.importKind === 'type' || node.importKind === 'type',
      )

      const rest = typesOnly
        ? statementFor(
            node,
            types.map(text => text.replace(/^type /, '')),
          )
        : `import { ${types.join(', ')} } from '${node.source.value}'`

      const statements = [
        ...(reusable ? [] : [`import * as ${file} from '${node.source.value}'`]),
        ...(kept.length === 0 ? [] : [rest]),
      ]

      const references = variables.flatMap(({ specifier, variable }) => {
        if (variable === undefined) {
          return []
        }

        if (specifier.type === 'ImportNamespaceSpecifier') {
          return replaceReferences(fixer, variable, file)
        }

        return replaceReferences(fixer, variable, `${file}.${importedName(specifier.imported)}`)
      })

      return [fixer.replaceText(node, statements.join('\n')), ...references]
    }

    return {
      ImportDeclaration(node) {
        const path = importedBackendPath(context.filename, node.source.value)

        if (path === undefined) {
          return
        }

        const { name: file, layer, legacy } = classifyBackendPath(path)

        if (legacy) {
          return
        }

        if (layer === 'ports' || errorFile.test(file)) {
          const namespace = node.specifiers.find(
            specifier => specifier.type === 'ImportNamespaceSpecifier',
          )

          if (namespace !== undefined && node.importKind !== 'type') {
            context.report({ node: namespace, messageId: 'named', data: { file } })
          }

          return
        }

        const adapter = layer === 'infrastructure' && !statementsFile.test(file)

        if (!(adapter || operationFile.test(file)) || node.importKind === 'type') {
          return
        }

        const misused = node.specifiers.filter((specifier): specifier is ValueImport => {
          if (specifier.type === 'ImportNamespaceSpecifier') {
            return specifier.local.name !== file
          }

          return (
            specifier.type === 'ImportSpecifier' &&
            specifier.importKind !== 'type' &&
            operationName.test(importedName(specifier.imported))
          )
        })

        if (misused.length === 0) {
          return
        }

        context.report({
          node,
          messageId: 'namespace',
          data: { file },
          fix: fixer => fixImport(fixer, node, file, misused),
        })
      },
    }
  },
})
