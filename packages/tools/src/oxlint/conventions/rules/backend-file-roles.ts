import { defineRule } from '@oxlint/plugins'

import { backendSource } from '../../backend-source.ts'
import { backendFileRole } from '../../source-role-policy.ts'

export const backendFileRolesRule = defineRule({
  meta: {
    type: 'problem',
    docs: { description: 'Give every backend file a place and a name from the file-role table.' },
    schema: [],
    messages: {
      name: 'This file has no role. {{folder}}/ holds {{description}}.',
      folder:
        'No role is defined for {{folder}}/. Move the file, or name the folder in backendFileRoles (packages/tools/src/oxlint/source-role-policy.ts).',
    },
  },
  create(context) {
    const source = backendSource(context.filename)

    if (source === undefined || source.legacy) {
      return {}
    }

    const { folder, role, accepted } = backendFileRole(source.root, source.path)
    const location = folder === '' ? `${source.root}/src` : folder

    return {
      Program(node) {
        if (role === undefined) {
          context.report({ node, messageId: 'folder', data: { folder: location } })
        } else if (!accepted) {
          context.report({
            node,
            messageId: 'name',
            data: { folder: location, description: role.description },
          })
        }
      },
    }
  },
})
