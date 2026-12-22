import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option } from 'effect'
import { expect, test } from 'vitest'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

const everyPath = 100_000

const pathIds = (after: Option.Option<QualificationPathId>) =>
  runFixture(QualificationPathsReader.use(reader => reader.pathIds(after, everyPath)))

test('path identifiers continue in order after the last one already read', async () => {
  await createStudyFixture('60000000-0000-7000-8000-000000000003')
  await createStudyFixture('60000000-0000-7000-8000-000000000006')

  const [first, second] = await pathIds(Option.none())
  const rest = await pathIds(Option.some(first!))

  expect(rest[0]).toBe(second)
  expect(rest).not.toContain(first)
})
