import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { Schema } from 'effect'

const Metric = Schema.Struct({ total: Schema.Finite, covered: Schema.Finite })

const Metrics = Schema.Struct({
  lines: Metric,
  statements: Metric,
  functions: Metric,
  branches: Metric,
})

const decodeSummary = Schema.decodeUnknownSync(
  Schema.fromJsonString(Schema.Record(Schema.String, Metrics)),
)

const summaryKey = 'total'
const backend = 'packages/backend'
const percentScale = 100

const backendResponsibilities = [
  {
    name: 'Authorization',
    files: /\/(?:modules\/staff\/|\w+Access\.ts$|runtime\/http\/(?:Authentication|RateLimit)\.ts$)/,
  },
  { name: 'Workflows', files: /\/src\/workflows\// },
  { name: 'Domain', files: /\/domain\// },
  { name: 'Application', files: /\/application\// },
  { name: 'Persistence', files: /\/(?:infrastructure\/persistence|src\/(?:runtime\/)?database)\// },
  {
    name: 'HTTP, jobs and integrations',
    files: /\/modules\/[^/]+\/(?:http|jobs|infrastructure)\//,
  },
  { name: 'Runtime', files: /\/src\/runtime\// },
  { name: 'Composition, seed and the rest', files: /./ },
]

const percent = (metrics: ReadonlyArray<typeof Metric.Type>) => {
  const total = metrics.reduce((sum, metric) => sum + metric.total, 0)
  const covered = metrics.reduce((sum, metric) => sum + metric.covered, 0)

  return total === 0 ? '–' : `${((covered / total) * percentScale).toFixed(1)}%`
}

const row = (name: string, files: ReadonlyArray<typeof Metrics.Type>) =>
  `| ${name} | ${percent(files.map(file => file.lines))} | ${percent(files.map(file => file.statements))} | ${percent(files.map(file => file.functions))} | ${percent(files.map(file => file.branches))} |`

const table = (heading: string, rows: ReadonlyArray<string>) => [
  `| ${heading} | Lines | Statements | Functions | Branches |`,
  '| --- | --- | --- | --- | --- |',
  ...rows,
]

const reports = ['apps', 'packages'].flatMap(group =>
  readdirSync(group).flatMap(name => {
    const report = join(group, name, 'coverage', 'coverage-summary.json')

    return existsSync(report)
      ? [{ workspace: `${group}/${name}`, summary: decodeSummary(readFileSync(report, 'utf8')) }]
      : []
  }),
)

const workspaceRows = reports.map(({ workspace, summary }) =>
  row(
    workspace,
    Object.entries(summary).flatMap(([key, metrics]) => (key === summaryKey ? [metrics] : [])),
  ),
)

const backendRows = reports
  .filter(({ workspace }) => workspace === backend)
  .flatMap(({ summary }) => {
    const entries = Object.entries(summary).filter(([key]) => key !== summaryKey)

    return backendResponsibilities.map(({ name }) =>
      row(
        name,
        entries
          .filter(
            ([path]) =>
              backendResponsibilities.find(({ files }) => files.test(path))?.name === name,
          )
          .map(([, metrics]) => metrics),
      ),
    )
  })

console.log(
  [
    '## Test coverage',
    '',
    'Informational only; no threshold blocks a change.',
    '',
    ...table('Workspace', workspaceRows),
    '',
    `### ${backend} by responsibility`,
    '',
    'Each file counts once, in the first row that matches it.',
    '',
    ...table('Responsibility', backendRows),
  ].join('\n'),
)
