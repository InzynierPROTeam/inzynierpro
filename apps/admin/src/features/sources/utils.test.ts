import {
  EditionInUse,
  RelocationRefused,
  SourceConflict,
  UnitRelocationRecorded,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { describe, expect, it } from 'vitest'
import { m } from '~admin/paraglide/messages.js'

import { discardToast, removalToast, treeToast } from './utils'

describe('source error toasts', () => {
  it.each([
    {
      error: new EditionInUse({ reason: 'relocations' }),
      title: m['sources.discardEditionRelocations'],
    },
    {
      error: new EditionInUse({ reason: 'reference_checks' }),
      title: m['sources.discardEditionReferenceChecks'],
    },
    { error: new SourceConflict(), title: m['sources.discardEditionPublished'] },
    { error: new StaffPermissionRequired(), title: m['sources.discardEditionFailed'] },
  ])('explains why a draft was not discarded: $error._tag', ({ error, title }) => {
    expect(discardToast().error(error)).toEqual({ title: title() })
  })

  it.each([
    {
      error: new RelocationRefused({ reason: 'no_previous_edition' }),
      title: m['sources.relocationNoPreviousEdition'],
    },
    {
      error: new RelocationRefused({ reason: 'source_missing' }),
      title: m['sources.relocationSourceMissing'],
    },
    {
      error: new RelocationRefused({ reason: 'target_missing' }),
      title: m['sources.relocationTargetMissing'],
    },
    { error: new UnitRelocationRecorded(), title: m['sources.unitRelocationRecorded'] },
    { error: new SourceConflict(), title: m['sources.treeError'] },
    { error: new StaffPermissionRequired(), title: m['sources.error'] },
  ])('explains why the tree was not changed: $error._tag', ({ error, title }) => {
    expect(treeToast().error(error)).toEqual({ title: title() })
  })

  it.each([
    { error: new UnitRelocationRecorded(), title: m['sources.unitRelocationRecorded'] },
    { error: new SourceConflict(), title: m['sources.cannotRemoveUnit'] },
  ])('explains why a unit was not removed: $error._tag', ({ error, title }) => {
    expect(removalToast().error(error)).toEqual({ title: title() })
  })
})
