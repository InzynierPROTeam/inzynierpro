import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'

import { Predicate } from 'effect'
import { parseSync, type Program, Visitor } from 'oxc-parser'
import { describe, expect, it } from 'vitest'

import { backendRoots } from '../oxlint/architecture-policy.ts'
import { classifyBackendPath } from '../oxlint/backend-source.ts'

const root = new URL('../../../../', import.meta.url)
const everyName = '*'
const backend = 'packages/backend/src'
const packageEntry = /^@inzpro\/backend\/(http|worker|database|telemetry)$/
const ownedByTools = /^packages\/backend\/src\/database\/(?:tables|migrations)\//

type Sources = ReadonlyMap<string, string>

const resolved = (file: string, specifier: string) => {
  const entry = packageEntry.exec(specifier)?.[1]

  if (entry !== undefined) {
    return `${backend}/${entry}.ts`
  }

  if (specifier.startsWith('~backend/')) {
    return `${backend}/${specifier.slice('~backend/'.length).replace(/\.js$/, '.ts')}`
  }

  return specifier.startsWith('.')
    ? posix.join(posix.dirname(file), specifier).replace(/\.js$/, '.ts')
    : undefined
}

const exportedName = (name: { type: string; name?: string; value?: unknown }) =>
  String(name.type === 'Identifier' ? name.name : name.value)

const usedNames = (file: string, program: Program) => {
  const used: Array<string> = []
  const namespaces = new Map<string, string>()
  const members = new Map<string, number>()
  const mentions = new Map<string, number>()

  const use = (specifier: string, name: string) => {
    const target = resolved(file, specifier)

    if (target !== undefined) {
      used.push(`${target}#${name}`)
    }
  }

  const useMember = (owner: string, name: string) => {
    const target = namespaces.get(owner)

    if (target !== undefined) {
      members.set(owner, (members.get(owner) ?? 0) + 1)
      use(target, name)
    }
  }

  new Visitor({
    ImportDeclaration(node) {
      for (const specifier of node.specifiers) {
        if (specifier.type === 'ImportSpecifier') {
          use(node.source.value, exportedName(specifier.imported))
        } else if (specifier.type === 'ImportNamespaceSpecifier') {
          namespaces.set(specifier.local.name, node.source.value)
        }
      }
    },
    ExportNamedDeclaration(node) {
      if (node.source !== null) {
        for (const specifier of node.specifiers) {
          use(node.source.value, exportedName(specifier.local))
        }
      }
    },
    ExportAllDeclaration(node) {
      use(node.source.value, everyName)
    },
    ImportExpression(node) {
      if (node.source.type === 'Literal' && Predicate.isString(node.source.value)) {
        use(node.source.value, everyName)
      }
    },
    TSImportType(node) {
      use(node.source.value, everyName)
    },
    Identifier(node) {
      mentions.set(node.name, (mentions.get(node.name) ?? 0) + 1)
    },
    MemberExpression(node) {
      if (node.object.type === 'Identifier' && node.property.type === 'Identifier') {
        useMember(node.object.name, node.property.name)
      }
    },
    TSQualifiedName(node) {
      if (node.left.type === 'Identifier') {
        useMember(node.left.name, node.right.name)
      }
    },
  }).visit(program)

  for (const [name, target] of namespaces) {
    if ((mentions.get(name) ?? 0) > (members.get(name) ?? 0) + 1) {
      use(target, everyName)
    }
  }

  return { used, mentions }
}

const declaredExports = (program: Program) =>
  program.body.flatMap(statement => {
    if (statement.type !== 'ExportNamedDeclaration' || statement.source !== null) {
      return []
    }

    const { declaration, specifiers } = statement

    if (declaration === null) {
      return specifiers.map(specifier => exportedName(specifier.exported))
    }

    if (declaration.type === 'VariableDeclaration') {
      return declaration.declarations.flatMap(({ id }) => (id.type === 'Identifier' ? id.name : []))
    }

    return 'id' in declaration && declaration.id?.type === 'Identifier' ? declaration.id.name : []
  })

const isChecked = (file: string) => {
  const source = backendRoots.find(backendRoot => file.startsWith(`${backendRoot}/src/`))

  return (
    source !== undefined &&
    !ownedByTools.test(file) &&
    !classifyBackendPath(file.slice(`${source}/src/`.length)).legacy
  )
}

const deadExports = (sources: Sources) => {
  const parsed = [...sources].map(([file, code]) => {
    const { program } = parseSync(file, code)

    return { file, program, ...usedNames(file, program) }
  })

  const used = new Set(parsed.flatMap(source => source.used))

  return parsed.flatMap(({ file, program, mentions }) =>
    isChecked(file)
      ? declaredExports(program)
          .filter(
            name =>
              (mentions.get(name) ?? 0) <= 1 &&
              !used.has(`${file}#${name}`) &&
              !used.has(`${file}#${everyName}`),
          )
          .map(name => `${file}#${name}`)
      : [],
  )
}

const repositorySources = () => {
  const listed = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '--', 'apps', 'packages'],
    { cwd: root, encoding: 'utf8' },
  )

  const files = listed
    .split('\n')
    .filter(path => /\.tsx?$/.test(path) && existsSync(new URL(path, root)))

  return new Map(files.map(path => [path, readFileSync(new URL(path, root), 'utf8')]))
}

describe('dead code', () => {
  it('reports an export that nothing imports or reads', () => {
    const owner = `${backend}/modules/gamification/domain/Streak.ts`
    const reader = `${backend}/modules/gamification/application/StreakQuery.ts`

    expect(
      deadExports(
        new Map([
          [
            owner,
            'export const imported = 1\nexport const member = 1\nexport const local = 1\nexport const read = local\nexport const dead = 1\nexport type Shape = string\n',
          ],
          [
            reader,
            "import * as Streak from '../domain/Streak.js'\nimport { imported, read } from '~backend/modules/gamification/domain/Streak.js'\nimport type { Shape } from '../domain/Streak.js'\nconst all: Shape = imported + read + Streak.member\n",
          ],
        ]),
      ),
    ).toEqual([`${owner}#dead`])
  })

  it('counts a namespace passed as a value as a use of everything in it', () => {
    const owner = `${backend}/modules/gamification/domain/Streak.ts`

    expect(
      deadExports(
        new Map([
          [owner, 'export const hidden = 1\n'],
          [
            `${backend}/worker.ts`,
            "import * as Streak from './modules/gamification/domain/Streak.js'\nconsole.log(Streak)\n",
          ],
        ]),
      ),
    ).toEqual([])
  })

  it('finds no dead export in rewritten backend code', () => {
    const sources = repositorySources()

    expect([...sources.keys()].filter(isChecked)).not.toEqual([])
    expect(deadExports(sources)).toEqual([])
  })
})
