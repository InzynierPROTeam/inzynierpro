import { ChamberUpdate } from '@inzpro/api-contracts/modules/chamber-updates/requests'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { m } from '~admin/paraglide/messages.js'

import { chamberUpdateRows } from './chamber-update-rows'

const owner = { kind: 'general', id: '50000000-0000-7000-8000-000000000001' }

const websiteAt = (url: string) =>
  Schema.decodeUnknownSync(ChamberUpdate)({
    kind: 'website',
    owner,
    websiteId: null,
    entry: {
      url,
      label: null,
      kind: 'bip',
      sortOrder: 1,
      published: true,
      sourceUrl: 'https://example.org',
    },
  })

const website = websiteAt('https://example.org/nowa')

const former = websiteAt('https://example.org/stara')

test('marks only the values an update changes', () => {
  const rows = chamberUpdateRows(website, former)

  expect(rows.filter(row => row.isChanged)).toEqual([
    {
      field: 'url',
      label: m['contacts.url'](),
      before: 'https://example.org/stara',
      after: 'https://example.org/nowa',
      isChanged: true,
    },
  ])
})

test('compares a new entry with nothing', () => {
  const rows = chamberUpdateRows(website, null)

  expect(rows.every(row => row.before === null && !row.isChanged)).toBe(true)
})
