import { defineRule, type ESTree } from '@oxlint/plugins'
import { Predicate } from 'effect'

const v4Generators = new Set(['randomUUID', 'uuidV4', 'uuidV4Unsafe'])
const sqlGenerator = /\b(?:gen_random_uuid|uuid_generate_v4|uuidv4)\s*\(/i
const v4Literal = /[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-|-4000-8000-/i

const nameOf = (node: ESTree.Node) => (node.type === 'Identifier' ? node.name : undefined)

export const noUuidV4Rule = defineRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Identify rows with UUIDv7, assigned by PostgreSQL wherever possible.',
    },
    schema: [],
    messages: {
      generator:
        'Let PostgreSQL assign the id through DEFAULT uuidv7(). When the value is needed before the insert, use SecureRandom.uuidV7 from effect/crypto. Secrets need SecureRandom.randomBytes, not a UUID.',
      sql: 'Generate ids with uuidv7() instead of a UUIDv4 function.',
      literal:
        'Write fixed ids in the UUIDv7 shape, for example 00000000-0000-7000-8000-000000000001.',
    },
  },
  create(context) {
    const checkGenerator = (node: ESTree.Node, name: string | undefined) => {
      if (name !== undefined && v4Generators.has(name)) {
        context.report({ node, messageId: 'generator' })
      }
    }

    const checkText = (node: ESTree.Node, text: string) => {
      if (v4Literal.test(text)) {
        context.report({ node, messageId: 'literal' })
      }
    }

    return {
      MemberExpression(node) {
        checkGenerator(node, nameOf(node.property))
      },
      ImportSpecifier(node) {
        checkGenerator(node, nameOf(node.imported))
      },
      TemplateElement(node) {
        if (sqlGenerator.test(node.value.raw)) {
          context.report({ node, messageId: 'sql' })
        }

        checkText(node, node.value.raw)
      },
      Literal(node) {
        if (Predicate.isString(node.value)) {
          checkText(node, node.value)
        }
      },
    }
  },
})
