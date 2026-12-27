import { ManagedExamBlueprints } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { Schema } from 'effect'
import { expect, test } from 'vitest'

import { selectableDocuments, toFormValue, toPayload } from './blueprint-form'

const road = '10000000-0000-7000-8000-000000000001'
const bridge = '10000000-0000-7000-8000-000000000002'
const shared = '20000000-0000-7000-8000-000000000001'
const roadOnly = '20000000-0000-7000-8000-000000000002'

const { blueprints, documents } = Schema.decodeSync(ManagedExamBlueprints)({
  blueprints: [
    {
      id: '30000000-0000-7000-8000-000000000001',
      version: 2,
      durationMinutes: 30,
      passThreshold: 1,
      sections: [
        {
          position: 1,
          name: 'Law',
          questionCount: 2,
          documents: [{ id: shared, title: 'Act' }],
        },
      ],
      pathIds: [road, bridge],
    },
  ],
  paths: [],
  documents: [
    { id: shared, title: 'Act', pathIds: [road, bridge] },
    { id: roadOnly, title: 'Road norm', pathIds: [road] },
  ],
})

test('a new version starts from the published one', () => {
  expect(toPayload(toFormValue(blueprints[0]))).toEqual({
    durationMinutes: 30,
    passThreshold: 1,
    sections: [{ name: 'Law', questionCount: 2, documentIds: [shared] }],
  })
})

test('only documents every assigned path studies can be added', () => {
  const { pathIds } = blueprints[0]!

  expect(selectableDocuments(documents, pathIds, []).map(({ title }) => title)).toEqual(['Act'])
})

test('a chosen document stays listed so it can be removed', () => {
  const chosen = documents.map(({ id }) => id)

  expect(selectableDocuments(documents, blueprints[0]!.pathIds, chosen)).toHaveLength(2)
})
