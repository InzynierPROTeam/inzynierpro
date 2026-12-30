import { existsSync, globSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const root = new URL('../../../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')

const documents = globSync(['*.md', 'docs/**/*.md', 'apps/*/*.md', 'packages/*/*.md'], {
  cwd: root.pathname,
})

const decisions = globSync('docs/adr/*.md', { cwd: root.pathname }).map(path =>
  path.slice('docs/'.length),
)

const relativeLink = /\]\((?!https?:|mailto:|asset:|#)([^)\s#]+)/g

describe('documentation', () => {
  it('links only to files that exist', () => {
    const broken = documents.flatMap(document =>
      [...read(document).matchAll(relativeLink)].flatMap(([, link = '']) =>
        existsSync(new URL(link, new URL(document, root))) ? [] : [`${document} -> ${link}`],
      ),
    )

    expect(broken).toEqual([])
  })

  it('numbers every decision record once', () => {
    const numbers = decisions.map(path => path.slice('adr/'.length, 'adr/0000'.length))

    expect(numbers.filter((number, index) => numbers.indexOf(number) !== index)).toEqual([])
  })

  it('describes every API module in the architecture document', () => {
    const architecture = read('docs/architecture.md')

    const modules = globSync('packages/backend/src/modules/*', { cwd: root.pathname })

    expect(modules).not.toEqual([])
    expect(
      modules.filter(
        path =>
          !architecture.includes(`| \`${path.slice('packages/backend/src/modules/'.length)}\``),
      ),
    ).toEqual([])
  })

  it('maps every decision record in the specifications', () => {
    const map = read('docs/specifications.md')

    expect(decisions.filter(path => !map.includes(`(${path})`))).toEqual([])
  })
})
